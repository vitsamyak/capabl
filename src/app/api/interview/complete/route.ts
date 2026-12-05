import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  evaluateCompletedInterview,
  mapInterviewCategoryToSkill,
} from "@/lib/ai/interview-engine";
import { recalculateDigitalTwin } from "@/lib/twin/engine";
import {
  interviewCompleteSchema,
  type InterviewCategory,
  type InterviewDifficulty,
} from "@/lib/validation";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.interviewTurn,
    userId,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  try {
    const body = await req.json();
    const parsed = interviewCompleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid interview completion payload",
          details: parsed.error.flatten().fieldErrors,
        },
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
          communicationScore: existing.communicationScore ?? 0,
          problemSolvingScore: existing.problemSolvingScore ?? 0,
          strengths: Array.isArray(existing.strengths)
            ? existing.strengths
            : [],
          improvements: Array.isArray(existing.improvements)
            ? existing.improvements
            : [],
          recommendedSteps: existing.recommendedSteps ?? "",
          provider: "deterministic-fallback" as const,
        },
        alreadyCompleted: true,
      });
    }

    const evaluation = await evaluateCompletedInterview({
      targetRole: existing.targetRole,
      difficulty: existing.difficulty as InterviewDifficulty,
      category: existing.category as InterviewCategory,
      turns: existing.turns.map((t) => ({
        speaker: t.speaker,
        content: t.content,
      })),
    });

    const candidateTurnsCount = existing.turns.filter(
      (t) => t.speaker === "candidate"
    ).length;

    const focusSkillMeta = mapInterviewCategoryToSkill(existing.category);

    const updatedSession = await db.$transaction(async (tx) => {
      const saved = await tx.interviewSession.update({
        where: { id: existing.id },
        data: {
          status: "completed",
          overallScore: evaluation.overallScore,
          technicalAccuracy: evaluation.technicalAccuracy,
          communicationScore: evaluation.communicationScore,
          problemSolvingScore: evaluation.problemSolvingScore,
          strengths: evaluation.strengths,
          improvements: evaluation.improvements,
          recommendedSteps: evaluation.recommendedSteps,
        },
        include: {
          turns: {
            orderBy: { createdAt: "asc" },
          },
        },
      });

      if (candidateTurnsCount > 0) {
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

        const skillUpdates = [
          {
            slug: focusSkillMeta.skillSlug,
            name: focusSkillMeta.skillName,
            domain: focusSkillMeta.domain,
            earnedScore: evaluation.overallScore,
          },
          {
            slug: "technical-communication",
            name: "Technical Communication",
            domain: "Architecture",
            earnedScore: evaluation.communicationScore,
          },
        ];

        for (const item of skillUpdates) {
          const skill = await tx.skill.upsert({
            where: { slug: item.slug },
            update: { name: item.name, domain: item.domain },
            create: { slug: item.slug, name: item.name, domain: item.domain },
          });

          const existingSkill = await tx.twinSkill.findUnique({
            where: { twinId_skillId: { twinId, skillId: skill.id } },
            select: { score: true, verificationStatus: true },
          });

          const nextStatus =
            item.earnedScore >= 65
              ? "Verified"
              : existingSkill?.verificationStatus ?? "Inferred";

          await tx.twinSkill.upsert({
            where: { twinId_skillId: { twinId, skillId: skill.id } },
            update: {
              score: existingSkill
                ? Math.max(existingSkill.score, item.earnedScore)
                : item.earnedScore,
              verificationStatus: nextStatus,
              confidence: item.earnedScore >= 65 ? 0.88 : 0.65,
            },
            create: {
              twinId,
              skillId: skill.id,
              score: item.earnedScore,
              targetBenchmark: 80,
              verificationStatus: nextStatus,
              confidence: item.earnedScore >= 65 ? 0.88 : 0.65,
            },
          });
        }
      }

      await tx.twinActivityEvent.create({
        data: {
          userId,
          kind: "ai_interview",
          title: `AI Interview: ${existing.category} (${existing.difficulty})`,
          description: `Overall ${evaluation.overallScore}/100 · Tech ${evaluation.technicalAccuracy} · Comm ${evaluation.communicationScore} · Problem ${evaluation.problemSolvingScore} (${evaluation.provider}).`,
          scoreDelta:
            evaluation.overallScore >= 70
              ? 4
              : evaluation.overallScore > 0
                ? 1
                : 0,
        },
      });

      return saved;
    });

    await recalculateDigitalTwin(userId);

    return NextResponse.json({
      session: updatedSession,
      evaluation,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to grade interview session right now." },
      { status: 500 }
    );
  }
}
