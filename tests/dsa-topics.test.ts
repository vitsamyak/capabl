import { describe, expect, it } from "vitest";
import {
  CANONICAL_DSA_TOPICS,
  getCanonicalTopicBySlug,
  getSkillMappingForTopic,
  normalizeRawTopicTags,
} from "@/lib/dsa/topics";

describe("Phase 11 Canonical 25-Topic DSA Taxonomy", () => {
  it("contains all 25 required canonical DSA topics with unique slugs and Twin mappings", () => {
    expect(CANONICAL_DSA_TOPICS).toHaveLength(25);
    const names = CANONICAL_DSA_TOPICS.map((t) => t.name);
    const slugs = new Set(CANONICAL_DSA_TOPICS.map((t) => t.slug));
    expect(slugs.size).toBe(25);

    const requiredNames = [
      "Arrays",
      "Strings",
      "Hashing",
      "Two Pointers",
      "Sliding Window",
      "Binary Search",
      "Sorting",
      "Recursion",
      "Backtracking",
      "Linked Lists",
      "Stacks",
      "Queues",
      "Trees",
      "Binary Search Trees",
      "Heaps",
      "Graphs",
      "BFS",
      "DFS",
      "Greedy Algorithms",
      "Dynamic Programming",
      "Bit Manipulation",
      "Tries",
      "Prefix Sums",
      "Union Find",
      "Intervals",
    ];
    for (const reqName of requiredNames) {
      expect(names).toContain(reqName);
    }

    for (const topic of CANONICAL_DSA_TOPICS) {
      const mapping = getSkillMappingForTopic(topic.slug);
      expect(mapping.skillSlug).toBe(topic.twinSkillSlug);
      expect(["Systems", "Backend", "Frontend", "AI & Data", "Architecture"]).toContain(
        mapping.domain
      );
    }
  });

  it("normalizes Codeforces, AtCoder, and TACO tag aliases into canonical topics (multi-tag)", () => {
    const normalized = normalizeRawTopicTags([
      "dp",
      "dsu",
      "dfs and similar",
      "sortings",
      "bitmasks",
    ]);
    const slugs = normalized.map((t) => t.slug);
    expect(slugs).toEqual([
      "dynamic-programming",
      "union-find",
      "dfs",
      "sorting",
      "bit-manipulation",
    ]);

    expect(getCanonicalTopicBySlug("greedy-algorithms")?.name).toBe(
      "Greedy Algorithms"
    );
  });

  it("falls back to statement keyword classification when external tags are empty", () => {
    const inferred = normalizeRawTopicTags(
      [],
      "Given a binary search tree, find the longest sliding window subarray using binary search."
    );
    const slugs = inferred.map((t) => t.slug);
    expect(slugs).toContain("sliding-window");
    expect(slugs).toContain("binary-search");
    expect(slugs).toContain("binary-search-trees");
  });
});
