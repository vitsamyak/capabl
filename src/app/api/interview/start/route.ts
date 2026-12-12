import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { aiUnavailableNextResponse } from "@/lib/ai/client";
import { generateInterviewOpening } from "@/lib/ai/interview-engine";
import { interviewStartSchema } from "@/lib/validation";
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

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const parsed = interviewStartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message || "Please choose valid interview settings.",
      },
      { status: 400 }
    );
  }

  const activeTwin = await db.digitalTwin.findFirst({
    where: { userId, status: "active" },
    orderBy: { updatedAt: "desc" },
    select: {
      skills: {
        orderBy: { score: "desc" },
        take: 10,
        select: {
          score: true,
          skill: { select: { name: true } },
        },
      },
    },
  });

  const topSkills = (activeTwin?.skills ?? [])
    .filter((s) => s.score >= 65)
    .slice(0, 4)
    .map((s) => s.skill.name);
  const gapSkills = (activeTwin?.skills ?? [])
    .filter((s) => s.score < 65)
    .slice(0, 4)
    .map((s) => s.skill.name);

  const opening = await generateInterviewOpening({
    targetRole: parsed.data.targetRole,
    difficulty: parsed.data.difficulty,
    category: parsed.data.category,
    durationMinutes: parsed.data.durationMinutes,
    twinContext: { topSkills, gapSkills },
  });

  if (!opening.ok) {
    return aiUnavailableNextResponse(opening);
  }

  const created = await db.interviewSession.create({
    data: {
      userId,
      targetRole: parsed.data.targetRole,
      difficulty: parsed.data.difficulty,
      durationMinutes: parsed.data.durationMinutes,
      category: parsed.data.category,
      status: "active",
      provider: opening.provider,
      model: opening.model,
      turns: {
        create: {
          speaker: "aria",
          content: opening.data.prompt,
          focusArea: opening.data.focusArea,
        },
      },
    },
    include: {
      turns: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return NextResponse.json({
    session: created,
    focusArea: opening.data.focusArea,
    provider: opening.provider,
    model: opening.model,
  });
}
