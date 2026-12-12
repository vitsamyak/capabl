import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { aiUnavailableNextResponse } from "@/lib/ai/client";
import {
  getOrCreateCareerRoadmap,
  regenerateCareerRoadmap,
} from "@/lib/roadmap/engine";
import { roadmapGenerateSchema } from "@/lib/validation";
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

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const snapshot = await getOrCreateCareerRoadmap(session.user.id);
    if (!snapshot) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    return NextResponse.json(snapshot);
  } catch {
    return NextResponse.json(
      { error: "Unable to load career roadmap right now." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.aiSynthesis,
    userId: session.user.id,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  try {
    const body = await req.json();
    const parsed = roadmapGenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid roadmap parameters",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await regenerateCareerRoadmap(session.user.id, {
      targetRole: parsed.data.targetRole,
      weeklyHours: parsed.data.weeklyHours,
    });
    if (!result) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    if ("aiUnavailable" in result) {
      return aiUnavailableNextResponse(result.aiUnavailable);
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Unable to regenerate career roadmap right now." },
      { status: 500 }
    );
  }
}
