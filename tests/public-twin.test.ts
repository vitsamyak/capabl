import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPublicTwinByHandle } from "@/lib/twin/engine";

const mockFindFirst = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
    },
  },
}));

describe("Public Twin /twin/[handle] privacy & access control", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null when handle is private or non-existent and queries strictly isPublic: true", async () => {
    mockFindFirst.mockResolvedValueOnce(null);
    const result = await getPublicTwinByHandle("private-member");
    expect(result).toBeNull();
    expect(mockFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { publicHandle: "private-member", isPublic: true },
      })
    );
  });

  it("omits private PII and raw resume artifacts when returning a public Twin snapshot", async () => {
    mockFindFirst.mockResolvedValueOnce({
      name: "Samyak",
      targetRole: "Senior Full-Stack Engineer",
      headline: "AI & Distributed Systems",
      publicHandle: "samyak-dev",
      digitalTwins: [
        {
          version: "v1.0",
          overallScore: 78,
          readinessScore: 80,
          lastSyncedAt: new Date("2026-12-05T10:00:00Z"),
          skills: [
            {
              id: "ts_1",
              score: 82,
              targetBenchmark: 80,
              verificationStatus: "Verified",
              confidence: 0.9,
              skill: { name: "TypeScript", slug: "typescript", domain: "Frontend" },
              evidenceLinks: [
                {
                  artifact: {
                    id: "art_res",
                    type: "resume",
                    title: "Secret_CV.pdf",
                    subtitle: "Confidential",
                    sourceUrl: null,
                    verified: false,
                  },
                },
                {
                  artifact: {
                    id: "art_proj",
                    type: "project",
                    title: "Distributed Cache",
                    subtitle: "Go + TS",
                    sourceUrl: "https://github.com/s/cache",
                    verified: true,
                  },
                },
              ],
            },
          ],
        },
      ],
      evidenceArtifacts: [
        {
          id: "art_proj",
          type: "project",
          title: "Distributed Cache",
          subtitle: "Go + TS",
          sourceUrl: "https://github.com/s/cache",
          verified: true,
        },
      ],
    });

    const pub = await getPublicTwinByHandle("SAMYAK-DEV");
    expect(pub).not.toBeNull();
    const serialized = JSON.stringify(pub);
    expect(serialized).not.toContain("Secret_CV.pdf");
    expect(serialized).not.toContain("email");
    expect(serialized).not.toContain("passwordHash");
    expect(pub?.skills[0]?.artifactTitles).toEqual(["Distributed Cache"]);
  });
});
