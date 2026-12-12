import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";

const {
  mockAuth,
  mockEnforceRateLimit,
  mockRunCodeInSandbox,
  mockEvaluateCodeSubmission,
  mockRecalculateDigitalTwin,
  mockGetUserDsaProgress,
  mockGetOrRefreshRecs,
  mockInvalidateRecs,
  mockProblemFindMany,
  mockProblemFindFirst,
  mockProblemFindUnique,
  mockProblemCount,
  mockTopicGroupBy,
  mockProgressFindUnique,
  mockProgressUpsert,
  mockProgressCount,
  mockSubmissionFindFirst,
  mockSubmissionFindMany,
  mockSubmissionCreate,
  mockTwinFindFirst,
  mockTwinCreate,
  mockSkillUpsert,
  mockTwinSkillFindUnique,
  mockTwinSkillUpsert,
  mockActivityCreate,
  mockSyncJobFindFirst,
  mockRequireAdminUser,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockEnforceRateLimit: vi.fn(),
  mockRunCodeInSandbox: vi.fn(),
  mockEvaluateCodeSubmission: vi.fn(),
  mockRecalculateDigitalTwin: vi.fn(),
  mockGetUserDsaProgress: vi.fn(),
  mockGetOrRefreshRecs: vi.fn(),
  mockInvalidateRecs: vi.fn(),
  mockProblemFindMany: vi.fn(),
  mockProblemFindFirst: vi.fn(),
  mockProblemFindUnique: vi.fn(),
  mockProblemCount: vi.fn(),
  mockTopicGroupBy: vi.fn(),
  mockProgressFindUnique: vi.fn(),
  mockProgressUpsert: vi.fn(),
  mockProgressCount: vi.fn(),
  mockSubmissionFindFirst: vi.fn(),
  mockSubmissionFindMany: vi.fn(),
  mockSubmissionCreate: vi.fn(),
  mockTwinFindFirst: vi.fn(),
  mockTwinCreate: vi.fn(),
  mockSkillUpsert: vi.fn(),
  mockTwinSkillFindUnique: vi.fn(),
  mockTwinSkillUpsert: vi.fn(),
  mockActivityCreate: vi.fn(),
  mockSyncJobFindFirst: vi.fn(),
  mockRequireAdminUser: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/security/rate-limit", () => ({
  RATE_LIMIT_POLICIES: {
    arenaExec: { name: "arena-exec", limit: 20, windowSec: 300 },
    aiSynthesis: { name: "ai-synthesis", limit: 15, windowSec: 900 },
  },
  enforceRateLimit: (...args: unknown[]) => mockEnforceRateLimit(...args),
  rateLimitResponse: () =>
    NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 }),
}));

vi.mock("@/lib/security/request-origin", () => ({
  validateRequestOrigin: () => ({ valid: true }),
  invalidOriginResponse: () =>
    NextResponse.json({ error: "Invalid origin" }, { status: 403 }),
}));

vi.mock("@/lib/security/demo-guard", () => ({
  requireAdminUser: (...args: unknown[]) => mockRequireAdminUser(...args),
}));

vi.mock("@/lib/sandbox/runner", () => ({
  runCodeInSandbox: (...args: unknown[]) => mockRunCodeInSandbox(...args),
}));

vi.mock("@/lib/ai/evaluate-submission", () => ({
  evaluateCodeSubmission: (...args: unknown[]) =>
    mockEvaluateCodeSubmission(...args),
}));

vi.mock("@/lib/twin/engine", () => ({
  recalculateDigitalTwin: (...args: unknown[]) =>
    mockRecalculateDigitalTwin(...args),
}));

vi.mock("@/lib/dsa/progress", () => ({
  getUserDsaProgress: (...args: unknown[]) => mockGetUserDsaProgress(...args),
}));

vi.mock("@/lib/dsa/recommendations", () => ({
  getOrRefreshRecommendations: (...args: unknown[]) =>
    mockGetOrRefreshRecs(...args),
  invalidateUserRecommendations: (...args: unknown[]) =>
    mockInvalidateRecs(...args),
}));

vi.mock("@/lib/db", () => ({
  db: {
    problem: {
      findMany: mockProblemFindMany,
      findFirst: mockProblemFindFirst,
      findUnique: mockProblemFindUnique,
      count: mockProblemCount,
      groupBy: vi.fn().mockResolvedValue([]),
    },
    problemTopic: {
      groupBy: mockTopicGroupBy,
    },
    userProblemProgress: {
      findUnique: mockProgressFindUnique,
      upsert: mockProgressUpsert,
      count: mockProgressCount,
    },
    problemSubmission: {
      findFirst: mockSubmissionFindFirst,
      findMany: mockSubmissionFindMany,
      create: mockSubmissionCreate,
    },
    problemSyncJob: {
      findFirst: mockSyncJobFindFirst,
    },
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        userProblemProgress: {
          findUnique: mockProgressFindUnique,
          upsert: mockProgressUpsert,
        },
        problemSubmission: {
          create: mockSubmissionCreate,
        },
        digitalTwin: {
          findFirst: mockTwinFindFirst,
          create: mockTwinCreate,
        },
        skill: { upsert: mockSkillUpsert },
        twinSkill: {
          findUnique: mockTwinSkillFindUnique,
          upsert: mockTwinSkillUpsert,
        },
        twinActivityEvent: { create: mockActivityCreate },
      }),
  },
}));

import { GET as listProblemsGet } from "@/app/api/problems/route";
import { GET as detailProblemGet } from "@/app/api/problems/[id]/route";
import { GET as topicsGet } from "@/app/api/problems/topics/route";
import { GET as statsGet } from "@/app/api/problems/stats/route";
import { GET as recsGet } from "@/app/api/problems/recommendations/route";
import { POST as recsRefreshPost } from "@/app/api/problems/recommendations/refresh/route";
import { POST as runPost } from "@/app/api/problems/run/route";
import { POST as submitPost } from "@/app/api/problems/submit/route";
import { POST as syncPost } from "@/app/api/problems/sync/route";

const SAMPLE_DB_PROBLEM = {
  id: "prob_1",
  slug: "mbpp-604-reverse-words",
  title: "Reverse Words",
  description: "Reverse the order of words in a sentence.",
  difficulty: "Easy",
  constraintsText: "Time limit: 2.5s",
  inputFormat: "s: string",
  outputFormat: "reversed string",
  examples: [{ input: 'reverseWords("a b")', output: '"b a"' }],
  sampleTestCases: [
    {
      id: "tc_sample_1",
      name: "Sample 1",
      kind: "function",
      fnName: "reverse_words",
      args: ["a b"],
      expected: "b a",
      hidden: false,
    },
  ],
  hiddenTestCases: [
    {
      id: "tc_hidden_1",
      name: "Secret Hidden Case",
      kind: "function",
      fnName: "reverse_words",
      args: ["SECRET_INPUT_TOKEN"],
      expected: "SECRET_OUTPUT_TOKEN",
      hidden: true,
    },
  ],
  harnessType: "function",
  starterCode: { typescript: "function reverseWords(s: string) { return s; }" },
  supportedLanguages: ["typescript", "javascript", "python", "go"],
  sourcePlatform: "Google Research MBPP",
  source: {
    key: "mbpp",
    name: "Google Research MBPP",
    licenseName: "CC-BY-4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    attributionText: "Google Research MBPP",
  },
  originalUrl: "https://huggingface.co/datasets/google-research-datasets/mbpp#task-604",
  externalRating: null,
  acceptanceRate: null,
  solvedCountExternal: null,
  timeComplexity: null,
  spaceComplexity: null,
  estimatedMinutes: 12,
  isRunnable: true,
  metadataOnly: false,
  licenseVerified: true,
  dailyFeaturedDate: null,
  createdAt: new Date("2026-12-06T00:00:00Z"),
  topics: [{ topicSlug: "strings", topicName: "Strings" }],
  progressRecords: [],
};

describe("Phase 11 Wave 4 DSA Backend APIs & Integration (11-04)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user_1", isDemo: false } });
    mockEnforceRateLimit.mockResolvedValue({ allowed: true, headers: {} });
    mockEvaluateCodeSubmission.mockResolvedValue({
      aiReviewStatus: "unavailable",
      provider: "none",
      model: null,
      codeQualityScore: null,
      timeComplexity: null,
      spaceComplexity: null,
      feedback: null,
      strengths: [],
      improvements: [],
    });
    mockRecalculateDigitalTwin.mockResolvedValue(undefined);
    mockInvalidateRecs.mockResolvedValue(undefined);
  });

  it("enforces authentication (401) across catalog, detail, run, submit, stats, and recommendations", async () => {
    mockAuth.mockResolvedValue(null);

    expect(
      (await listProblemsGet(new Request("http://localhost/api/problems"))).status
    ).toBe(401);
    expect(
      (
        await detailProblemGet(new Request("http://localhost/api/problems/prob_1"), {
          params: Promise.resolve({ id: "prob_1" }),
        })
      ).status
    ).toBe(401);
    expect((await topicsGet()).status).toBe(401);
    expect((await statsGet()).status).toBe(401);
    expect(
      (await recsGet(new Request("http://localhost/api/problems/recommendations"))).status
    ).toBe(401);
    expect(
      (
        await runPost(
          new Request("http://localhost/api/problems/run", {
            method: "POST",
            body: JSON.stringify({}),
          })
        )
      ).status
    ).toBe(401);
    expect(
      (
        await submitPost(
          new Request("http://localhost/api/problems/submit", {
            method: "POST",
            body: JSON.stringify({}),
          })
        )
      ).status
    ).toBe(401);
  });

  it("paginates, filters catalog (search/difficulty/topic/status), strips hidden tests, and protects Twin on detail open", async () => {
    mockProblemCount.mockResolvedValueOnce(1420);
    mockProblemFindMany.mockResolvedValueOnce([SAMPLE_DB_PROBLEM]);

    const res = await listProblemsGet(
      new Request(
        "http://localhost/api/problems?page=2&pageSize=10&difficulty=Easy&topic=strings&search=reverse&status=unsolved"
      )
    );
    expect(res.status).toBe(200);
    const bodyText = await res.text();
    const body = JSON.parse(bodyText);
    expect(body.total).toBe(1420);
    expect(body.page).toBe(2);
    expect(body.problems[0].slug).toBe("mbpp-604-reverse-words");
    expect(bodyText).not.toContain("SECRET_INPUT_TOKEN");
    expect(bodyText).not.toContain("hiddenTestCases");

    // Problem detail lookup by id/slug omits raw hidden tests & never modifies TwinSkill
    mockProblemFindFirst.mockResolvedValueOnce(SAMPLE_DB_PROBLEM);
    mockProgressFindUnique.mockResolvedValueOnce(null);
    mockSubmissionFindMany.mockResolvedValueOnce([]);
    mockGetOrRefreshRecs.mockResolvedValueOnce([]);

    const detailRes = await detailProblemGet(
      new Request("http://localhost/api/problems/mbpp-604-reverse-words"),
      { params: Promise.resolve({ id: "mbpp-604-reverse-words" }) }
    );
    expect(detailRes.status).toBe(200);
    const detailText = await detailRes.text();
    const detailJson = JSON.parse(detailText);
    expect(detailJson.problem.hiddenCaseCount).toBe(1);
    expect(detailJson.problem.totalCaseCount).toBe(2);
    expect(detailText).not.toContain("SECRET_INPUT_TOKEN");
    expect(detailText).not.toContain("SECRET_OUTPUT_TOKEN");
    expect(mockTwinSkillUpsert).not.toHaveBeenCalled();
    expect(mockRecalculateDigitalTwin).not.toHaveBeenCalled();
  });

  it("exposes /topics, /stats, /recommendations, and /recommendations/refresh with user scoping", async () => {
    mockTopicGroupBy.mockResolvedValueOnce([
      { topicSlug: "strings", _count: { problemId: 226 } },
    ]);
    mockGetUserDsaProgress.mockResolvedValueOnce({
      totalSolved: 2,
      easySolved: 2,
      mediumSolved: 0,
      easyAvailable: 968,
      mediumAvailable: 452,
      totalAvailable: 1420,
      totalSubmissions: 3,
      passedSubmissions: 2,
      submissionSuccessRate: 67,
      currentStreakDays: 1,
      weeklyActivity: [],
      passRateTrendDelta: null,
      topicBreakdown: [
        {
          topicSlug: "strings",
          topicName: "Strings",
          solvedCount: 2,
          attemptedCount: 0,
          submissionCount: 3,
          averagePassRate: 0.67,
          proficiencyScore: 60,
          sufficientEvidence: true,
          isWeakTopic: true,
        },
      ],
      weakestTopics: [],
      strongestTopics: [],
    });

    const topicsRes = await topicsGet();
    expect(topicsRes.status).toBe(200);
    const topicsJson = await topicsRes.json();
    expect(topicsJson.topics).toHaveLength(25);
    const strTopic = topicsJson.topics.find((t: { slug: string }) => t.slug === "strings");
    expect(strTopic.problemCount).toBe(226);
    expect(strTopic.solvedCount).toBe(2);

    mockGetUserDsaProgress.mockResolvedValueOnce({
      totalSolved: 2,
      easySolved: 2,
      mediumSolved: 0,
      totalAvailable: 1420,
      topicBreakdown: [],
      weakestTopics: [],
    });
    mockSubmissionFindMany.mockResolvedValueOnce([]);
    mockProgressCount.mockResolvedValueOnce(1);

    const statsRes = await statsGet();
    expect(statsRes.status).toBe(200);
    const statsJson = await statsRes.json();
    expect(statsJson.stats.attemptedCount).toBe(1);
    expect(statsJson.stats.totalSolved).toBe(2);

    mockGetOrRefreshRecs.mockResolvedValueOnce([{ problemId: "prob_1", rank: 1 }]);
    const recRes = await recsGet(
      new Request("http://localhost/api/problems/recommendations?limit=5")
    );
    expect(recRes.status).toBe(200);

    mockGetOrRefreshRecs.mockResolvedValueOnce([{ problemId: "prob_1", rank: 1 }]);
    const refreshRes = await recsRefreshPost(
      new Request("http://localhost/api/problems/recommendations/refresh", {
        method: "POST",
      })
    );
    expect(refreshRes.status).toBe(200);
    expect(mockGetOrRefreshRecs).toHaveBeenLastCalledWith("user_1", {
      forceRefresh: true,
      limit: 10,
      useGemini: true,
    });
  });

  it("POST /api/problems/run runs ONLY sample cases, enforces rate limit & metadata guard, and fails closed 503 when sandbox unavailable", async () => {
    // 1. Metadata-only guard
    mockProblemFindUnique.mockResolvedValueOnce({
      ...SAMPLE_DB_PROBLEM,
      isRunnable: false,
      metadataOnly: true,
    });
    const metaRes = await runPost(
      new Request("http://localhost/api/problems/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "meta-atcoder-abc001_a",
          language: "typescript",
          code: "function solve(s: string) { return s; }",
        }),
      })
    );
    expect(metaRes.status).toBe(400);

    // 2. Valid run checks sample cases ONLY and never modifies TwinSkill
    mockProblemFindUnique.mockResolvedValueOnce(SAMPLE_DB_PROBLEM);
    mockRunCodeInSandbox.mockResolvedValueOnce({
      status: "passed",
      mode: "node-permission-sandbox",
      language: "typescript",
      passedCount: 1,
      totalCount: 1,
      results: [{ id: "tc_sample_1", name: "Sample 1", passed: true, durationMs: 2 }],
      stdout: "",
      stderr: "",
      durationMs: 5,
    });
    const okRunRes = await runPost(
      new Request("http://localhost/api/problems/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problemId: "prob_1",
          language: "typescript",
          code: "function reverseWords(s: string) { return s.split(' ').reverse().join(' '); }",
        }),
      })
    );
    expect(okRunRes.status).toBe(200);
    expect(mockRunCodeInSandbox).toHaveBeenCalledWith(
      expect.objectContaining({
        testCases: [expect.objectContaining({ id: "tc_sample_1" })],
      })
    );
    expect(mockTwinSkillUpsert).not.toHaveBeenCalled();

    // 3. Sandbox unavailable -> fail closed HTTP 503
    mockProblemFindUnique.mockResolvedValueOnce(SAMPLE_DB_PROBLEM);
    mockRunCodeInSandbox.mockResolvedValueOnce({
      status: "sandbox_unavailable",
      mode: "unavailable",
      language: "typescript",
      passedCount: 0,
      totalCount: 1,
      results: [],
      stdout: "",
      stderr: "",
      durationMs: 0,
      error: "SANDBOX_API_URL required in production.",
    });
    const unavailableRes = await runPost(
      new Request("http://localhost/api/problems/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problemId: "prob_1",
          language: "typescript",
          code: "function reverseWords(s: string) { return s; }",
        }),
      })
    );
    expect(unavailableRes.status).toBe(503);

    // 4. Rate limited -> HTTP 429
    mockEnforceRateLimit.mockResolvedValueOnce({ allowed: false, headers: {} });
    const rlRes = await runPost(
      new Request("http://localhost/api/problems/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problemId: "prob_1",
          language: "typescript",
          code: "function reverseWords(s: string) { return s; }",
        }),
      })
    );
    expect(rlRes.status).toBe(429);
  });

  it("POST /api/problems/submit masks hidden cases, guards duplicate replays, and updates Digital Twin ONLY on verified pass", async () => {
    // 1. Failing submission: persists attempted, masks hidden info, NEVER updates TwinSkill!
    mockProblemFindUnique.mockResolvedValueOnce(SAMPLE_DB_PROBLEM);
    mockSubmissionFindFirst.mockResolvedValueOnce(null);
    mockRunCodeInSandbox.mockResolvedValueOnce({
      status: "failed",
      mode: "node-permission-sandbox",
      language: "typescript",
      passedCount: 1,
      totalCount: 2,
      results: [
        { id: "tc_sample_1", name: "Sample 1", passed: true, durationMs: 2 },
        {
          id: "tc_hidden_1",
          name: "Secret Hidden Case",
          passed: false,
          actual: "WRONG",
          expected: "SECRET_OUTPUT_TOKEN",
          durationMs: 2,
        },
      ],
      stdout: "",
      stderr: "",
      durationMs: 6,
    });
    mockProgressFindUnique.mockResolvedValueOnce(null);
    mockSubmissionCreate.mockResolvedValueOnce({
      id: "psub_fail",
      problemId: "prob_1",
      status: "failed",
      passedCount: 1,
      totalCount: 2,
      passRate: 0.5,
      createdAt: new Date(),
    });
    mockProgressUpsert.mockResolvedValueOnce({ status: "attempted", attemptsCount: 1 });

    const failSubmit = await submitPost(
      new Request("http://localhost/api/problems/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "mbpp-604-reverse-words",
          language: "typescript",
          code: "function reverseWords(s: string) { return 'b a'; }",
        }),
      })
    );
    expect(failSubmit.status).toBe(201);
    const failText = await failSubmit.text();
    const failJson = JSON.parse(failText);
    expect(failJson.twinUpdated).toBe(false);
    expect(failJson.execution.results[1].name).toBe("Hidden Test Case #1");
    expect(failText).not.toContain("SECRET_OUTPUT_TOKEN");
    expect(mockTwinSkillUpsert).not.toHaveBeenCalled();
    expect(mockRecalculateDigitalTwin).not.toHaveBeenCalled();
    expect(mockInvalidateRecs).toHaveBeenCalledWith("user_1");

    // 2. Rapid identical resubmission -> blocked as 409 duplicate
    mockProblemFindUnique.mockResolvedValueOnce(SAMPLE_DB_PROBLEM);
    mockSubmissionFindFirst.mockResolvedValueOnce({
      id: "psub_fail",
      language: "typescript",
      code: "function reverseWords(s: string) { return 'b a'; }",
      passedCount: 1,
      totalCount: 2,
      passRate: 0.5,
      status: "failed",
      createdAt: new Date(),
    });
    const dupRes = await submitPost(
      new Request("http://localhost/api/problems/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "mbpp-604-reverse-words",
          language: "typescript",
          code: "function reverseWords(s: string) { return 'b a'; }",
        }),
      })
    );
    expect(dupRes.status).toBe(409);

    // 3. Verified full pass -> updates TwinSkill + TwinActivityEvent + recalculateDigitalTwin
    mockProblemFindUnique.mockResolvedValueOnce(SAMPLE_DB_PROBLEM);
    mockSubmissionFindFirst.mockResolvedValueOnce(null);
    mockRunCodeInSandbox.mockResolvedValueOnce({
      status: "passed",
      mode: "node-permission-sandbox",
      language: "typescript",
      passedCount: 2,
      totalCount: 2,
      results: [
        { id: "tc_sample_1", name: "Sample 1", passed: true, durationMs: 2 },
        { id: "tc_hidden_1", name: "Secret Hidden Case", passed: true, durationMs: 2 },
      ],
      stdout: "",
      stderr: "",
      durationMs: 7,
    });
    mockProgressFindUnique.mockResolvedValueOnce({
      status: "attempted",
      attemptsCount: 1,
      bestPassRate: 0.5,
      bestScore: 50,
    });
    mockSubmissionCreate.mockResolvedValueOnce({
      id: "psub_pass",
      problemId: "prob_1",
      status: "passed",
      passedCount: 2,
      totalCount: 2,
      passRate: 1,
      createdAt: new Date(),
    });
    mockProgressUpsert.mockResolvedValueOnce({ status: "solved", attemptsCount: 2 });
    mockTwinFindFirst.mockResolvedValueOnce({ id: "twin_1" });
    mockSkillUpsert.mockResolvedValueOnce({ id: "skill_str" });
    mockTwinSkillFindUnique.mockResolvedValueOnce(null);
    mockTwinSkillUpsert.mockResolvedValueOnce({});

    const passSubmit = await submitPost(
      new Request("http://localhost/api/problems/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: "mbpp-604-reverse-words",
          language: "typescript",
          code: "function reverseWords(s: string) { return s.split(' ').reverse().join(' '); }",
          timeTakenSec: 95,
        }),
      })
    );
    expect(passSubmit.status).toBe(201);
    const passJson = await passSubmit.json();
    expect(passJson.twinUpdated).toBe(true);
    expect(mockTwinSkillUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          verificationStatus: "Verified",
          sourceKind: "dsa_assessment",
        }),
      })
    );
    expect(mockActivityCreate).toHaveBeenCalled();
    expect(mockRecalculateDigitalTwin).toHaveBeenCalledWith("user_1");
  });

  it("blocks Judge Demo & non-admin users from triggering POST /api/problems/sync", async () => {
    mockRequireAdminUser.mockResolvedValueOnce({
      allowed: false,
      response: NextResponse.json({ error: "Admin required" }, { status: 403 }),
    });

    const syncRes = await syncPost(
      new Request("http://localhost/api/problems/sync", { method: "POST" })
    );
    expect(syncRes.status).toBe(403);
  });
});
