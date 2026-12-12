import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildCareerAnalytics,
  buildTrajectorySeries,
} from "@/lib/analytics/engine";

const mockAuth = vi.fn();
const mockUserFindUnique = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
    },
  },
}));

describe("Career Analytics engine & /api/analytics route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValue(null);
    const { GET } = await import("@/app/api/analytics/route");
    expect((await GET()).status).toBe(401);
  });

  it("never fabricates modality scores or history when database runs equal zero", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "user_zero",
      name: "New Candidate",
      targetRole: "Backend Engineer",
      digitalTwins: [],
      submissions: [],
      interviewSessions: [],
      evidenceArtifacts: [],
      activityEvents: [],
    });

    const snapshot = await buildCareerAnalytics("user_zero");
    expect(snapshot).not.toBeNull();
    expect(snapshot?.summary.overallScore).toBe(0);
    expect(snapshot?.summary.readinessScore).toBe(0);
    expect(snapshot?.summary.totalCompletedAssessments).toBe(0);
    expect(snapshot?.assessmentModes.every((m) => m.runs === 0 && m.averageScore === 0 && !m.hasData)).toBe(true);
    expect(snapshot?.historicalLog).toHaveLength(0);
    expect(snapshot?.weeklyGrowth).toEqual([]);
    expect(snapshot?.methodologyNotes.length).toBeGreaterThanOrEqual(3);
  });

  it("computes real cross-modal breakdowns, P75 gaps, strengths, and Weekly/Monthly curves", async () => {
    mockUserFindUnique.mockResolvedValue({
      id: "user_active",
      name: "Jordan Taylor",
      targetRole: "Staff Platform Engineer",
      digitalTwins: [
        {
          overallScore: 76,
          readinessScore: 84,
          skills: [
            {
              id: "ts1",
              score: 88,
              targetBenchmark: 80,
              verificationStatus: "Verified",
              confidence: 0.92,
              skill: {
                id: "s1",
                name: "Distributed Systems",
                slug: "distributed-systems",
                domain: "Backend",
              },
              evidenceLinks: [],
            },
            {
              id: "ts2",
              score: 52,
              targetBenchmark: 80,
              verificationStatus: "Inferred",
              confidence: 0.6,
              skill: {
                id: "s2",
                name: "Kubernetes",
                slug: "kubernetes",
                domain: "Cloud & DevOps",
              },
              evidenceLinks: [],
            },
          ],
        },
      ],
      submissions: [
        {
          id: "sub1",
          language: "typescript",
          passedCount: 4,
          totalCount: 4,
          codeQualityScore: 86,
          status: "passed",
          createdAt: new Date("2026-12-02T10:00:00Z"),
          challenge: { title: "Rate Limiter", kind: "coding" },
        },
        {
          id: "sub2",
          language: "markdown",
          passedCount: 3,
          totalCount: 3,
          codeQualityScore: 78,
          status: "passed",
          createdAt: new Date("2026-12-03T10:00:00Z"),
          challenge: { title: "Hot Shard Incident", kind: "workplace" },
        },
      ],
      interviewSessions: [
        {
          id: "int1",
          category: "System Design",
          difficulty: "Staff",
          overallScore: 74,
          status: "completed",
          createdAt: new Date("2026-12-04T10:00:00Z"),
        },
      ],
      evidenceArtifacts: [
        {
          id: "ev1",
          type: "github_repo",
          title: "distributed-queue",
          verified: true,
          createdAt: new Date("2026-12-01T10:00:00Z"),
        },
      ],
      activityEvents: [
        {
          id: "e1",
          kind: "coding_assessment",
          title: "Coding Arena",
          description: "Passed",
          scoreDelta: 4,
          createdAt: new Date("2026-11-20T10:00:00Z"),
        },
        {
          id: "e2",
          kind: "ai_interview",
          title: "AI Interview",
          description: "Graded",
          scoreDelta: 4,
          createdAt: new Date("2026-12-04T10:00:00Z"),
        },
      ],
    });

    const snapshot = await buildCareerAnalytics("user_active");
    expect(snapshot).not.toBeNull();
    expect(snapshot?.assessmentModes.find((m) => m.id === "coding")?.averageScore).toBe(86);
    expect(snapshot?.assessmentModes.find((m) => m.id === "workplace")?.averageScore).toBe(78);
    expect(snapshot?.assessmentModes.find((m) => m.id === "interview")?.averageScore).toBe(74);
    expect(snapshot?.coreStrengths[0]?.name).toBe("Distributed Systems");
    expect(snapshot?.growthAreas[0]?.name).toBe("Kubernetes");
    expect(snapshot?.growthAreas[0]?.gap).toBe(28);
    expect(snapshot?.historicalLog.length).toBe(4);
    expect(snapshot?.weeklyGrowth.at(-1)?.score).toBe(76);
    expect(snapshot?.monthlyGrowth.at(-1)?.score).toBe(76);

    const seriesWithDrop = buildTrajectorySeries(
      [
        { kind: "twin", createdAt: "2026-11-10T00:00:00Z", scoreDelta: 10 },
        { kind: "twin", createdAt: "2026-12-01T00:00:00Z", scoreDelta: -4 },
      ],
      76,
      "monthly"
    );
    expect(seriesWithDrop).toHaveLength(2);
    expect(seriesWithDrop[1]?.delta).toBe(-4);
    expect(seriesWithDrop[1]?.score).toBe(76);
  });
});
