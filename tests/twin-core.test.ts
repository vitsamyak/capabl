import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CANONICAL_DOMAINS,
  computeDomainMetrics,
  computeOverallAndReadiness,
  deriveRecommendedActions,
} from "@/lib/twin/engine";

const mockAuth = vi.fn();
const mockUserFindUnique = vi.fn();
const mockTwinSkillUpdate = vi.fn();
const mockDigitalTwinUpdate = vi.fn();
const mockDigitalTwinCreate = vi.fn();
const mockActivityEventCreate = vi.fn();
const mockTransaction = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      findFirst: vi.fn(),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

describe("Digital Twin deterministic core calculations", () => {
  it("computes domain averages across all 6 canonical domains honestly", () => {
    const domains = computeDomainMetrics([
      {
        id: "1",
        name: "TypeScript",
        slug: "typescript",
        domain: "Frontend",
        score: 80,
        targetBenchmark: 80,
        verificationStatus: "Verified",
        confidence: 0.9,
        artifacts: [],
      },
      {
        id: "2",
        name: "React",
        slug: "react",
        domain: "Frontend",
        score: 70,
        targetBenchmark: 80,
        verificationStatus: "Inferred",
        confidence: 0.7,
        artifacts: [],
      },
    ]);

    expect(domains).toHaveLength(CANONICAL_DOMAINS.length);
    const frontend = domains.find((d) => d.domain === "Frontend");
    const backend = domains.find((d) => d.domain === "Backend");
    expect(frontend?.score).toBe(75);
    expect(frontend?.verifiedCount).toBe(1);
    expect(backend?.score).toBe(0);
  });

  it("returns 0 scores when user has no skills and bounds readiness 0..100", () => {
    const emptyResult = computeOverallAndReadiness({
      skills: [],
      artifactsCount: 3,
      submissionsCount: 0,
      interviewsCount: 0,
    });
    expect(emptyResult).toMatchObject({ overallScore: 0, readinessScore: 0 });
    expect(emptyResult.breakdown.steps).toHaveLength(1);

    const populated = computeOverallAndReadiness({
      skills: [{ score: 75, verificationStatus: "Verified" }],
      artifactsCount: 4,
      submissionsCount: 1,
      interviewsCount: 1,
    });
    expect(populated.overallScore).toBeGreaterThanOrEqual(75);
    expect(populated.readinessScore).toBeLessThanOrEqual(100);
    expect(populated.breakdown.steps).toHaveLength(3);
  });

  it("derives real recommended actions when onboarding or evidence is missing", () => {
    const actions = deriveRecommendedActions({
      onboardingCompleted: false,
      artifactsCount: 0,
      skills: [],
      submissionsCount: 0,
      interviewsCount: 0,
    });
    expect(actions[0]?.href).toBe("/onboarding");
    expect(actions.some((a) => a.href === "/arena")).toBe(true);
  });
});

describe("/api/twin and /api/twin/recalculate endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValue(null);
    const { GET } = await import("@/app/api/twin/route");
    const { POST } = await import("@/app/api/twin/recalculate/route");

    expect((await GET()).status).toBe(401);
    expect((await POST()).status).toBe(401);
  });

  it("recalculates active DigitalTwin and records activity event for authenticated user", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });

    const fullUserPayload = {
      id: "user_1",
      name: "Samyak",
      targetRole: "Senior Full-Stack Engineer",
      headline: "Systems Builder",
      publicHandle: "samyak-dev",
      isPublic: false,
      onboardingCompleted: true,
      onboardingStep: 8,
      githubUsername: "samyak-dev",
      resumeFileName: "resume.pdf",
      digitalTwins: [
        {
          id: "twin_1",
          version: "v1.0",
          targetRole: "Senior Full-Stack Engineer",
          overallScore: 60,
          readinessScore: 62,
          status: "active",
          lastSyncedAt: new Date("2026-12-05T00:00:00Z"),
          skills: [
            {
              id: "ts_1",
              score: 76,
              targetBenchmark: 80,
              verificationStatus: "Inferred",
              confidence: 0.8,
              skill: {
                id: "sk_1",
                name: "TypeScript",
                slug: "typescript",
                domain: "Frontend",
              },
              evidenceLinks: [
                {
                  artifact: {
                    id: "art_1",
                    type: "github_repo",
                    title: "capabl",
                    subtitle: "TS",
                    sourceUrl: "https://github.com/s/capabl",
                    verified: true,
                  },
                },
              ],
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
        evidenceArtifacts: 2,
        submissions: 1,
        interviewSessions: 0,
      },
    };

    mockUserFindUnique.mockResolvedValue(fullUserPayload);
    mockTransaction.mockImplementation(async (fn) =>
      fn({
        twinSkill: { update: mockTwinSkillUpdate },
        digitalTwin: {
          update: mockDigitalTwinUpdate,
          create: mockDigitalTwinCreate,
        },
        twinActivityEvent: { create: mockActivityEventCreate },
      })
    );

    const { POST } = await import("@/app/api/twin/recalculate/route");
    const res = await POST();
    expect(res.status).toBe(200);
    expect(mockTwinSkillUpdate).toHaveBeenCalledWith({
      where: { id: "ts_1" },
      data: { verificationStatus: "Verified" },
    });
    expect(mockDigitalTwinUpdate).toHaveBeenCalledTimes(1);
    expect(mockActivityEventCreate).toHaveBeenCalledTimes(1);
  });
});
