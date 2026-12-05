import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { resetJudgeDemoData } from "@/lib/demo/judge-seed";
import {
  demoForbiddenResponse,
  getUserIsolationState,
  isDemoUser,
} from "@/lib/security/demo-guard";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await getUserIsolationState(session.user.id);
  if (!user || !isDemoUser(user)) {
    return demoForbiddenResponse(
      "Demo reset is restricted exclusively to the Judge Demo account."
    );
  }

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.demoReset,
    userId: user.id,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  try {
    await resetJudgeDemoData(user.id);
    return NextResponse.json({
      reset: true,
      message: "Judge Demo workspace restored to its clean initial state.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reset Judge Demo data right now." },
      { status: 500 }
    );
  }
}
