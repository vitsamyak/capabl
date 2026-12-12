import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AUDITED_PROBLEM_SOURCES,
  resolveTacoUpstreamLicense,
  validateQualifiedRunnableProblem,
  verifySourceEligibleForRunnableIngestion,
  type CanonicalCandidateProblem,
} from "@/lib/dsa/licensing";
import { parseMbppAssertLine, parseSafePythonLiteral } from "@/lib/dsa/sources/mbpp";
import { normalizeTacoRowToCandidate } from "@/lib/dsa/sources/taco";
import type { CodeforcesEnrichmentEntry } from "@/lib/dsa/sources/codeforces";

vi.mock("@/lib/db", () => ({
  db: {
    problemSource: { upsert: vi.fn() },
    problem: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
  },
}));

describe("Phase 11 Dataset Licensing, Quality Gate & Ingestion Adapters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("audits per-source redistribution terms and rejects LeetCode, scraped AtCoder, and unclear platforms", () => {
    expect(verifySourceEligibleForRunnableIngestion("mbpp")?.licenseName).toBe("CC-BY-4.0");
    expect(verifySourceEligibleForRunnableIngestion("exercism")?.licenseName).toBe("MIT");
    expect(verifySourceEligibleForRunnableIngestion("taco_codeforces")?.redistributionAllowed).toBe(true);
    expect(verifySourceEligibleForRunnableIngestion("taco_aizu")?.redistributionAllowed).toBe(true);

    // Metadata-only & blocked sources MUST NOT pass runnable ingestion checks
    expect(verifySourceEligibleForRunnableIngestion("atcoder_kenkoooo_metadata")).toBeNull();
    expect(verifySourceEligibleForRunnableIngestion("codeforces_api_metadata")).toBeNull();
    expect(verifySourceEligibleForRunnableIngestion("blocked_leetcode")).toBeNull();
    expect(verifySourceEligibleForRunnableIngestion("blocked_atcoder_scrape")).toBeNull();

    expect(resolveTacoUpstreamLicense("leetcode").allowed).toBe(false);
    expect(resolveTacoUpstreamLicense("atcoder").allowed).toBe(false);
    expect(resolveTacoUpstreamLicense("hackerrank").allowed).toBe(false);
    expect(resolveTacoUpstreamLicense("codechef").allowed).toBe(false);
    expect(resolveTacoUpstreamLicense("codeforces")).toEqual({
      allowed: true,
      sourceKey: "taco_codeforces",
    });
    expect(resolveTacoUpstreamLicense("aizu")).toEqual({
      allowed: true,
      sourceKey: "taco_aizu",
    });
    expect(AUDITED_PROBLEM_SOURCES.length).toBeGreaterThanOrEqual(8);
  });

  it("enforces strict 4-part completeness before counting a problem as runnable", () => {
    const baseValid: CanonicalCandidateProblem = {
      sourceKey: "mbpp",
      externalId: "mbpp-604",
      slug: "mbpp-604-reverse-words",
      title: "Reverse words in a given string",
      description: "Write a function to reverse the order of words in a sentence.",
      difficulty: "Easy",
      constraintsText: "Time limit: 2.5s",
      inputFormat: "s: string",
      outputFormat: "reversed words string",
      examples: [{ input: 'reverseWords("hello world")', output: '"world hello"' }],
      sampleTestCases: [
        {
          id: "tc-1",
          name: "Sample 1",
          kind: "function",
          fnName: "reverse_words",
          args: ["hello world"],
          expected: "world hello",
        },
      ],
      hiddenTestCases: [],
      harnessType: "function",
      starterCode: {
        typescript: "function reverseWords(s: string): string { return ''; }",
      },
      supportedLanguages: ["typescript", "javascript", "python"],
      sourcePlatform: "Google Research MBPP",
      originalUrl: "https://huggingface.co/datasets/google-research-datasets/mbpp#task-604",
      externalRating: null,
      acceptanceRate: null,
      solvedCountExternal: null,
      timeComplexity: null,
      spaceComplexity: null,
      estimatedMinutes: 12,
      isRunnable: true,
      metadataOnly: false,
      rawTags: ["strings"],
    };

    expect(validateQualifiedRunnableProblem(baseValid).qualified).toBe(true);

    // Metadata-only or missing test cases or blocked source must fail qualification
    expect(
      validateQualifiedRunnableProblem({ ...baseValid, metadataOnly: true }).qualified
    ).toBe(false);
    expect(
      validateQualifiedRunnableProblem({ ...baseValid, sampleTestCases: [] }).qualified
    ).toBe(false);
    expect(
      validateQualifiedRunnableProblem({ ...baseValid, description: "too short" }).qualified
    ).toBe(false);
    expect(
      validateQualifiedRunnableProblem({ ...baseValid, sourceKey: "atcoder_kenkoooo_metadata" })
        .licenseVerified
    ).toBe(false);
  });

  it("safely parses MBPP assertions and rejects unsupported custom Python expressions", () => {
    expect(parseSafePythonLiteral("[1, (2, 3), True, None, 'hi']")).toEqual({
      ok: true,
      value: [1, [2, 3], true, null, "hi"],
    });
    expect(parseMbppAssertLine('assert reverse_words("a b") == "b a"')).toEqual({
      fnName: "reverse_words",
      args: ["a b"],
      expected: "b a",
    });
    // Rejects custom class constructors without fabricating
    expect(
      parseMbppAssertLine("assert max_chain_length([Pair(5, 24)], 1) == 1")
    ).toBeNull();
  });

  it("enriches Codeforces TACO rows via official API lookup without fabricating acceptanceRate", () => {
    const cfMap = new Map<string, CodeforcesEnrichmentEntry>([
      [
        "1492-B",
        {
          externalId: "1492-B",
          contestId: 1492,
          problemIndex: "B",
          title: "Card Deck",
          rating: 1100,
          difficulty: "Easy",
          tags: ["data structures", "greedy", "math"],
          solvedCount: 18500,
          url: "https://codeforces.com/problemset/problem/1492/B",
        },
      ],
    ]);

    const res = normalizeTacoRowToCandidate(
      {
        id: 4,
        source: "codeforces",
        name: null,
        url: "https://codeforces.com/problemset/problem/1492/B",
        question:
          "You have a deck of n cards numbered from 1 to n. Reorder them greedily to maximize score.\n-----Input-----\nt test cases\n-----Output-----\nreordered permutation",
        input_output: JSON.stringify({
          inputs: ["1\n2\n1 2\n", "1\n1\n1\n", "1\n3\n2 1 3\n"],
          outputs: ["2 1\n", "1\n", "3 2 1\n"],
        }),
        difficulty: "EASY",
        time_limit: "1 second",
        memory_limit: "512 megabytes",
      },
      cfMap
    );

    expect(res.excludedByLicense).toBe(false);
    expect(res.candidate).not.toBeNull();
    expect(res.candidate?.title).toBe("Card Deck");
    expect(res.candidate?.acceptanceRate).toBeNull();
    expect(res.candidate?.solvedCountExternal).toBe(18500);
    expect(res.candidate?.sampleTestCases.length).toBe(2);
    expect(res.candidate?.hiddenTestCases.length).toBe(1);
    expect(res.candidate?.inputFormat).toContain("t test cases");
  });
});
