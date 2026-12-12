import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockFindMany = vi.fn();
const mockUpsert = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    externalProblemCatalog: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
      upsert: (...args: unknown[]) => mockUpsert(...args),
    },
  },
}));

import {
  fetchCodeforcesProblemset,
  getCachedOrSyncCodeforcesProblems,
  mapCodeforcesRatingToDifficulty,
  resetCodeforcesRateLimiterForTest,
} from "@/lib/assessments/codeforces";
import { CODING_CHALLENGES_SEED } from "@/lib/assessments/catalog";

describe("Codeforces API catalog & Easy/Medium/Hard Arena coverage (Wave 5)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetCodeforcesRateLimiterForTest();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("includes Easy, Medium, and Hard original coding challenges with Python & Go starters", () => {
    const difficulties = new Set(CODING_CHALLENGES_SEED.map((c) => c.difficulty));
    expect(difficulties.has("Easy")).toBe(true);
    expect(difficulties.has("Medium")).toBe(true);
    expect(difficulties.has("Hard")).toBe(true);

    for (const challenge of CODING_CHALLENGES_SEED) {
      expect(challenge.starterCode.typescript).toBeTruthy();
      expect(challenge.starterCode.javascript).toBeTruthy();
      expect(challenge.starterCode.python).toBeTruthy();
      expect(challenge.starterCode.go).toBeTruthy();
    }
  });

  it("maps Codeforces ratings accurately to Easy, Medium, and Hard", () => {
    expect(mapCodeforcesRatingToDifficulty(800)).toBe("Easy");
    expect(mapCodeforcesRatingToDifficulty(1100)).toBe("Easy");
    expect(mapCodeforcesRatingToDifficulty(1400)).toBe("Medium");
    expect(mapCodeforcesRatingToDifficulty(null)).toBe("Medium");
    expect(mapCodeforcesRatingToDifficulty(1900)).toBe("Hard");
  });

  it("serves fresh cached Codeforces metadata without upstream calls and respects metadata-only disclaimer", async () => {
    const recentSync = new Date(Date.now() - 30 * 60 * 1000);
    mockFindMany.mockResolvedValueOnce([
      {
        id: "cf_1",
        source: "codeforces",
        externalId: "1999-A",
        contestId: 1999,
        problemIndex: "A",
        title: "A+B Again?",
        rating: 800,
        difficulty: "Easy",
        tags: ["implementation"],
        url: "https://codeforces.com/problemset/problem/1999/A",
        syncedAt: recentSync,
      },
    ]);

    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const result = await getCachedOrSyncCodeforcesProblems({ limit: 10 });

    expect(result.metadataOnly).toBe(true);
    expect(result.cached).toBe(true);
    expect(result.disclaimer).toContain("metadata only");
    expect(result.problems[0]?.url).toContain("codeforces.com");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("enforces >= 2.1s rate limit spacing between live Codeforces API requests", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        status: "OK",
        result: {
          problems: [
            {
              contestId: 2000,
              index: "A",
              name: "Sample Graph",
              type: "PROGRAMMING",
              rating: 1300,
              tags: ["graphs"],
            },
          ],
        },
      }),
    } as Response);

    const p1 = fetchCodeforcesProblemset();
    await vi.runAllTimersAsync();
    const res1 = await p1;
    expect(res1).toHaveLength(1);
    expect(res1[0]?.difficulty).toBe("Medium");

    const startedAt = Date.now();
    const p2 = fetchCodeforcesProblemset();
    await vi.advanceTimersByTimeAsync(2100);
    await p2;
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(2100);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
