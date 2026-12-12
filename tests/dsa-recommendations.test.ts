import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockUserFindUnique,
  mockAccountFindFirst,
  mockArtifactFindMany,
  mockDigitalTwinFindFirst,
  mockTwinSkillUpdate,
  mockTwinSkillUpsert,
  mockTwinActivityCreate,
  mockProgressFindMany,
  mockSubmissionFindMany,
  mockProblemFindMany,
  mockProblemCount,
  mockRecFindMany,
  mockRecDeleteMany,
  mockRecCreateMany,
} = vi.hoisted(() => ({
  mockUserFindUnique: vi.fn(),
  mockAccountFindFirst: vi.fn(),
  mockArtifactFindMany: vi.fn(),
  mockDigitalTwinFindFirst: vi.fn(),
  mockTwinSkillUpdate: vi.fn(),
  mockTwinSkillUpsert: vi.fn(),
  mockTwinActivityCreate: vi.fn(),
  mockProgressFindMany: vi.fn(),
  mockSubmissionFindMany: vi.fn(),
  mockProblemFindMany: vi.fn(),
  mockProblemCount: vi.fn(),
  mockRecFindMany: vi.fn(),
  mockRecDeleteMany: vi.fn(),
  mockRecCreateMany: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    user: { findUnique: mockUserFindUnique },
    account: { findFirst: mockAccountFindFirst },
    evidenceArtifact: { findMany: mockArtifactFindMany },
    digitalTwin: { findFirst: mockDigitalTwinFindFirst },
    twinSkill: { update: mockTwinSkillUpdate, upsert: mockTwinSkillUpsert },
    twinActivityEvent: { create: mockTwinActivityCreate },
    userProblemProgress: { findMany: mockProgressFindMany },
    problemSubmission: { findMany: mockSubmissionFindMany },
    problem: { findMany: mockProblemFindMany, count: mockProblemCount },
    problemRecommendation: {
      findMany: mockRecFindMany,
      deleteMany: mockRecDeleteMany,
      createMany: mockRecCreateMany,
    },
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        problemRecommendation: {
          deleteMany: mockRecDeleteMany,
          createMany: mockRecCreateMany,
        },
      }),
  },
}));

import { computeDsaProgressFromRecords } from "@/lib/dsa/progress";
import {
  collectUserRecommendationContext,
  getOrRefreshRecommendations,
  rankRecommendationsDeterministically,
  RECOMMENDATION_TTL_MS,
  type RecommendationCandidateProblem,
  type RecommendationUserContext,
} from "@/lib/dsa/recommendations";

const SAMPLE_PROBLEMS: RecommendationCandidateProblem[] = [
  {
    id: "p_easy_arr",
    slug: "easy-arrays-1",
    title: "Two Element Target Sum",
    difficulty: "Easy",
    sourcePlatform: "Google Research MBPP",
    originalUrl: "https://example.org/easy-arrays",
    estimatedMinutes: 12,
    acceptanceRate: null,
    supportedLanguages: ["typescript", "python"],
    topics: [{ topicSlug: "arrays", topicName: "Arrays" }],
  },
  {
    id: "p_easy_dp",
    slug: "easy-dp-1",
    title: "Minimum Climbing Steps",
    difficulty: "Easy",
    sourcePlatform: "Codeforces (TACO-verified MIT)",
    originalUrl: "https://example.org/easy-dp",
    estimatedMinutes: 15,
    acceptanceRate: null,
    supportedLanguages: ["typescript", "python"],
    topics: [{ topicSlug: "dynamic-programming", topicName: "Dynamic Programming" }],
  },
  {
    id: "p_med_dp",
    slug: "med-dp-1",
    title: "Knapsack Partition Balance",
    difficulty: "Medium",
    sourcePlatform: "Codeforces (TACO-verified MIT)",
    originalUrl: "https://example.org/med-dp",
    estimatedMinutes: 25,
    acceptanceRate: null,
    supportedLanguages: ["typescript", "python"],
    topics: [{ topicSlug: "dynamic-programming", topicName: "Dynamic Programming" }],
  },
  {
    id: "p_med_graph",
    slug: "med-graph-1",
    title: "Shortest Service Hop",
    difficulty: "Medium",
    sourcePlatform: "Codeforces (TACO-verified MIT)",
    originalUrl: "https://example.org/med-graph",
    estimatedMinutes: 25,
    acceptanceRate: null,
    supportedLanguages: ["typescript", "python"],
    topics: [{ topicSlug: "graphs", topicName: "Graphs" }],
  },
  {
    id: "p_easy_hash",
    slug: "easy-hash-1",
    title: "First Unique Request ID",
    difficulty: "Easy",
    sourcePlatform: "Exercism",
    originalUrl: "https://example.org/easy-hash",
    estimatedMinutes: 12,
    acceptanceRate: null,
    supportedLanguages: ["typescript", "python"],
    topics: [{ topicSlug: "hashing", topicName: "Hashing" }],
  },
];

function makeEmptyContext(
  overrides?: Partial<RecommendationUserContext>
): RecommendationUserContext {
  return {
    userId: "user_1",
    targetRole: "Backend Distributed Systems Engineer",
    selectedSkills: [],
    githubConnected: false,
    githubPrivateCodeConsent: false,
    resumeSkills: [],
    resumeTechnologies: [],
    githubLanguages: [],
    githubTechnologies: [],
    verifiedTwinSkills: [],
    progressRows: [],
    submissions: [],
    progressSummary: computeDsaProgressFromRecords({
      progressRows: [],
      submissions: [],
      catalogCounts: { easyAvailable: 968, mediumAvailable: 452 },
    }),
    ...overrides,
  };
}

describe("Phase 11 Personalized Recommendation & Progress Engine (11-03)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.GEMINI_API_KEY;
    mockProblemCount.mockResolvedValue(400);
  });

  it("handles missing resume, disconnected GitHub, and empty submission history gracefully without fabricating weaknesses", () => {
    const ctx = makeEmptyContext();
    expect(ctx.progressSummary.weakestTopics).toEqual([]);
    expect(ctx.progressSummary.submissionSuccessRate).toBeNull();
    expect(ctx.progressSummary.currentStreakDays).toBe(0);

    const recs = rankRecommendationsDeterministically({
      context: ctx,
      candidates: SAMPLE_PROBLEMS,
      limit: 5,
    });

    expect(recs.length).toBe(5);
    // Novices receive Easy problems ahead of Medium problems
    expect(recs[0].difficulty).toBe("Easy");
    expect(recs[0].currentProficiency).toBe(0);
    expect(recs[0].aiStatus).toBe("deterministic");
    expect(recs[0].whyRecommended).toContain("foundational");
    expect(recs[0].whyRecommended).not.toContain("GitHub");
  });

  it("treats GitHub languages strictly as familiarity context and never equates GitHub activity with DSA proficiency", async () => {
    mockUserFindUnique.mockResolvedValueOnce({
      id: "user_gh",
      targetRole: "Backend Distributed Systems Engineer",
      selectedSkills: ["TypeScript", "PostgreSQL"],
      githubUsername: "dev-alice",
      githubPrivateCodeConsent: false, // private repos must be excluded!
    });
    mockAccountFindFirst.mockResolvedValueOnce({ access_token: "enc:tok" });
    mockArtifactFindMany.mockResolvedValueOnce([
      {
        type: "github_repo",
        title: "alice/public-api",
        metadata: {
          isPrivate: false,
          language: "TypeScript",
          languagesBreakdown: { TypeScript: 90000, Go: 40000 },
          frameworks: ["PostgreSQL", "Redis"],
        },
      },
      {
        type: "github_repo",
        title: "alice/secret-private-repo",
        metadata: {
          isPrivate: true,
          language: "Rust",
          frameworks: ["SecretFramework"],
        },
      },
    ]);
    mockDigitalTwinFindFirst.mockResolvedValueOnce({
      skills: [
        {
          score: 88,
          targetBenchmark: 80,
          verificationStatus: "Verified",
          sourceKind: "github_repo", // GitHub-derived Twin skill must not inflate DSA proof!
          skill: { slug: "dsa-hashing", name: "Hashing", domain: "Backend" },
        },
      ],
    });
    mockProgressFindMany.mockResolvedValueOnce([]);
    mockSubmissionFindMany.mockResolvedValueOnce([]);

    const ctx = await collectUserRecommendationContext("user_gh");
    expect(ctx).not.toBeNull();
    expect(ctx!.githubConnected).toBe(true);
    expect(ctx!.githubLanguages).toContain("TypeScript");
    // Unconsented private repo language MUST be ignored
    expect(ctx!.githubLanguages).not.toContain("Rust");

    const recs = rankRecommendationsDeterministically({
      context: ctx!,
      candidates: SAMPLE_PROBLEMS,
      limit: 4,
    });
    // GitHub repos NEVER inflate currentProficiency above 0 without real coding submissions
    expect(recs[0].currentProficiency).toBe(0);
    expect(recs[0].difficulty).toBe("Easy");
  });

  it("prioritizes weak topics from actual failed coding submissions and respects Easy-to-Medium progression", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    const submissions = [
      {
        id: "s1",
        problemId: "p_other_dp_1",
        passedCount: 1,
        totalCount: 5,
        passRate: 0.2,
        status: "failed",
        createdAt: new Date("2026-12-06T11:00:00Z"),
        problem: {
          difficulty: "Easy",
          topics: [{ topicSlug: "dynamic-programming", topicName: "Dynamic Programming" }],
        },
      },
      {
        id: "s2",
        problemId: "p_other_dp_2",
        passedCount: 2,
        totalCount: 5,
        passRate: 0.4,
        status: "failed",
        createdAt: new Date("2026-12-05T11:00:00Z"),
        problem: {
          difficulty: "Easy",
          topics: [{ topicSlug: "dynamic-programming", topicName: "Dynamic Programming" }],
        },
      },
    ];

    const summary = computeDsaProgressFromRecords({
      progressRows: [
        {
          problemId: "p_other_dp_1",
          status: "attempted",
          attemptsCount: 2,
          bestPassRate: 0.2,
          firstSolvedAt: null,
          lastAttemptAt: new Date("2026-12-06T11:00:00Z"),
          problem: {
            difficulty: "Easy",
            topics: [{ topicSlug: "dynamic-programming", topicName: "Dynamic Programming" }],
          },
        },
      ],
      submissions,
      catalogCounts: { easyAvailable: 968, mediumAvailable: 452 },
      now,
    });

    expect(summary.weakestTopics.map((t) => t.topicSlug)).toContain(
      "dynamic-programming"
    );

    const ctx = makeEmptyContext({
      submissions,
      progressSummary: summary,
    });

    const recs = rankRecommendationsDeterministically({
      context: ctx,
      candidates: SAMPLE_PROBLEMS,
      limit: 5,
      now,
    });

    // Struggling in Dynamic Programming -> recommends Easy DP remediation first, NOT Medium DP!
    expect(recs[0].slug).toBe("easy-dp-1");
    expect(recs[0].whyRecommended).toContain("Dynamic Programming");
    expect(recs[0].whyRecommended).toContain("30%");
    const easyDpIdx = recs.findIndex((r) => r.slug === "easy-dp-1");
    const medDpIdx = recs.findIndex((r) => r.slug === "med-dp-1");
    expect(easyDpIdx).toBeLessThan(medDpIdx);
  });

  it("unlocks Medium progression once user demonstrates verified Easy mastery and avoids already-solved problems", () => {
    const solvedRows = ["s_a", "s_b", "s_c"].map((pid, idx) => ({
      problemId: pid,
      status: "solved",
      attemptsCount: 1,
      bestPassRate: 1,
      firstSolvedAt: new Date(`2026-12-0${4 + idx}T10:00:00Z`),
      lastAttemptAt: new Date(`2026-12-0${4 + idx}T10:00:00Z`),
      problem: {
        difficulty: "Easy",
        topics: [{ topicSlug: "arrays", topicName: "Arrays" }],
      },
    }));

    const solvedSubs = solvedRows.map((r, i) => ({
      id: `sub_${i}`,
      problemId: r.problemId,
      passedCount: 4,
      totalCount: 4,
      passRate: 1,
      status: "passed",
      createdAt: r.firstSolvedAt!,
      problem: r.problem,
    }));

    const summary = computeDsaProgressFromRecords({
      progressRows: [
        ...solvedRows,
        {
          problemId: "p_easy_arr",
          status: "solved",
          attemptsCount: 1,
          bestPassRate: 1,
          firstSolvedAt: new Date("2026-12-06T10:00:00Z"),
          lastAttemptAt: new Date("2026-12-06T10:00:00Z"),
          problem: {
            difficulty: "Easy",
            topics: [{ topicSlug: "arrays", topicName: "Arrays" }],
          },
        },
      ],
      submissions: solvedSubs,
      catalogCounts: { easyAvailable: 968, mediumAvailable: 452 },
      now: new Date("2026-12-06T15:00:00Z"),
    });

    expect(summary.currentStreakDays).toBe(3);
    expect(summary.easySolved).toBe(4);
    expect(summary.submissionSuccessRate).toBe(100);

    const ctx = makeEmptyContext({
      progressRows: [
        ...solvedRows,
        {
          problemId: "p_easy_arr",
          status: "solved",
          attemptsCount: 1,
          bestPassRate: 1,
          firstSolvedAt: new Date("2026-12-06T10:00:00Z"),
          lastAttemptAt: new Date("2026-12-06T10:00:00Z"),
          problem: {
            difficulty: "Easy",
            topics: [{ topicSlug: "arrays", topicName: "Arrays" }],
          },
        },
      ],
      submissions: solvedSubs,
      progressSummary: summary,
    });

    const recs = rankRecommendationsDeterministically({
      context: ctx,
      candidates: SAMPLE_PROBLEMS,
      limit: 5,
    });

    // Already solved p_easy_arr MUST NOT be repeated
    expect(recs.some((r) => r.problemId === "p_easy_arr")).toBe(false);
    // Medium problems for target role (Graphs / DP) rank strongly after Easy mastery
    expect(recs.slice(0, 2).some((r) => r.difficulty === "Medium")).toBe(true);
  });

  it("persists scoped recommendations, reuses fresh cache, invalidates stale/solved cache, and never modifies TwinSkill", async () => {
    // 1. Fresh cache reuse
    const freshDate = new Date();
    mockRecFindMany.mockResolvedValueOnce([
      {
        problemId: "p_easy_arr",
        rank: 1,
        priorityScore: 72,
        whyRecommended: "Foundational array practice.",
        targetSkill: "Arrays & Matrix Traversal",
        currentProficiency: 0,
        expectedDifficulty: "Easy",
        learningObjective: "Pass basic array cases.",
        evidenceSignals: [],
        aiStatus: "deterministic",
        aiProvider: null,
        aiModel: null,
        generatedAt: freshDate,
        problem: {
          ...SAMPLE_PROBLEMS[0],
          isRunnable: true,
          metadataOnly: false,
          licenseVerified: true,
        },
      },
    ]);
    mockUserFindUnique.mockResolvedValueOnce({
      evidenceUpdatedAt: new Date(freshDate.getTime() - 60_000),
    });
    mockProgressFindMany.mockResolvedValueOnce([]);

    const cached = await getOrRefreshRecommendations("user_iso", { limit: 5 });
    expect(cached).toHaveLength(1);
    expect(mockRecFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user_iso" } })
    );
    expect(mockRecCreateMany).not.toHaveBeenCalled();

    // 2. Expired cache invalidates and recomputes scoped to user_iso without touching TwinSkill
    const expiredDate = new Date(Date.now() - RECOMMENDATION_TTL_MS - 60_000);
    mockRecFindMany.mockResolvedValueOnce([
      {
        problemId: "p_easy_arr",
        rank: 1,
        generatedAt: expiredDate,
        problem: {
          ...SAMPLE_PROBLEMS[0],
          isRunnable: true,
          metadataOnly: false,
          licenseVerified: true,
        },
      },
    ]);
    mockUserFindUnique
      .mockResolvedValueOnce({ evidenceUpdatedAt: null })
      .mockResolvedValueOnce({
        id: "user_iso",
        targetRole: "AI Systems Architect",
        selectedSkills: ["Python"],
        githubUsername: null,
        githubPrivateCodeConsent: false,
      });
    mockProgressFindMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    mockAccountFindFirst.mockResolvedValueOnce(null);
    mockArtifactFindMany.mockResolvedValueOnce([]);
    mockDigitalTwinFindFirst.mockResolvedValueOnce(null);
    mockSubmissionFindMany.mockResolvedValueOnce([]);
    mockProblemFindMany
      .mockResolvedValueOnce(SAMPLE_PROBLEMS.filter((p) => p.difficulty === "Easy"))
      .mockResolvedValueOnce(SAMPLE_PROBLEMS.filter((p) => p.difficulty === "Medium"));

    const recomputed = await getOrRefreshRecommendations("user_iso", { limit: 5 });
    expect(recomputed.length).toBe(5);
    expect(mockRecDeleteMany).toHaveBeenCalledWith({ where: { userId: "user_iso" } });
    expect(mockRecCreateMany).toHaveBeenCalled();

    // Digital Twin Integrity: recommendation retrieval MUST NEVER touch TwinSkill or TwinActivityEvent
    expect(mockTwinSkillUpdate).not.toHaveBeenCalled();
    expect(mockTwinSkillUpsert).not.toHaveBeenCalled();
    expect(mockTwinActivityCreate).not.toHaveBeenCalled();
  });

  it("returns empty recommendations cleanly when candidate bank is empty", async () => {
    mockRecFindMany.mockResolvedValueOnce([]);
    mockUserFindUnique
      .mockResolvedValueOnce({ evidenceUpdatedAt: null })
      .mockResolvedValueOnce({
        id: "user_empty",
        targetRole: "Senior Full-Stack Engineer",
        selectedSkills: [],
        githubUsername: null,
        githubPrivateCodeConsent: false,
      });
    mockProgressFindMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    mockAccountFindFirst.mockResolvedValueOnce(null);
    mockArtifactFindMany.mockResolvedValueOnce([]);
    mockDigitalTwinFindFirst.mockResolvedValueOnce(null);
    mockSubmissionFindMany.mockResolvedValueOnce([]);
    mockProblemFindMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);

    const recs = await getOrRefreshRecommendations("user_empty");
    expect(recs).toEqual([]);
    expect(mockRecCreateMany).not.toHaveBeenCalled();
  });
});
