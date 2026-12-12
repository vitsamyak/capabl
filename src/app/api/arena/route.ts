import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureChallengesSeeded } from "@/lib/assessments/catalog";
import { getCachedOrSyncCodeforcesProblems } from "@/lib/assessments/codeforces";
import { getVerifiedSandboxCapabilities } from "@/lib/sandbox/languages";
import {
  isRemoteSandboxConfigured,
  type SandboxTestCase,
} from "@/lib/sandbox/runner";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureChallengesSeeded();

  const [challenges, submissions, codeforcesCatalog, sandboxCapabilities] = await Promise.all([
    db.assessmentChallenge.findMany({
      where: { kind: "coding" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        difficulty: true,
        prompt: true,
        constraints: true,
        testCases: true,
        starterCode: true,
      },
    }),
    db.submission.findMany({
      where: {
        userId: session.user.id,
        challenge: { kind: "coding" },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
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
        aiReviewStatus: true,
        aiProvider: true,
        aiModel: true,
        status: true,
        createdAt: true,
      },
    }),
    getCachedOrSyncCodeforcesProblems({ limit: 18 }),
    getVerifiedSandboxCapabilities(),
  ]);

  const sanitizedChallenges = challenges.map((c) => {
    const cases = Array.isArray(c.testCases)
      ? (c.testCases as unknown as SandboxTestCase[])
      : [];
    return {
      ...c,
      testCases: cases
        .filter((tc) => !tc.hidden)
        .map((tc) => ({ id: tc.id, name: tc.name, expected: tc.expected })),
      totalCaseCount: cases.length,
    };
  });

  return NextResponse.json({
    challenges: sanitizedChallenges,
    submissions,
    externalPractice: codeforcesCatalog,
    remoteSandboxEnabled: isRemoteSandboxConfigured(),
    sandboxCapabilities,
  });
}
