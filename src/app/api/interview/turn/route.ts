import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { generateNextInterviewTurn } from "@/lib/ai/interview-engine";
import {
  interviewTurnSchema,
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
    const parsed = interviewTurnSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid interview response payload",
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

    if (existing.status !== "active") {
      return NextResponse.json(
        { error: "This interview session is already completed." },
        { status: 409 }
      );
    }

    const combinedHistory = [
      ...existing.turns.map((t) => ({
        speaker: t.speaker,
        content: t.content,
      })),
      { speaker: "candidate", content: parsed.data.response },
    ];

    const nextQuestion = await generateNextInterviewTurn({
      targetRole: existing.targetRole,
      difficulty: existing.difficulty as InterviewDifficulty,
      category: existing.category as InterviewCategory,
      turns: combinedHistory,
      latestCandidateResponse: parsed.data.response,
    });

    const result = await db.$transaction(async (tx) => {
      const candidateTurn = await tx.interviewTurn.create({
        data: {
          sessionId: existing.id,
          speaker: "candidate",
          content: parsed.data.response,
        },
      });

      const ariaTurn = await tx.interviewTurn.create({
        data: {
          sessionId: existing.id,
          speaker: "aria",
          content: nextQuestion.prompt,
        },
      });

      await tx.interviewSession.update({
        where: { id: existing.id },
        data: { updatedAt: new Date() },
      });

      return { candidateTurn, ariaTurn };
    });

    const updatedTurns = [
      ...existing.turns,
      result.candidateTurn,
      result.ariaTurn,
    ];

    return NextResponse.json({
      session: {
        ...existing,
        turns: updatedTurns,
      },
      candidateTurn: result.candidateTurn,
      ariaTurn: result.ariaTurn,
      focusArea: nextQuestion.focusArea,
      provider: nextQuestion.provider,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process interview turn right now." },
      { status: 500 }
    );
  }
}
