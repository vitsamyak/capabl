import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { evaluateCodeSubmission } from "@/lib/ai/evaluate-submission";
import { ensureChallengesSeeded } from "@/lib/assessments/catalog";
import { runCodeInSandbox, type SandboxTestCase } from "@/lib/sandbox/runner";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import { recalculateDigitalTwin } from "@/lib/twin/engine";
import { arenaExecuteSchema } from "@/lib/validation";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";

export const maxDuration = 60;

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.arenaExec,
    userId,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  try {
    const body = await req.json();
    const parsed = arenaExecuteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid coding submission payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    await ensureChallengesSeeded();
    const challenge = await db.assessmentChallenge.findUnique({
      where: { slug: parsed.data.challengeSlug },
      select: {
        id: true,
        slug: true,
        title: true,
        kind: true,
        prompt: true,
        constraints: true,
        testCases: true,
      },
    });

    if (!challenge || challenge.kind !== "coding") {
      return NextResponse.json(
        { error: "Coding challenge not found" },
        { status: 404 }
      );
    }

    const allCases = Array.isArray(challenge.testCases)
      ? (challenge.testCases as unknown as SandboxTestCase[])
      : [];

    const execution = await runCodeInSandbox({
      language: parsed.data.language,
      code: parsed.data.code,
      testCases: allCases,
    });

    if (execution.status === "sandbox_unavailable") {
      return NextResponse.json(
        {
          error: execution.error || "Sandbox unavailable for this language.",
          execution,
        },
        { status: 503 }
      );
    }

    const isAccepted =
      execution.status === "passed" &&
      execution.verdict === "Accepted" &&
      execution.totalCount > 0 &&
      execution.passedCount === execution.totalCount;

    const evaluation = await evaluateCodeSubmission({
      challengeTitle: challenge.title,
      challengePrompt: challenge.prompt,
      language: parsed.data.language,
      code: parsed.data.code,
      passedCount: execution.passedCount,
      totalCount: execution.totalCount,
      results: execution.results,
    });

    const constraints =
      challenge.constraints && typeof challenge.constraints === "object"
        ? (challenge.constraints as Record<string, unknown>)
        : {};
    const domain =
      typeof constraints.domain === "string" ? constraints.domain : "Systems";
    const skillSlug =
      typeof constraints.skillSlug === "string"
        ? constraints.skillSlug
        : "systems-architecture";
    const skillName =
      typeof constraints.skillName === "string"
        ? constraints.skillName
        : "Data Structures & Systems";

    const status = isAccepted
      ? "passed"
      : execution.status === "timeout"
        ? "timeout"
        : execution.status === "error"
          ? "error"
          : "failed";

    const submission = await db.$transaction(async (tx) => {
      const created = await tx.submission.create({
        data: {
          userId,
          challengeId: challenge.id,
          language: parsed.data.language,
          code: parsed.data.code,
          passedCount: execution.passedCount,
          totalCount: execution.totalCount,
          codeQualityScore: evaluation.codeQualityScore,
          timeComplexity: evaluation.timeComplexity,
          spaceComplexity: evaluation.spaceComplexity,
          aiFeedback: evaluation.feedback,
          aiReviewStatus: evaluation.aiReviewStatus,
          aiProvider: evaluation.provider,
          aiModel: evaluation.model,
          status,
        },
        select: {
          id: true,
          challengeId: true,
          language: true,
          passedCount: true,
          totalCount: true,
          codeQualityScore: true,
          timeComplexity: true,
          spaceComplexity: true,
          aiFeedback: true,
          aiReviewStatus: true,
          aiProvider: true,
          aiModel: true,
          status: true,
          createdAt: true,
        },
      });

      if (isAccepted) {
        const activeTwin = await tx.digitalTwin.findFirst({
          where: { userId, status: "active" },
          orderBy: { updatedAt: "desc" },
          select: { id: true },
        });

        const twinId =
          activeTwin?.id ??
          (
            await tx.digitalTwin.create({
              data: { userId, version: "v1.0", status: "active" },
              select: { id: true },
            })
          ).id;

        const skill = await tx.skill.upsert({
          where: { slug: skillSlug },
          update: { name: skillName, domain },
          create: { slug: skillSlug, name: skillName, domain },
        });

        const targetScore =
          typeof evaluation.codeQualityScore === "number"
            ? Math.max(75, Math.round(85 * 0.4 + evaluation.codeQualityScore * 0.6))
            : 85;

        const existingTwinSkill = await tx.twinSkill.findUnique({
          where: { twinId_skillId: { twinId, skillId: skill.id } },
          select: { score: true },
        });

        await tx.twinSkill.upsert({
          where: { twinId_skillId: { twinId, skillId: skill.id } },
          update: {
            score: existingTwinSkill
              ? Math.max(existingTwinSkill.score, targetScore)
              : targetScore,
            verificationStatus: "Verified",
            confidence: 0.92,
          },
          create: {
            twinId,
            skillId: skill.id,
            score: targetScore,
            targetBenchmark: 80,
            verificationStatus: "Verified",
            confidence: 0.92,
          },
        });

        await tx.twinActivityEvent.create({
          data: {
            userId,
            kind: "coding_assessment",
            title: `Coding Arena: ${challenge.title}`,
            description: `${execution.passedCount}/${execution.totalCount} tests passed (${parsed.data.language}) • Quality ${evaluation.codeQualityScore ?? "pending"}/100 (${evaluation.provider})`,
            scoreDelta: 4,
          },
        });
      }

      return created;
    });

    if (isAccepted) {
      await recalculateDigitalTwin(userId);
    }

    return NextResponse.json(
      {
        submission,
        execution,
        evaluation,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to grade coding submission right now." },
      { status: 500 }
    );
  }
}
