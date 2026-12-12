import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getOrRefreshRecommendations } from "@/lib/dsa/recommendations";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const rawLimit = Number.parseInt(url.searchParams.get("limit") || "10", 10);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(20, Math.max(1, rawLimit))
    : 10;

  const recommendations = await getOrRefreshRecommendations(session.user.id, {
    limit,
    useGemini: true,
  });

  return NextResponse.json({
    recommendations,
    count: recommendations.length,
  });
}
