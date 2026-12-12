import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { aiUnavailableNextResponse } from "@/lib/ai/client";
import { evaluateCompletedInterview } from "@/lib/ai/interview-engine";
import { computeOverallAndReadiness } from "@/lib/twin/engine";
import { syncCareerRoadmapForUser } from "@/lib/roadmap/engine";
import { interviewCompleteSchema } from "@/lib/validation";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = interviewCompleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid session ID" },
      { status: 400 }
    );
  }

  const existing = await db.interviewSession.findFirst({
    where: {
      id: parsed.data.sessionId,
      userId,
    },
    include: {
      turns: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Interview session not found" },
      { status: 404 }
    );
  }

  if (existing.status === "completed") {
    return NextResponse.json({
      session: existing,
      evaluation: {
        overallScore: existing.overallScore ?? 0,
        technicalAccuracy: existing.technicalAccuracy ?? 0,
        problemSolvingScore: existing.problemSolvingScore ?? 0,
        communicationScore: existing.communicationScore ?? 0,
        clarityScore: existing.clarityScore ?? existing.communicationScore ?? 0,
        accuracyScore: existing.accuracyScore ?? existing.technicalAccuracy ?? 0,
        strengths: Array.isArray(existing.strengths) ? existing.strengths : [],
        improvements: Array.isArray(existing.improvements)
          ? existing.improvements
          : [],
        recommendedSteps: existing.recommendedSteps ?? "",
        skillSignals: [],
        provider: existing.provider ?? "gemini",
        model: existing.model ?? null,
      },
    });
  }

  const candidateTurns = existing.turns.filter(
    (t) => t.speaker === "candidate" && t.content.trim().length > 0
  );
  if (candidateTurns.length === 0) {
    return NextResponse.json(
      {
        error:
          "Answer at least one question before finishing your interview.",
        code: "NO_CANDIDATE_ANSWERS",
      },
      { status: 400 }
    );
  }

  const aiEval = await evaluateCompletedInterview({
    targetRole: existing.targetRole,
    difficulty: existing.difficulty,
    category: existing.category,
    turns: existing.turns.map((t) => ({
      speaker: t.speaker,
      content: t.content,
      focusArea: t.focusArea,
    })),
  });

  if (!aiEval.ok) {
    return aiUnavailableNextResponse(aiEval);
  }

  const evaluation = aiEval.data;

  const updated = await db.$transaction(async (tx) => {
    const savedSession = await tx.interviewSession.update({
      where: { id: existing.id },
      data: {
        status: "completed",
        overallScore: evaluation.overallScore,
        technicalAccuracy: evaluation.technicalAccuracy,
        problemSolvingScore: evaluation.problemSolvingScore,
        communicationScore: evaluation.communicationScore,
        clarityScore: evaluation.clarityScore,
        accuracyScore: evaluation.accuracyScore,
        provider: evaluation.provider,
        model: evaluation.model,
        strengths: evaluation.strengths as unknown as Prisma.InputJsonValue,
        improvements: evaluation.improvements as unknown as Prisma.InputJsonValue,
        recommendedSteps: evaluation.recommendedSteps,
      },
      include: {
        turns: { orderBy: { createdAt: "asc" } },
      },
    });

    let activeTwin = await tx.digitalTwin.findFirst({
      where: { userId, status: "active" },
      orderBy: { updatedAt: "desc" },
    });

    if (!activeTwin) {
      activeTwin = await tx.digitalTwin.create({
        data: {
          userId,
          version: "v1.0",
          targetRole: existing.targetRole,
          overallScore: evaluation.overallScore,
          readinessScore: evaluation.overallScore,
          status: "active",
          aiStatus: "completed",
          aiProvider: evaluation.provider,
          aiModel: evaluation.model,
          lastSyncedAt: new Date(),
        },
      });
    }

    const twinSkillsUpdated: string[] = [];
    for (const signal of evaluation.skillSignals) {
      const skill = await tx.skill.upsert({
        where: { slug: signal.slug },
        update: { name: signal.name, domain: signal.domain },
        create: {
          slug: signal.slug,
          name: signal.name,
          domain: signal.domain,
        },
      });

      const prevSkill = await tx.twinSkill.findUnique({
        where: {
          twinId_skillId: { twinId: activeTwin.id, skillId: skill.id },
        },
      });

      const nextScore = prevSkill
        ? Math.min(98, Math.round(prevSkill.score * 0.45 + signal.score * 0.55))
        : signal.score;

      await tx.twinSkill.upsert({
        where: {
          twinId_skillId: { twinId: activeTwin.id, skillId: skill.id },
        },
        update: {
          score: nextScore,
          verificationStatus:
            evaluation.overallScore >= 65 ? "Verified" : "Inferred",
          confidence: 0.9,
          rationale: `Evaluated in ${existing.category} AI interview (${evaluation.overallScore}/100).`,
          sourceKind: "tested",
          aiProvider: evaluation.provider,
          aiModel: evaluation.model,
        },
        create: {
          twinId: activeTwin.id,
          skillId: skill.id,
          score: nextScore,
          targetBenchmark: 80,
          verificationStatus:
            evaluation.overallScore >= 65 ? "Verified" : "Inferred",
          confidence: 0.9,
          rationale: `Evaluated in ${existing.category} AI interview (${evaluation.overallScore}/100).`,
          sourceKind: "tested",
          aiProvider: evaluation.provider,
          aiModel: evaluation.model,
        },
      });

      twinSkillsUpdated.push(signal.name);
    }

    const counts = await tx.user.findUnique({
      where: { id: userId },
      select: {
        _count: {
          select: {
            evidenceArtifacts: true,
            submissions: true,
            interviewSessions: true,
          },
        },
      },
    });

    const allTwinSkills = await tx.twinSkill.findMany({
      where: { twinId: activeTwin.id },
      select: { score: true, verificationStatus: true },
    });

    const { overallScore, readinessScore, breakdown } =
      computeOverallAndReadiness({
        skills: allTwinSkills,
        artifactsCount: counts?._count.evidenceArtifacts ?? 0,
        submissionsCount: counts?._count.submissions ?? 0,
        interviewsCount: counts?._count.interviewSessions ?? 1,
      });

    const scoreDelta = overallScore - activeTwin.overallScore;

    await tx.digitalTwin.update({
      where: { id: activeTwin.id },
      data: {
        overallScore,
        readinessScore,
        scoreBreakdown: breakdown as unknown as Prisma.InputJsonValue,
        lastSyncedAt: new Date(),
      },
    });

    await tx.twinActivityEvent.create({
      data: {
        userId,
        kind: "interview_completed",
        title: `Completed ${existing.category} Interview`,
        description: `Scored ${evaluation.overallScore}/100 across ${existing.difficulty} prompts (${evaluation.provider} ${evaluation.model}); updated ${twinSkillsUpdated.join(", ") || "Digital Twin"}.`,
        scoreDelta,
      },
    });

    return { savedSession, overallScore, readinessScore };
  });

  await syncCareerRoadmapForUser(userId).catch(() => {});

  return NextResponse.json({
    session: updated.savedSession,
    evaluation,
    twinOverallScore: updated.overallScore,
    twinReadinessScore: updated.readinessScore,
  });
}
