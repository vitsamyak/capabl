import { beforeEach, describe, expect, it, vi } from "vitest";
import { evaluateWorkplaceSubmission } from "@/lib/ai/evaluate-submission";
import { workplaceSubmitSchema } from "@/lib/validation";

const mockAuth = vi.fn();
const mockChallengeFindUnique = vi.fn();
const mockChallengeUpsert = vi.fn();
const mockSubmissionCreate = vi.fn();
const mockDigitalTwinFindFirst = vi.fn();
const mockSkillUpsert = vi.fn();
const mockTwinSkillFindUnique = vi.fn();
const mockTwinSkillUpsert = vi.fn();
const mockTwinSkillUpdate = vi.fn();
const mockActivityEventCreate = vi.fn();
const mockUserFindUnique = vi.fn();
const mockDigitalTwinUpdate = vi.fn();
const mockDigitalTwinCreate = vi.fn();
const mockTransaction = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    assessmentChallenge: {
      findUnique: (...args: unknown[]) => mockChallengeFindUnique(...args),
      upsert: (...args: unknown[]) => mockChallengeUpsert(...args),
    },
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      findFirst: vi.fn(),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

describe("Workplace simulation schema & rubric evaluation", () => {
  it("rejects empty or undersized workplace sections via workplaceSubmitSchema", () => {
    expect(
      workplaceSubmitSchema.safeParse({
        challengeSlug: "database-sharding-incident",
        architectureChoice: "too short",
        tradeoffs: "also short",
        executionPlan: "nope",
      }).success
    ).toBe(false);
  });

  it("grades structured workplace engineering response deterministically when GEMINI_API_KEY is unset", async () => {
    delete process.env.GEMINI_API_KEY;
    const res = await evaluateWorkplaceSubmission({
      title: "Hot-Partition PostgreSQL Incident",
      prompt: "Diagnose 98% CPU primary bottleneck",
      criteria: [
        { name: "Partitioning", weight: 50, guidance: "Tenant key" },
        { name: "Rollout", weight: 50, guidance: "Zero-downtime" },
      ],
      keywordChecks: [
        {
          id: "w1",
          criterion: "Partitioning",
          keywords: ["pgbouncer", "partition", "shard", "tenant"],
        },
        {
          id: "w2",
          criterion: "Rollout",
          keywords: ["dual-write", "backfill", "shadow", "rollback"],
        },
      ],
      architectureChoice:
        "Deploy PgBouncer pooling and partition events by tenant shard key with composite index.",
      tradeoffs:
        "Cross-shard joins increase query latency; isolate hot tenant skew cleanly.",
      executionPlan:
        "Use dual-write backfill, shadow reads for consistency check, and instant rollback toggle.",
    });

    expect(res.provider).toBe("deterministic-fallback");
    expect(res.overallScore).toBeGreaterThanOrEqual(45);
    expect(res.criteriaScores).toHaveLength(2);
  });
});

describe("/api/assessments and /api/assessments/workplace routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.GEMINI_API_KEY;
  });

  it("enforces 401 unauthenticated access", async () => {
    mockAuth.mockResolvedValue(null);
    const { GET } = await import("@/app/api/assessments/route");
    const { POST } = await import("@/app/api/assessments/workplace/route");

    expect((await GET()).status).toBe(401);
    expect(
      (
        await POST(
          new Request("http://localhost:3000/api/assessments/workplace", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          })
        )
      ).status
    ).toBe(401);
  });

  it("persists graded workplace submission and logs TwinActivityEvent for authenticated user", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    mockChallengeUpsert.mockResolvedValue({});
    mockChallengeFindUnique.mockResolvedValueOnce({
      id: "chal_wp_1",
      slug: "database-sharding-incident",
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
      testCases: [
        { id: "w1", criterion: "Partitioning", keywords: ["pgbouncer", "partition", "shard", "tenant"] },
        { id: "w2", criterion: "Rollout", keywords: ["dual-write", "backfill", "rollback"] },
      ],
    });

    mockSubmissionCreate.mockResolvedValueOnce({
      id: "sub_wp_1",
      challengeId: "chal_wp_1",
      language: "markdown",
      passedCount: 2,
      totalCount: 2,
      codeQualityScore: 76,
      aiFeedback: "Graded",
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
          update: mockTwinSkillUpdate,
        },
        twinActivityEvent: { create: mockActivityEventCreate },
      })
    );

    const { POST } = await import("@/app/api/assessments/workplace/route");
    const res = await POST(
      new Request("http://localhost:3000/api/assessments/workplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeSlug: "database-sharding-incident",
          architectureChoice:
            "Introduce PgBouncer transaction pooling and partition events table by tenant shard key with dedicated enterprise cluster.",
          tradeoffs:
            "Mitigate hot-tenant skew and connection exhaustion while avoiding cross-shard analytical joins.",
          executionPlan:
            "Run dual-write backfill, shadow query comparison, canary cutover, and instant feature-flag rollback.",
        }),
      })
    );

    expect(res.status).toBe(201);
    expect(mockSubmissionCreate).toHaveBeenCalledTimes(1);
    expect(mockActivityEventCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ kind: "workplace_simulation" }),
      })
    );
  });
});
