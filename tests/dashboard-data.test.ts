import { describe, expect, it, vi } from "vitest";
import { buildGrowthSeries, buildTwinDashboardData } from "@/lib/twin/engine";

const mockFindUnique = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
  },
}));

describe("Dashboard data aggregation & growth telemetry", () => {
  it("builds honest empty baseline snapshot without fabricated scores or leaked PII", async () => {
    mockFindUnique.mockResolvedValueOnce({
      id: "user_1",
      name: "Alex Rivera",
      targetRole: "Senior Full-Stack Engineer",
      headline: null,
      publicHandle: "alex-123",
      isPublic: false,
      onboardingCompleted: false,
      onboardingStep: 1,
      githubUsername: null,
      resumeFileName: null,
      digitalTwins: [],
      evidenceArtifacts: [],
      submissions: [],
      interviewSessions: [],
      activityEvents: [],
      roadmaps: [],
    });

    const snapshot = await buildTwinDashboardData("user_1");
    expect(snapshot).not.toBeNull();
    expect(snapshot?.twin.overallScore).toBe(0);
    expect(snapshot?.twin.readinessScore).toBe(0);
    expect(snapshot?.recentEvaluations).toHaveLength(0);
    expect(snapshot?.recommendedActions[0]?.href).toBe("/onboarding");
    expect(JSON.stringify(snapshot)).not.toContain("passwordHash");
    expect(JSON.stringify(snapshot)).not.toContain("extractedText");
  });

  it("maps activity events into bounded chronological growth series", () => {
    const emptySeries = buildGrowthSeries([], 0);
    expect(emptySeries).toEqual([{ label: "Current", score: 0, delta: 0 }]);

    const series = buildGrowthSeries(
      [
        {
          id: "2",
          kind: "twin_recalculated",
          title: "Recalculated",
          description: null,
          scoreDelta: 4,
          createdAt: "2026-12-05T10:00:00Z",
        },
        {
          id: "1",
          kind: "twin_synthesized",
          title: "Baseline",
          description: null,
          scoreDelta: 60,
          createdAt: "2026-12-04T10:00:00Z",
        },
      ],
      64
    );

    expect(series).toHaveLength(2);
    expect(series[series.length - 1]?.score).toBe(64);
  });
});
