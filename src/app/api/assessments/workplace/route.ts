import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { aiUnavailableNextResponse } from "@/lib/ai/client";
import { evaluateWorkplaceSubmission } from "@/lib/ai/evaluate-submission";
import { ensureChallengesSeeded } from "@/lib/assessments/catalog";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import { recalculateDigitalTwin } from "@/lib/twin/engine";
import { workplaceSubmitSchema } from "@/lib/validation";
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
    policy: RATE_LIMIT_POLICIES.aiSynthesis,
    userId,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  try {
    const body = await req.json();
    const parsed = workplaceSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid workplace simulation response",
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
        ownerUserId: true,
        title: true,
        kind: true,
        prompt: true,
        constraints: true,
        testCases: true,
      },
    });

    if (
      !challenge ||
      challenge.kind !== "workplace" ||
      (challenge.ownerUserId && challenge.ownerUserId !== userId)
    ) {
      return NextResponse.json(
        { error: "Workplace simulation scenario not found" },
        { status: 404 }
      );
    }

    const constraints =
      challenge.constraints && typeof challenge.constraints === "object"
        ? (challenge.constraints as {
            domain?: string;
            skillSlug?: string;
            skillName?: string;
            rubricCriteria?: Array<{
              name: string;
              weight: number;
              guidance: string;
            }>;
          })
        : {};

    const criteria = Array.isArray(constraints.rubricCriteria)
      ? constraints.rubricCriteria
      : [
          {
            name: "Engineering Judgment",
            weight: 100,
            guidance: "Clear architecture, trade-offs, and rollout safety",
          },
        ];

    const keywordChecks = Array.isArray(challenge.testCases)
      ? (challenge.testCases as Array<{
          id: string;
          criterion: string;
          keywords: string[];
        }>)
      : [];

    const evalResult = await evaluateWorkplaceSubmission({
      title: challenge.title,
      prompt: challenge.prompt,
      criteria,
      keywordChecks,
      architectureChoice: parsed.data.architectureChoice,
      tradeoffs: parsed.data.tradeoffs,
      executionPlan: parsed.data.executionPlan,
    });

    if (!evalResult.ok) {
      return aiUnavailableNextResponse(evalResult);
    }

    const evaluation = evalResult.data;
    const rubricBreakdown = {
      criteriaScores: evaluation.criteriaScores,
      strengths: evaluation.strengths,
      improvements: evaluation.improvements,
    };

    const passedCriteriaCount = evaluation.criteriaScores.filter(
      (c) => c.score >= 65
    ).length;
    const totalCriteriaCount = evaluation.criteriaScores.length;
    const status = evaluation.overallScore >= 65 ? "passed" : "reviewed";

    const formattedMemo = [
      `## Architecture Diagnosis\n${parsed.data.architectureChoice}`,
      `## Trade-offs & Risks\n${parsed.data.tradeoffs}`,
      `## Rollout & Verification\n${parsed.data.executionPlan}`,
    ].join("\n\n");

    const domain =
      typeof constraints.domain === "string"
        ? constraints.domain
        : "Architecture";
    const skillSlug =
      typeof constraints.skillSlug === "string"
        ? constraints.skillSlug
        : "system-design";
    const skillName =
      typeof constraints.skillName === "string"
        ? constraints.skillName
        : "Systems & Engineering Judgment";

    const submission = await db.$transaction(async (tx) => {
      const created = await tx.submission.create({
        data: {
          userId,
          challengeId: challenge.id,
          language: "markdown",
          code: formattedMemo,
          passedCount: passedCriteriaCount,
          totalCount: totalCriteriaCount,
          codeQualityScore: evaluation.overallScore,
          aiFeedback: evaluation.feedback,
          aiReviewStatus: "completed",
          aiProvider: evaluation.provider,
          aiModel: evaluation.model,
          provider: evaluation.provider,
          rubricBreakdown: rubricBreakdown as unknown as Prisma.InputJsonValue,
          status,
        },
        select: {
          id: true,
          challengeId: true,
          language: true,
          passedCount: true,
          totalCount: true,
          codeQualityScore: true,
          aiFeedback: true,
          rubricBreakdown: true,
          provider: true,
          aiProvider: true,
          aiModel: true,
          status: true,
          createdAt: true,
          challenge: {
            select: {
              slug: true,
              title: true,
              kind: true,
              difficulty: true,
            },
          },
        },
      });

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

      const existingTwinSkill = await tx.twinSkill.findUnique({
        where: { twinId_skillId: { twinId, skillId: skill.id } },
        select: { score: true, verificationStatus: true },
      });

      const nextStatus =
        evaluation.overallScore >= 70
          ? "Verified"
          : existingTwinSkill?.verificationStatus ?? "Inferred";

      await tx.twinSkill.upsert({
        where: { twinId_skillId: { twinId, skillId: skill.id } },
        update: {
          score: existingTwinSkill
            ? Math.max(existingTwinSkill.score, evaluation.overallScore)
            : evaluation.overallScore,
          verificationStatus: nextStatus,
          confidence: evaluation.overallScore >= 70 ? 0.88 : 0.65,
        },
        create: {
          twinId,
          skillId: skill.id,
          score: evaluation.overallScore,
          targetBenchmark: 80,
          verificationStatus: nextStatus,
          confidence: evaluation.overallScore >= 70 ? 0.88 : 0.65,
        },
      });

      await tx.twinActivityEvent.create({
        data: {
          userId,
          kind: "workplace_simulation",
          title: `Workplace Simulation: ${challenge.title}`,
          description: `Rubric score ${evaluation.overallScore}/100 (${passedCriteriaCount}/${totalCriteriaCount} criteria met, ${evaluation.provider}).`,
          scoreDelta: status === "passed" ? 3 : 1,
        },
      });

      return created;
    });

    await recalculateDigitalTwin(userId);

    return NextResponse.json(
      {
        submission,
        evaluation,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to evaluate workplace simulation right now." },
      { status: 500 }
    );
  }
}
