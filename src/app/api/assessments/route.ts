import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureChallengesSeeded } from "@/lib/assessments/catalog";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureChallengesSeeded();

  const [challenges, submissions] = await Promise.all([
    db.assessmentChallenge.findMany({
      where: {
        OR: [{ ownerUserId: null }, { ownerUserId: session.user.id }],
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        slug: true,
        ownerUserId: true,
        title: true,
        kind: true,
        difficulty: true,
        prompt: true,
        constraints: true,
      },
    }),
    db.submission.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        challengeId: true,
        language: true,
        passedCount: true,
        totalCount: true,
        codeQualityScore: true,
        timeComplexity: true,
        spaceComplexity: true,
        aiFeedback: true,
        rubricBreakdown: true,
        provider: true,
        aiProvider: true,
        aiModel: true,
        status: true,
        createdAt: true,
        challenge: {
          select: { slug: true, title: true, kind: true, difficulty: true },
        },
      },
    }),
  ]);

  const scored = submissions.filter(
    (s) => typeof s.codeQualityScore === "number"
  );
  const averageScore = scored.length
    ? Math.round(
        scored.reduce((sum, s) => sum + (s.codeQualityScore ?? 0), 0) /
          scored.length
      )
    : 0;
  const verifiedPasses = submissions.filter(
    (s) => s.status === "passed"
  ).length;

  return NextResponse.json({
    challenges,
    submissions,
    stats: {
      completedRuns: submissions.length,
      averageScore,
      verifiedPasses,
    },
  });
}
