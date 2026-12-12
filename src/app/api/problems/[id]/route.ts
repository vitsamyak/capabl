import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrRefreshRecommendations } from "@/lib/dsa/recommendations";
import { sanitizeSampleTestCases } from "@/lib/dsa/problems";
import {
  getVerifiedSandboxCapabilities,
  resolveProblemLanguageCompatibility,
} from "@/lib/sandbox/languages";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;
  const { id } = await context.params;
  const lookupKey = id.trim();
  if (!lookupKey) {
    return NextResponse.json({ error: "Problem identifier required" }, { status: 400 });
  }

  const problem = await db.problem.findFirst({
    where: {
      OR: [{ id: lookupKey }, { slug: lookupKey }],
    },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      difficulty: true,
      constraintsText: true,
      inputFormat: true,
      outputFormat: true,
      examples: true,
      sampleTestCases: true,
      hiddenTestCases: true, // Read server-side ONLY to compute hiddenCaseCount
      harnessType: true,
      starterCode: true,
      supportedLanguages: true,
      sourcePlatform: true,
      originalUrl: true,
      externalRating: true,
      acceptanceRate: true,
      solvedCountExternal: true,
      timeComplexity: true,
      spaceComplexity: true,
      estimatedMinutes: true,
      isRunnable: true,
      metadataOnly: true,
      licenseVerified: true,
      createdAt: true,
      source: {
        select: {
          key: true,
          name: true,
          licenseName: true,
          licenseUrl: true,
          attributionText: true,
        },
      },
      topics: { select: { topicSlug: true, topicName: true } },
    },
  });

  if (!problem) {
    return NextResponse.json({ error: "Problem not found" }, { status: 404 });
  }

  const [userProgress, submissions, recommendations, sandboxCapabilities] = await Promise.all([
    db.userProblemProgress.findUnique({
      where: {
        userId_problemId: { userId, problemId: problem.id },
      },
      select: {
        status: true,
        attemptsCount: true,
        bestPassRate: true,
        bestScore: true,
        lastLanguage: true,
        lastCode: true,
        bestTimeTakenSec: true,
        firstSolvedAt: true,
        lastAttemptAt: true,
      },
    }),
    db.problemSubmission.findMany({
      where: { userId, problemId: problem.id },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
        language: true,
        passedCount: true,
        totalCount: true,
        passRate: true,
        status: true,
        durationMs: true,
        timeTakenSec: true,
        codeQualityScore: true,
        timeComplexity: true,
        spaceComplexity: true,
        aiFeedback: true,
        aiReviewStatus: true,
        createdAt: true,
      },
    }),
    getOrRefreshRecommendations(userId, { limit: 4, useGemini: false }),
    getVerifiedSandboxCapabilities(),
  ]);

  const sampleCases = sanitizeSampleTestCases(problem.sampleTestCases);
  const hiddenCaseCount = Array.isArray(problem.hiddenTestCases)
    ? problem.hiddenTestCases.length
    : 0;
  const compat = resolveProblemLanguageCompatibility({
    harnessType: problem.harnessType,
    sampleTestCases: problem.sampleTestCases,
    hiddenTestCases: problem.hiddenTestCases,
    starterCode: problem.starterCode,
    isRunnable: problem.isRunnable,
    metadataOnly: problem.metadataOnly,
  });
  const verifiedLangSet = new Set(
    sandboxCapabilities.filter((c) => c.available).map((c) => c.id)
  );
  const runnableLanguages = compat.supportedLanguages.filter((l) =>
    verifiedLangSet.has(l)
  );

  // Strictly omit raw hiddenTestCases from HTTP payload; Digital Twin untouched on GET
  return NextResponse.json({
    problem: {
      id: problem.id,
      slug: problem.slug,
      title: problem.title,
      description: problem.description,
      difficulty: problem.difficulty,
      constraintsText: problem.constraintsText,
      inputFormat: problem.inputFormat,
      outputFormat: problem.outputFormat,
      examples: Array.isArray(problem.examples) ? problem.examples : [],
      sampleTestCases: sampleCases,
      hiddenCaseCount,
      totalCaseCount: sampleCases.length + hiddenCaseCount,
      harnessType: problem.harnessType,
      starterCode: compat.starterCode,
      supportedLanguages:
        runnableLanguages.length > 0 ? runnableLanguages : compat.supportedLanguages,
      problemSupportedLanguages: compat.supportedLanguages,
      sourcePlatform: problem.sourcePlatform,
      source: problem.source,
      originalUrl: problem.originalUrl,
      externalRating: problem.externalRating,
      acceptanceRate: problem.acceptanceRate,
      solvedCountExternal: problem.solvedCountExternal,
      timeComplexity: problem.timeComplexity,
      spaceComplexity: problem.spaceComplexity,
      estimatedMinutes: problem.estimatedMinutes,
      isRunnable: problem.isRunnable,
      metadataOnly: problem.metadataOnly,
      licenseVerified: problem.licenseVerified,
      topics: problem.topics,
      createdAt: problem.createdAt.toISOString(),
    },
    progress: userProgress,
    submissions,
    relatedRecommendations: recommendations.filter((r) => r.problemId !== problem.id),
    sandboxCapabilities,
  });
}
