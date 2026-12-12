import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getOrRefreshRecommendations } from "@/lib/dsa/recommendations";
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

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.aiSynthesis,
    userId: session.user.id,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  const recommendations = await getOrRefreshRecommendations(session.user.id, {
    forceRefresh: true,
    limit: 10,
    useGemini: true,
  });

  return NextResponse.json({
    refreshed: true,
    recommendations,
    count: recommendations.length,
  });
}
