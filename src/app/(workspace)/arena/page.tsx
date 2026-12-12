import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Coding Arena | CAPABL",
  description:
    "Solve verified Easy and Medium algorithmic challenges in the CAPABL isolated sandbox IDE.",
};
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureChallengesSeeded } from "@/lib/assessments/catalog";
import { getCachedOrSyncCodeforcesProblems } from "@/lib/assessments/codeforces";
import { sanitizeSampleTestCases } from "@/lib/dsa/problems";
import { getUserDsaProgress } from "@/lib/dsa/progress";
import { getOrRefreshRecommendations } from "@/lib/dsa/recommendations";
import { CANONICAL_DSA_TOPICS } from "@/lib/dsa/topics";
import {
  getVerifiedSandboxCapabilities,
  resolveProblemLanguageCompatibility,
} from "@/lib/sandbox/languages";
import {
  isRemoteSandboxConfigured,
  type SandboxTestCase,
} from "@/lib/sandbox/runner";
import {
  CodingArenaDiscovery,
  type DiscoveryProblemItem,
  type DiscoveryTopicSummary,
} from "@/components/arena/CodingArenaDiscovery";
import {
  CodingArenaWorkspace,
  type ArenaChallengeView,
  type DsaProblemDetailView,
  type DsaProblemExampleView,
} from "@/components/arena/CodingArenaWorkspace";

const PAGE_SIZE = 20;

const DISCOVERY_PROBLEM_SELECT = {
  id: true,
  slug: true,
  title: true,
  difficulty: true,
  sourcePlatform: true,
  originalUrl: true,
  estimatedMinutes: true,
  acceptanceRate: true,
  solvedCountExternal: true,
  supportedLanguages: true,
  isRunnable: true,
  metadataOnly: true,
  sampleTestCases: true,
  dailyFeaturedDate: true,
  createdAt: true,
  topics: { select: { topicSlug: true, topicName: true } },
  source: { select: { key: true, name: true, licenseName: true } },
} as const;

type DiscoveryProblemRow = Prisma.ProblemGetPayload<{
  select: typeof DISCOVERY_PROBLEM_SELECT & {
    progressRecords: {
      select: { status: true; attemptsCount: true; bestPassRate: true };
    };
  };
}>;

function serializeDiscoveryProblem(p: DiscoveryProblemRow): DiscoveryProblemItem {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    difficulty: p.difficulty,
    topics: p.topics,
    sourcePlatform: p.sourcePlatform,
    source: p.source,
    originalUrl: p.originalUrl,
    estimatedMinutes: p.estimatedMinutes,
    acceptanceRate: p.acceptanceRate,
    solvedCountExternal: p.solvedCountExternal,
    supportedLanguages: p.supportedLanguages,
    isRunnable: p.isRunnable,
    metadataOnly: p.metadataOnly,
    sampleCaseCount: sanitizeSampleTestCases(p.sampleTestCases).length,
    userStatus: p.progressRecords[0]?.status ?? "unsolved",
    attemptsCount: p.progressRecords[0]?.attemptsCount ?? 0,
    bestPassRate: p.progressRecords[0]?.bestPassRate ?? 0,
    dailyFeaturedDate: p.dailyFeaturedDate?.toISOString() ?? null,
    createdAt: p.createdAt.toISOString(),
  };
}

export default async function CodingArenaPage({
  searchParams,
}: {
  searchParams: Promise<{
    problem?: string;
    challenge?: string;
    topic?: string;
  }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth?callbackUrl=/arena");
  }
  const userId = session.user.id;

  const [params, userRecord] = await Promise.all([
    searchParams,
    db.user.findUnique({
      where: { id: userId },
      select: { isDemo: true },
    }),
  ]);

  const isDemo = Boolean(session.user.isDemo || userRecord?.isDemo);
  const problemLookup = params.problem?.trim();
  const legacyChallengeSlug = params.challenge?.trim();
  const initialTopic = params.topic?.trim();

  // Mode 1: Personalized DSA Problem IDE Workspace (?problem=<slug>)
  if (problemLookup) {
    const problem = await db.problem.findFirst({
      where: {
        OR: [{ slug: problemLookup }, { id: problemLookup }],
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
        hiddenTestCases: true, // Used server-side only to count hidden cases
        harnessType: true,
        starterCode: true,
        supportedLanguages: true,
        sourcePlatform: true,
        originalUrl: true,
        externalRating: true,
        acceptanceRate: true,
        timeComplexity: true,
        spaceComplexity: true,
        estimatedMinutes: true,
        isRunnable: true,
        metadataOnly: true,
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
      return (
        <div className="mx-auto max-w-xl rounded-xl border border-[#292929] bg-[#171717] p-8 text-center">
          <h1 className="type-h2 font-display text-[#F5F3EE]">
            Problem Not Found
          </h1>
          <p className="mt-2 text-sm text-[#999999]">
            We couldn&apos;t find that coding problem in your practice bank.
          </p>
          <Link
            href="/arena"
            className="mt-5 inline-flex items-center rounded-md border border-[#C6B99F]/50 bg-[#C6B99F] px-4 py-2 text-xs font-semibold text-[#0B0B0B] transition-opacity hover:opacity-90"
          >
            Back to Problem Bank
          </Link>
        </div>
      );
    }

    const [userProgress, dsaSubmissions, recommendations, sandboxCapabilities] = await Promise.all([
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
          aiProvider: true,
          aiModel: true,
          createdAt: true,
        },
      }),
      getOrRefreshRecommendations(userId, { limit: 5, useGemini: false }),
      getVerifiedSandboxCapabilities(),
    ]);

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
    const verifiedProblemLanguages = compat.supportedLanguages.filter((l) =>
      verifiedLangSet.has(l)
    );

    const dsaProblem: DsaProblemDetailView = {
      id: problem.id,
      slug: problem.slug,
      title: problem.title,
      description: problem.description,
      difficulty: problem.difficulty,
      topics: problem.topics,
      constraintsText: problem.constraintsText,
      inputFormat: problem.inputFormat,
      outputFormat: problem.outputFormat,
      examples: Array.isArray(problem.examples)
        ? (problem.examples as unknown as DsaProblemExampleView[])
        : [],
      sampleTestCases: sanitizeSampleTestCases(problem.sampleTestCases),
      hiddenCaseCount,
      harnessType: problem.harnessType,
      starterCode: compat.starterCode as Record<string, string>,
      supportedLanguages:
        verifiedProblemLanguages.length > 0
          ? verifiedProblemLanguages
          : compat.supportedLanguages,
      sourcePlatform: problem.sourcePlatform,
      originalUrl: problem.originalUrl,
      externalRating: problem.externalRating,
      acceptanceRate: problem.acceptanceRate,
      timeComplexity: problem.timeComplexity,
      spaceComplexity: problem.spaceComplexity,
      estimatedMinutes: problem.estimatedMinutes,
      isRunnable: problem.isRunnable,
      metadataOnly: problem.metadataOnly,
      source: problem.source,
    };

    const serializedProgress = userProgress
      ? {
          status: userProgress.status,
          attemptsCount: userProgress.attemptsCount,
          bestPassRate: userProgress.bestPassRate,
          bestScore: userProgress.bestScore,
          lastLanguage: userProgress.lastLanguage,
          lastCode: userProgress.lastCode,
          bestTimeTakenSec: userProgress.bestTimeTakenSec,
          firstSolvedAt: userProgress.firstSolvedAt?.toISOString() ?? null,
          lastAttemptAt: userProgress.lastAttemptAt?.toISOString() ?? null,
        }
      : null;

    const serializedSubmissions = dsaSubmissions.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
    }));

    const relatedRecommendations = recommendations
      .filter((r) => r.problemId !== problem.id)
      .slice(0, 4);

    return (
      <CodingArenaWorkspace
        dsaProblem={dsaProblem}
        initialDsaProgress={serializedProgress}
        initialDsaSubmissions={serializedSubmissions}
        relatedRecommendations={relatedRecommendations}
        remoteSandboxEnabled={isRemoteSandboxConfigured()}
        sandboxCapabilities={sandboxCapabilities}
      />
    );
  }

  // Mode 2: Legacy Verified Coding Benchmark (?challenge=<slug>)
  if (legacyChallengeSlug) {
    await ensureChallengesSeeded();

    const [challenges, submissions, externalPractice, sandboxCapabilities] = await Promise.all([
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
          userId,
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

    const serializedChallenges: ArenaChallengeView[] = challenges.map((c) => {
      const cases = Array.isArray(c.testCases)
        ? (c.testCases as unknown as SandboxTestCase[])
        : [];
      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        difficulty: c.difficulty,
        prompt: c.prompt,
        constraints:
          c.constraints && typeof c.constraints === "object"
            ? (c.constraints as ArenaChallengeView["constraints"])
            : {},
        publicCases: cases
          .filter((tc) => !tc.hidden)
          .map((tc) => ({ id: tc.id, name: tc.name, expected: tc.expected })),
        totalCaseCount: cases.length,
        starterCode:
          c.starterCode && typeof c.starterCode === "object"
            ? (c.starterCode as Record<string, string>)
            : {},
      };
    });

    const serializedSubmissions = submissions.map((s) => ({
      ...s,
      createdAt: s.createdAt.toISOString(),
    }));

    return (
      <CodingArenaWorkspace
        challenges={serializedChallenges}
        initialSlug={legacyChallengeSlug}
        initialSubmissions={serializedSubmissions}
        externalPractice={externalPractice}
        remoteSandboxEnabled={isRemoteSandboxConfigured()}
        sandboxCapabilities={sandboxCapabilities}
      />
    );
  }

  // Mode 3: Default Coding Arena Discovery Hub (/arena)
  const runnableWhere: Prisma.ProblemWhereInput = {
    isRunnable: true,
    metadataOnly: false,
    licenseVerified: true,
    ...(initialTopic && initialTopic !== "all"
      ? { topics: { some: { topicSlug: initialTopic } } }
      : {}),
  };

  const [
    total,
    initialRows,
    progress,
    attemptedCount,
    groupedTopics,
    recommendations,
    featuredDailyRow,
  ] = await Promise.all([
    db.problem.count({ where: runnableWhere }),
    db.problem.findMany({
      where: runnableWhere,
      orderBy: [
        { difficulty: "asc" },
        { solvedCountExternal: "desc" },
        { id: "asc" },
      ],
      take: PAGE_SIZE,
      select: {
        ...DISCOVERY_PROBLEM_SELECT,
        progressRecords: {
          where: { userId },
          select: { status: true, attemptsCount: true, bestPassRate: true },
        },
      },
    }),
    getUserDsaProgress(userId),
    db.userProblemProgress.count({
      where: { userId, status: "attempted" },
    }),
    db.problemTopic.groupBy({
      by: ["topicSlug"],
      where: {
        problem: {
          isRunnable: true,
          metadataOnly: false,
          licenseVerified: true,
        },
      },
      _count: { problemId: true },
    }),
    getOrRefreshRecommendations(userId, { limit: 6, useGemini: false }),
    db.problem.findFirst({
      where: {
        isRunnable: true,
        metadataOnly: false,
        licenseVerified: true,
        dailyFeaturedDate: { not: null },
      },
      orderBy: [{ dailyFeaturedDate: "desc" }, { id: "asc" }],
      select: {
        ...DISCOVERY_PROBLEM_SELECT,
        progressRecords: {
          where: { userId },
          select: { status: true, attemptsCount: true, bestPassRate: true },
        },
      },
    }),
  ]);

  let dailyRow = featuredDailyRow;
  if (!dailyRow) {
    dailyRow = initialRows[0] ?? null;
  }

  const countBySlug = new Map(
    groupedTopics.map((row) => [row.topicSlug, row._count.problemId])
  );
  const userTopicBySlug = new Map(
    progress.topicBreakdown.map((t) => [t.topicSlug, t])
  );

  const initialTopics: DiscoveryTopicSummary[] = CANONICAL_DSA_TOPICS.map(
    (topic) => {
      const userMetrics = userTopicBySlug.get(topic.slug);
      return {
        slug: topic.slug,
        name: topic.name,
        twinDomain: topic.twinDomain,
        problemCount: countBySlug.get(topic.slug) ?? 0,
        solvedCount: userMetrics?.solvedCount ?? 0,
        attemptedCount: userMetrics?.attemptedCount ?? 0,
        proficiencyScore: userMetrics?.proficiencyScore ?? null,
        isWeakTopic: userMetrics?.isWeakTopic ?? false,
      };
    }
  );

  const initialProblems = initialRows.map(serializeDiscoveryProblem);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <CodingArenaDiscovery
      initialProblems={initialProblems}
      initialTotal={total}
      initialTotalPages={totalPages}
      initialRecommendations={recommendations}
      initialTopics={initialTopics}
      initialStats={{
        ...progress,
        attemptedCount,
      }}
      initialDailyProblem={
        dailyRow ? serializeDiscoveryProblem(dailyRow) : null
      }
      initialTopic={initialTopic}
      isDemo={isDemo}
    />
  );
}
