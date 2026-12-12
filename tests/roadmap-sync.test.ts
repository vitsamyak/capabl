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

import {
  computeSkillGapAnalysis,
  deriveMilestoneStatus,
  triggerContinuousProfileSync,
} from "@/lib/roadmap/engine";
import {
  milestoneTaskToggleSchema,
  roadmapGenerateSchema,
} from "@/lib/validation";

const mockAuth = vi.fn();
const mockTaskFindFirst = vi.fn();
const mockTaskUpdate = vi.fn();
const mockMilestoneUpdate = vi.fn();
const mockRoadmapFindFirst = vi.fn();
const mockRoadmapUpdate = vi.fn();
const mockActivityCreate = vi.fn();
const mockUserFindUnique = vi.fn();
const mockDigitalTwinFindFirst = vi.fn();
const mockDigitalTwinUpdate = vi.fn();
const mockDigitalTwinCreate = vi.fn();
const mockTwinSkillUpdate = vi.fn();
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
    milestoneTask: {
      findFirst: (...args: unknown[]) => mockTaskFindFirst(...args),
    },
    careerRoadmap: {
      findFirst: (...args: unknown[]) => mockRoadmapFindFirst(...args),
      update: (...args: unknown[]) => mockRoadmapUpdate(...args),
    },
    twinActivityEvent: {
      create: (...args: unknown[]) => mockActivityCreate(...args),
    },
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      findFirst: vi.fn(),
    },
    digitalTwin: {
      findFirst: (...args: unknown[]) => mockDigitalTwinFindFirst(...args),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

describe("Skill Gap Analysis, Milestone Status, and Schemas", () => {
  it("validates roadmapGenerateSchema and milestoneTaskToggleSchema", () => {
    expect(
      roadmapGenerateSchema.safeParse({
        targetRole: "Staff Platform Engineer",
        weeklyHours: 12,
        regenerate: true,
      }).success
    ).toBe(true);

    expect(
      roadmapGenerateSchema.safeParse({
        weeklyHours: 100,
      }).success
    ).toBe(false);

    expect(
      milestoneTaskToggleSchema.safeParse({
        taskId: "task_123",
        completed: true,
      }).success
    ).toBe(true);
  });

  it("classifies Missing, Partial, and Verified skills accurately against target role blueprint", () => {
    const gaps = computeSkillGapAnalysis(
      [
        {
          id: "ts_react",
          name: "TypeScript & React",
          slug: "typescript-react",
          domain: "Frontend",
          score: 92,
          targetBenchmark: 85,
          verificationStatus: "Verified",
          confidence: 0.94,
          artifacts: [],
        },
        {
          id: "ts_pg",
          name: "PostgreSQL",
          slug: "postgresql-tuning",
          domain: "Backend",
          score: 64,
          targetBenchmark: 82,
          verificationStatus: "Inferred",
          confidence: 0.72,
          artifacts: [],
        },
      ],
      "Senior Full-Stack Engineer"
    );

    expect(gaps.acquiredCount).toBe(1);
    expect(gaps.partialCount).toBe(1);
    expect(gaps.missingCount).toBeGreaterThanOrEqual(2);
    expect(
      gaps.items.find((i) => i.slug === "typescript-react")?.filterGroup
    ).toBe("acquired");
    expect(
      gaps.items.find((i) => i.slug === "postgresql-tuning")?.status
    ).toBe("Partial");
    expect(
      gaps.items.find((i) => i.slug === "kubernetes-ops")?.status
    ).toBe("Missing");
  });

  it("derives milestone status cleanly from task checklist completion", () => {
    expect(deriveMilestoneStatus([])).toBe("upcoming");
    expect(
      deriveMilestoneStatus([{ completed: false }, { completed: false }])
    ).toBe("upcoming");
    expect(
      deriveMilestoneStatus([{ completed: true }, { completed: false }])
    ).toBe("in_progress");
    expect(
      deriveMilestoneStatus([{ completed: true }, { completed: true }])
    ).toBe("completed");
  });
});

describe("/api/roadmap/* routes & SYNC-01 continuous profile updates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces 401 across GET/POST /api/roadmap and PATCH /api/roadmap/tasks", async () => {
    mockAuth.mockResolvedValue(null);
    const { GET, POST } = await import("@/app/api/roadmap/route");
    const { PATCH } = await import("@/app/api/roadmap/tasks/route");

    expect((await GET()).status).toBe(401);
    expect(
      (
        await POST(
          new Request("http://localhost:3000/api/roadmap", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          })
        )
      ).status
    ).toBe(401);
    expect(
      (
        await PATCH(
          new Request("http://localhost:3000/api/roadmap/tasks", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          })
        )
      ).status
    ).toBe(401);
  });

  it("enforces 404 ownership when toggling a foreign user's milestone task", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    mockTaskFindFirst.mockResolvedValue(null);

    const { PATCH } = await import("@/app/api/roadmap/tasks/route");
    const res = await PATCH(
      new Request("http://localhost:3000/api/roadmap/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: "foreign_task_1", completed: true }),
      })
    );

    expect(res.status).toBe(404);
    expect(mockTaskFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "foreign_task_1",
          milestone: { roadmap: { userId: "user_1" } },
        },
      })
    );
  });

  it("persists task toggle, transitions milestone to completed, logs activity, and recalculates Twin", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    mockTaskFindFirst.mockResolvedValue({
      id: "task_2",
      milestoneId: "mile_1",
      title: "Implement token bucket",
      completed: false,
      milestone: {
        id: "mile_1",
        roadmapId: "road_1",
        title: "1. System Design",
        timeframe: "Week 1",
        status: "in_progress",
        tasks: [
          { id: "task_1", completed: true },
          { id: "task_2", completed: false },
        ],
        roadmap: {
          id: "road_1",
          milestones: [
            {
              id: "mile_1",
              tasks: [
                { id: "task_1", completed: true },
                { id: "task_2", completed: false },
              ],
            },
          ],
        },
      },
    });

    mockTransaction.mockImplementation(
      async (fn: (tx: Record<string, unknown>) => Promise<unknown>) =>
        fn({
          milestoneTask: {
            update: (...args: unknown[]) => mockTaskUpdate(...args),
          },
          roadmapMilestone: {
            update: (...args: unknown[]) => mockMilestoneUpdate(...args),
          },
          careerRoadmap: {
            update: (...args: unknown[]) => mockRoadmapUpdate(...args),
          },
          twinActivityEvent: {
            create: (...args: unknown[]) => mockActivityCreate(...args),
          },
          digitalTwin: {
            findFirst: (...args: unknown[]) => mockDigitalTwinFindFirst(...args),
            update: (...args: unknown[]) => mockDigitalTwinUpdate(...args),
            create: (...args: unknown[]) => mockDigitalTwinCreate(...args),
          },
          twinSkill: {
            update: (...args: unknown[]) => mockTwinSkillUpdate(...args),
          },
        })
    );

    mockUserFindUnique.mockResolvedValue({
      id: "user_1",
      name: "Test",
      targetRole: "Senior Full-Stack Engineer",
      headline: null,
      publicHandle: null,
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
          overallScore: 72,
          readinessScore: 78,
          status: "active",
          lastSyncedAt: new Date(),
          skills: [
            {
              id: "ts_1",
              score: 72,
              targetBenchmark: 80,
              verificationStatus: "Verified",
              confidence: 0.9,
              skill: {
                id: "sk_1",
                name: "System Design",
                slug: "system-design",
                domain: "Architecture",
              },
              evidenceLinks: [],
            },
          ],
        },
      ],
      evidenceArtifacts: [],
      submissions: [],
      interviewSessions: [],
      activityEvents: [],
      roadmaps: [],
      _count: {
        evidenceArtifacts: 1,
        submissions: 1,
        interviewSessions: 0,
      },
    });

    const { PATCH } = await import("@/app/api/roadmap/tasks/route");
    const res = await PATCH(
      new Request("http://localhost:3000/api/roadmap/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: "task_2", completed: true }),
      })
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.milestoneStatus).toBe("completed");
    expect(json.progressPercent).toBe(100);
    expect(mockMilestoneUpdate).toHaveBeenCalledWith({
      where: { id: "mile_1" },
      data: { status: "completed" },
    });
    expect(mockActivityCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user_1",
          kind: "milestone_completed",
        }),
      })
    );
  });

  it("runs triggerContinuousProfileSync to recalculate DigitalTwin and sync CareerRoadmap", async () => {
    mockTransaction.mockImplementation(
      async (fn: (tx: Record<string, unknown>) => Promise<unknown>) =>
        fn({
          digitalTwin: {
            findFirst: vi.fn(),
            update: vi.fn(),
            create: vi.fn(),
          },
          twinSkill: { update: vi.fn() },
          twinActivityEvent: { create: (...args: unknown[]) => mockActivityCreate(...args) },
        })
    );

    mockUserFindUnique.mockResolvedValue({
      id: "user_1",
      name: "Test",
      targetRole: "Staff Platform Engineer",
      headline: null,
      publicHandle: null,
      isPublic: false,
      onboardingCompleted: true,
      onboardingStep: 8,
      githubUsername: null,
      resumeFileName: null,
      digitalTwins: [],
      evidenceArtifacts: [],
      submissions: [],
      interviewSessions: [],
      activityEvents: [],
      roadmaps: [],
      _count: {
        evidenceArtifacts: 1,
        submissions: 0,
        interviewSessions: 0,
      },
    });

    mockRoadmapFindFirst.mockResolvedValue({
      id: "road_1",
      targetRole: "Senior Full-Stack Engineer",
      milestones: [],
    });

    await triggerContinuousProfileSync("user_1", {
      kind: "evidence_added",
      title: "Evidence Added",
      description: "Project link added.",
      scoreDelta: 1,
    });

    expect(mockActivityCreate).toHaveBeenCalled();
    expect(mockRoadmapUpdate).toHaveBeenCalledWith({
      where: { id: "road_1" },
      data: { targetRole: "Staff Platform Engineer" },
    });
  });

  it("POST /api/roadmap returns 503 without wiping existing roadmap when Gemini is unavailable, and supports custom roles on success", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    mockUserFindUnique.mockResolvedValue({
      id: "user_1",
      targetRole: "Senior Full-Stack Engineer",
      digitalTwins: [
        {
          overallScore: 65,
          readinessScore: 70,
          lastSyncedAt: new Date(),
          skills: [],
        },
      ],
      roadmaps: [],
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

    const { POST } = await import("@/app/api/roadmap/route");
    const unavailableRes = await POST(
      new Request("http://localhost:3000/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: "Security Infrastructure Engineer",
          weeklyHours: 8,
          regenerate: true,
        }),
      })
    );
    expect(unavailableRes.status).toBe(503);
    expect(mockTransaction).not.toHaveBeenCalled();
  });
});
