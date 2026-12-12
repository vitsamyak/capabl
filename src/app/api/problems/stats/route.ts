import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getUserDsaProgress } from "@/lib/dsa/progress";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const [progress, recentSubmissions, attemptedCount] = await Promise.all([
    getUserDsaProgress(userId),
    db.problemSubmission.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        problemId: true,
        language: true,
        passedCount: true,
        totalCount: true,
        passRate: true,
        status: true,
        codeQualityScore: true,
        durationMs: true,
        createdAt: true,
        problem: {
          select: { slug: true, title: true, difficulty: true },
        },
      },
    }),
    db.userProblemProgress.count({
      where: { userId, status: "attempted" },
    }),
  ]);

  return NextResponse.json({
    stats: {
      ...progress,
      attemptedCount,
      recentActivity: recentSubmissions.map((s) => ({
        ...s,
        createdAt: s.createdAt.toISOString(),
      })),
    },
  });
}
