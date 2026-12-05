import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { resetJudgeWorkspace } from "@/lib/demo/workspace";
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
      "Workspace reset is restricted strictly to individual Judge Demo workspaces."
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
    const result = await resetJudgeWorkspace(user.id);
    return NextResponse.json({
      reset: result.reset,
      redirectTo: result.redirectTo,
      message:
        "Your demo workspace has been cleared back to its starting state.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reset Judge Demo workspace right now." },
      { status: 500 }
    );
  }
}
