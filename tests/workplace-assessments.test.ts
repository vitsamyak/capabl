import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";

const mockRunStructuredGemini = vi.fn();
vi.mock("@/lib/ai/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/ai/client")>(
    "@/lib/ai/client"
  );
  return {
    ...actual,
    runStructuredGemini: (...args: unknown[]) => mockRunStructuredGemini(...args),
  };
});

import { evaluateWorkplaceSubmission } from "@/lib/ai/evaluate-submission";
import { WORKPLACE_TASK_TYPES } from "@/lib/ai/workplace-generator";
import { WORKPLACE_SCENARIOS_SEED } from "@/lib/assessments/catalog";
import { workplaceSubmitSchema } from "@/lib/validation";

const mockAuth = vi.fn();
const mockChallengeFindUnique = vi.fn();
const mockChallengeFindMany = vi.fn();
const mockChallengeCreate = vi.fn();
const mockChallengeUpsert = vi.fn();
const mockSubmissionCreate = vi.fn();
const mockSubmissionFindMany = vi.fn();
const mockDigitalTwinFindFirst = vi.fn();
const mockSkillUpsert = vi.fn();
const mockTwinSkillFindUnique = vi.fn();
const mockTwinSkillUpsert = vi.fn();
const mockActivityEventCreate = vi.fn();
const mockUserFindUnique = vi.fn();
const mockDigitalTwinUpdate = vi.fn();
const mockDigitalTwinCreate = vi.fn();
const mockTransaction = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/security/rate-limit", () => ({
  RATE_LIMIT_POLICIES: {
    aiSynthesis: { id: "ai_synthesis", limit: 10, windowMs: 60_000 },
  },
  enforceRateLimit: vi.fn().mockResolvedValue({ allowed: true }),
  rateLimitResponse: () => NextResponse.json({ error: "Rate limited" }, { status: 429 }),
}));

vi.mock("@/lib/db", () => ({
  db: {
    assessmentChallenge: {
      findUnique: (...args: unknown[]) => mockChallengeFindUnique(...args),
      findMany: (...args: unknown[]) => mockChallengeFindMany(...args),
      create: (...args: unknown[]) => mockChallengeCreate(...args),
      upsert: (...args: unknown[]) => mockChallengeUpsert(...args),
    },
    submission: {
      findMany: (...args: unknown[]) => mockSubmissionFindMany(...args),
    },
    digitalTwin: {
      findFirst: (...args: unknown[]) => mockDigitalTwinFindFirst(...args),
    },
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      findFirst: vi.fn(),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

describe("Wave 6 Workplace Simulation Catalog, Generator & Strict AI Rubric Grading", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("covers all 7 core engineering scenario categories cleanly", () => {
    expect(WORKPLACE_TASK_TYPES).toHaveLength(7);
    expect(WORKPLACE_SCENARIOS_SEED.length).toBeGreaterThanOrEqual(7);
  });

  it("rejects undersized workplace sections via workplaceSubmitSchema", () => {
    expect(
      workplaceSubmitSchema.safeParse({
        challengeSlug: "database-sharding-incident",
        architectureChoice: "too short",
        tradeoffs: "also short",
        executionPlan: "nope",
      }).success
    ).toBe(false);
  });

  it("returns 503 unavailability instead of keyword/word-count fallback when AI is unavailable", async () => {
    mockRunStructuredGemini.mockResolvedValueOnce({
      ok: false,
      code: "AI_NOT_CONFIGURED",
      status: 503,
      aiStatus: "unavailable",
      provider: "none",
      model: null,
      message: "Our AI analysis service is temporarily unavailable.",
    });

    const res = await evaluateWorkplaceSubmission({
      title: "Hot-Partition PostgreSQL Incident",
      prompt: "Diagnose 98% CPU primary bottleneck",
      criteria: [{ name: "Partitioning", weight: 100, guidance: "Tenant key" }],
      architectureChoice:
        "Deploy PgBouncer pooling and partition events by tenant shard key.",
      tradeoffs: "Avoid cross-shard joins and isolate hot tenant skew cleanly.",
      executionPlan: "Use dual-write backfill and canary cutover rollback.",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(503);
      expect(res.provider).toBe("none");
    }
  });
});

describe("/api/assessments, /api/assessments/workplace & /api/assessments/workplace/generate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces ownerUserId scoping on GET and cross-tenant custom scenario submissions", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_b" } });
    mockChallengeUpsert.mockResolvedValue({});
    mockChallengeFindMany.mockResolvedValueOnce([]);
    mockSubmissionFindMany.mockResolvedValueOnce([]);

    const { GET } = await import("@/app/api/assessments/route");
    const getRes = await GET();
    expect(getRes.status).toBe(200);
    expect(mockChallengeFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { OR: [{ ownerUserId: null }, { ownerUserId: "user_b" }] },
      })
    );

    mockChallengeFindUnique.mockResolvedValueOnce({
      id: "chal_private_a",
      slug: "custom-bugfix-1",
      ownerUserId: "user_a",
      title: "Private Scenario",
      kind: "workplace",
      prompt: "Only user_a owns this",
      constraints: {},
      testCases: [],
    });

    const { POST } = await import("@/app/api/assessments/workplace/route");
    const postRes = await POST(
      new Request("http://localhost:3000/api/assessments/workplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeSlug: "custom-bugfix-1",
          architectureChoice: "My full architectural response over twenty chars.",
          tradeoffs: "Latency and consistency trade-offs over twenty chars.",
          executionPlan: "Canary deployment verification plan over twenty chars.",
        }),
      })
    );
    expect(postRes.status).toBe(404);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("POST /api/assessments/workplace/generate creates custom scenario owned strictly by userId", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    mockUserFindUnique.mockResolvedValueOnce({
      targetRole: "Backend Distributed Systems Engineer",
      selectedSkills: ["PostgreSQL", "Redis"],
    });
    mockDigitalTwinFindFirst.mockResolvedValueOnce({
      skills: [{ skill: { name: "Distributed Caching" } }],
    });
    mockRunStructuredGemini.mockResolvedValueOnce({
      ok: true,
      aiStatus: "completed",
      provider: "gemini",
      model: "gemini-3.5-flash",
      data: {
        title: "Eliminate Thundering Herd on Session Cache Expiry",
        difficulty: "Hard",
        domain: "Backend",
        skillName: "Distributed Caching",
        stakeholder: "Principal Engineer",
        prompt: "Cache keys expire at the top of the hour causing DB CPU spikes to 99%.",
        contextBullets: [
          "18k concurrent readers miss cache simultaneously.",
          "Primary Postgres replica saturates connections within 3 seconds.",
        ],
        rubricCriteria: [
          { name: "Coalescing", weight: 40, guidance: "Prevent duplicate recompute" },
          { name: "TTL Jitter & Fallback", weight: 35, guidance: "Stagger expiries" },
          { name: "Observability", weight: 25, guidance: "Track cache hit ratio" },
        ],
        estimatedMinutes: 20,
      },
    });
    mockChallengeCreate.mockImplementation(async ({ data }) => ({
      id: "chal_custom_1",
      ...data,
    }));

    const { POST } = await import("@/app/api/assessments/workplace/generate/route");
    const res = await POST(
      new Request("http://localhost:3000/api/assessments/workplace/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskType: "performance", difficulty: "Hard" }),
      })
    );
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.scenario.ownerUserId).toBe("user_1");
    expect(json.provider).toBe("gemini");
  });

  it("persists rubricBreakdown and returns 503 without saving when Gemini is unavailable", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    mockChallengeUpsert.mockResolvedValue({});
    mockChallengeFindUnique.mockResolvedValue({
      id: "chal_wp_1",
      slug: "database-sharding-incident",
      ownerUserId: null,
      title: "Hot-Partition PostgreSQL Incident",
      kind: "workplace",
      prompt: "Resolve hot partition",
      constraints: {
        domain: "Backend",
        skillSlug: "postgresql",
        skillName: "PostgreSQL",
        rubricCriteria: [
          { name: "Partitioning", weight: 50, guidance: "Tenant sharding" },
          { name: "Rollout", weight: 50, guidance: "Dual-write rollback" },
        ],
      },
      testCases: [],
    });

    mockRunStructuredGemini.mockResolvedValueOnce({
      ok: false,
      code: "AI_UNAVAILABLE",
      status: 503,
      aiStatus: "unavailable",
      provider: "none",
      model: "gemini-3.5-flash",
      message: "Service unavailable",
    });

    const { POST } = await import("@/app/api/assessments/workplace/route");
    const unavailableRes = await POST(
      new Request("http://localhost:3000/api/assessments/workplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeSlug: "database-sharding-incident",
          architectureChoice: "Introduce PgBouncer transaction pooling and partition events.",
          tradeoffs: "Mitigate hot-tenant skew and isolate dedicated cluster.",
          executionPlan: "Dual-write backfill, shadow reads, and rollback toggle.",
        }),
      })
    );
    expect(unavailableRes.status).toBe(503);
    expect(mockSubmissionCreate).not.toHaveBeenCalled();

    mockRunStructuredGemini.mockResolvedValueOnce({
      ok: true,
      aiStatus: "completed",
      provider: "gemini",
      model: "gemini-3.5-flash",
      data: {
        overallScore: 86,
        criteriaScores: [
          { name: "Partitioning", score: 88, summary: "Clear tenant key isolation" },
          { name: "Rollout", score: 84, summary: "Safe dual-write migration plan" },
        ],
        feedback: "Strong production migration design.",
        strengths: ["Tenant key partitioning"],
        improvements: ["Add lag alert thresholds"],
      },
    });

    mockSubmissionCreate.mockResolvedValueOnce({
      id: "sub_wp_1",
      challengeId: "chal_wp_1",
      language: "markdown",
      passedCount: 2,
      totalCount: 2,
      codeQualityScore: 86,
      aiFeedback: "Strong production migration design.",
      rubricBreakdown: {
        criteriaScores: [
          { name: "Partitioning", score: 88, summary: "Clear tenant key isolation" },
          { name: "Rollout", score: 84, summary: "Safe dual-write migration plan" },
        ],
      },
      provider: "gemini",
      aiProvider: "gemini",
      aiModel: "gemini-3.5-flash",
      status: "passed",
      challenge: {
        slug: "database-sharding-incident",
        title: "Hot-Partition PostgreSQL Incident",
        kind: "workplace",
        difficulty: "Hard",
      },
    });
    mockDigitalTwinFindFirst.mockResolvedValueOnce({ id: "twin_1" });
    mockSkillUpsert.mockResolvedValueOnce({ id: "skill_pg" });
    mockTwinSkillFindUnique.mockResolvedValueOnce(null);
    mockTwinSkillUpsert.mockResolvedValueOnce({ id: "ts_pg" });
    mockActivityEventCreate.mockResolvedValueOnce({ id: "evt_wp_1" });

    mockUserFindUnique.mockResolvedValue({
      id: "user_1",
      name: "Alex",
      targetRole: "Senior Full-Stack Engineer",
      headline: null,
      publicHandle: "alex-1",
      isPublic: false,
      onboardingCompleted: true,
      onboardingStep: 8,
      githubUsername: null,
      resumeFileName: null,
      digitalTwins: [
        {
          id: "twin_1",
          version: "v1.0",
          targetRole: "Senior Full-Stack Engineer",
          overallScore: 60,
          readinessScore: 62,
          status: "active",
          lastSyncedAt: new Date(),
          skills: [],
        },
      ],
      evidenceArtifacts: [],
      submissions: [],
      interviewSessions: [],
      activityEvents: [],
      roadmaps: [],
      _count: { evidenceArtifacts: 0, submissions: 1, interviewSessions: 0 },
    });

    mockTransaction.mockImplementation(async (fn) =>
      fn({
        submission: { create: mockSubmissionCreate },
        digitalTwin: {
          findFirst: mockDigitalTwinFindFirst,
          create: mockDigitalTwinCreate,
          update: mockDigitalTwinUpdate,
        },
        skill: { upsert: mockSkillUpsert },
        twinSkill: {
          findUnique: mockTwinSkillFindUnique,
          upsert: mockTwinSkillUpsert,
        },
        twinActivityEvent: { create: mockActivityEventCreate },
      })
    );

    const okRes = await POST(
      new Request("http://localhost:3000/api/assessments/workplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeSlug: "database-sharding-incident",
          architectureChoice: "Introduce PgBouncer transaction pooling and partition events.",
          tradeoffs: "Mitigate hot-tenant skew and isolate dedicated cluster.",
          executionPlan: "Dual-write backfill, shadow reads, and rollback toggle.",
        }),
      })
    );
    expect(okRes.status).toBe(201);
    expect(mockSubmissionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          provider: "gemini",
          aiModel: "gemini-3.5-flash",
          rubricBreakdown: expect.objectContaining({
            criteriaScores: expect.any(Array),
          }),
        }),
      })
    );
  });
});
