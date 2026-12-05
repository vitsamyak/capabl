import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { generateInterviewOpening } from "@/lib/ai/interview-engine";
import { interviewStartSchema } from "@/lib/validation";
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
    const parsed = interviewStartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid interview configuration",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const opening = await generateInterviewOpening({
      targetRole: parsed.data.targetRole,
      difficulty: parsed.data.difficulty,
      category: parsed.data.category,
    });

    const created = await db.$transaction(async (tx) => {
      const interviewSession = await tx.interviewSession.create({
        data: {
          userId,
          targetRole: parsed.data.targetRole,
          difficulty: parsed.data.difficulty,
          durationMinutes: parsed.data.durationMinutes,
          category: parsed.data.category,
          status: "active",
        },
      });

      const openingTurn = await tx.interviewTurn.create({
        data: {
          sessionId: interviewSession.id,
          speaker: "aria",
          content: opening.prompt,
        },
      });

      return {
        ...interviewSession,
        turns: [openingTurn],
      };
    });

    return NextResponse.json(
      {
        session: created,
        focusArea: opening.focusArea,
        provider: opening.provider,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to start interview session right now." },
      { status: 500 }
    );
  }
}
