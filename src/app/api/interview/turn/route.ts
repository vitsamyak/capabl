import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { aiUnavailableNextResponse } from "@/lib/ai/client";
import { generateNextInterviewTurn } from "@/lib/ai/interview-engine";
import { interviewTurnSchema } from "@/lib/validation";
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

  const parsed = interviewTurnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Please enter a longer answer." },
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
    return NextResponse.json(
      { error: "This interview session is already completed." },
      { status: 400 }
    );
  }

  // Run AI follow-up BEFORE mutating turn history so 503 preserves draft cleanly without corrupting transcript.
  const nextTurn = await generateNextInterviewTurn({
    targetRole: existing.targetRole,
    difficulty: existing.difficulty,
    category: existing.category,
    durationMinutes: existing.durationMinutes,
    turns: existing.turns.map((t) => ({
      speaker: t.speaker,
      content: t.content,
      focusArea: t.focusArea,
    })),
    latestCandidateResponse: parsed.data.response,
  });

  if (!nextTurn.ok) {
    return aiUnavailableNextResponse(nextTurn);
  }

  const updated = await db.$transaction(async (tx) => {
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
        content: nextTurn.data.prompt,
        focusArea: nextTurn.data.focusArea,
      },
    });

    return {
      candidateTurn,
      ariaTurn,
      turns: [...existing.turns, candidateTurn, ariaTurn],
    };
  });

  return NextResponse.json({
    session: {
      id: existing.id,
      turns: updated.turns,
    },
    focusArea: nextTurn.data.focusArea,
    shouldConclude: nextTurn.data.shouldConclude,
    provider: nextTurn.provider,
    model: nextTurn.model,
  });
}
