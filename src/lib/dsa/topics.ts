export interface CanonicalDsaTopic {
  slug: string;
  name: string;
  twinSkillSlug: string;
  twinSkillName: string;
  twinDomain: "Systems" | "Backend" | "Frontend" | "AI & Data" | "Architecture";
  aliases: string[];
}

export const CANONICAL_DSA_TOPICS: readonly CanonicalDsaTopic[] = [
  {
    slug: "arrays",
    name: "Arrays",
    twinSkillSlug: "dsa-arrays",
    twinSkillName: "Arrays & Matrix Traversal",
    twinDomain: "Systems",
    aliases: ["array", "arrays", "list", "lists", "matrix", "implementation"],
  },
  {
    slug: "strings",
    name: "Strings",
    twinSkillSlug: "dsa-strings",
    twinSkillName: "String Manipulation & Parsing",
    twinDomain: "Frontend",
    aliases: [
      "string",
      "strings",
      "string algorithms",
      "expression parsing",
      "parsing",
      "kmp",
      "z-algorithm",
    ],
  },
  {
    slug: "hashing",
    name: "Hashing",
    twinSkillSlug: "dsa-hashing",
    twinSkillName: "Hash Tables & Lookup Design",
    twinDomain: "Backend",
    aliases: [
      "hash",
      "hashing",
      "hash table",
      "hash map",
      "dictionary",
      "dictionaries",
      "associative array",
      "set",
      "maps",
    ],
  },
  {
    slug: "two-pointers",
    name: "Two Pointers",
    twinSkillSlug: "dsa-two-pointers",
    twinSkillName: "Two Pointers Pattern",
    twinDomain: "Systems",
    aliases: ["two pointers", "two-pointers", "2-pointers"],
  },
  {
    slug: "sliding-window",
    name: "Sliding Window",
    twinSkillSlug: "dsa-sliding-window",
    twinSkillName: "Sliding Window Algorithms",
    twinDomain: "Systems",
    aliases: ["sliding window", "sliding-window", "rolling window", "subarray"],
  },
  {
    slug: "binary-search",
    name: "Binary Search",
    twinSkillSlug: "dsa-binary-search",
    twinSkillName: "Binary Search & Order Bounds",
    twinDomain: "Systems",
    aliases: ["binary search", "binary-search", "ternary search", "bisect"],
  },
  {
    slug: "sorting",
    name: "Sorting",
    twinSkillSlug: "dsa-sorting",
    twinSkillName: "Sorting & Order Statistics",
    twinDomain: "Systems",
    aliases: ["sort", "sorting", "sortings", "sorting algorithms", "orderings"],
  },
  {
    slug: "recursion",
    name: "Recursion",
    twinSkillSlug: "dsa-recursion",
    twinSkillName: "Recursive Decomposition",
    twinDomain: "Architecture",
    aliases: ["recursion", "recursive", "divide and conquer", "divide-and-conquer"],
  },
  {
    slug: "backtracking",
    name: "Backtracking",
    twinSkillSlug: "dsa-backtracking",
    twinSkillName: "Backtracking & Combinatorial Search",
    twinDomain: "Architecture",
    aliases: [
      "backtracking",
      "complete search",
      "combinatorics",
      "permutations",
      "brute force",
    ],
  },
  {
    slug: "linked-lists",
    name: "Linked Lists",
    twinSkillSlug: "dsa-linked-lists",
    twinSkillName: "Linked Lists & Pointer Structures",
    twinDomain: "Systems",
    aliases: ["linked list", "linked lists", "linked-lists", "singly linked", "doubly linked"],
  },
  {
    slug: "stacks",
    name: "Stacks",
    twinSkillSlug: "dsa-stacks",
    twinSkillName: "Stacks & Monotonic Structures",
    twinDomain: "Systems",
    aliases: ["stack", "stacks", "monotonic stack", "lifo"],
  },
  {
    slug: "queues",
    name: "Queues",
    twinSkillSlug: "dsa-queues",
    twinSkillName: "Queues & Deque Buffers",
    twinDomain: "Backend",
    aliases: ["queue", "queues", "deque", "fifo", "circular buffer"],
  },
  {
    slug: "trees",
    name: "Trees",
    twinSkillSlug: "dsa-trees",
    twinSkillName: "Tree Traversals & Hierarchies",
    twinDomain: "Architecture",
    aliases: ["tree", "trees", "binary tree", "lca", "euler tour"],
  },
  {
    slug: "binary-search-trees",
    name: "Binary Search Trees",
    twinSkillSlug: "dsa-binary-search-trees",
    twinSkillName: "Binary Search Trees & Balanced Maps",
    twinDomain: "Systems",
    aliases: ["binary search tree", "binary search trees", "bst", "balanced tree", "avl"],
  },
  {
    slug: "heaps",
    name: "Heaps",
    twinSkillSlug: "dsa-heaps",
    twinSkillName: "Heaps & Priority Queues",
    twinDomain: "Backend",
    aliases: ["heap", "heaps", "priority queue", "priority queues", "min-heap", "max-heap"],
  },
  {
    slug: "graphs",
    name: "Graphs",
    twinSkillSlug: "dsa-graphs",
    twinSkillName: "Graph Modeling & Shortest Paths",
    twinDomain: "Architecture",
    aliases: [
      "graph",
      "graphs",
      "shortest paths",
      "topological sort",
      "flows",
      "bipartite",
      "2-sat",
    ],
  },
  {
    slug: "bfs",
    name: "BFS",
    twinSkillSlug: "dsa-bfs",
    twinSkillName: "Breadth-First Search",
    twinDomain: "Architecture",
    aliases: ["bfs", "breadth-first search", "breadth first search", "level order"],
  },
  {
    slug: "dfs",
    name: "DFS",
    twinSkillSlug: "dsa-dfs",
    twinSkillName: "Depth-First Search",
    twinDomain: "Architecture",
    aliases: [
      "dfs",
      "dfs and similar",
      "depth-first search",
      "depth first search",
      "connected components",
    ],
  },
  {
    slug: "greedy-algorithms",
    name: "Greedy Algorithms",
    twinSkillSlug: "dsa-greedy",
    twinSkillName: "Greedy Optimization",
    twinDomain: "Architecture",
    aliases: ["greedy", "greedy algorithms", "greedy-algorithms"],
  },
  {
    slug: "dynamic-programming",
    name: "Dynamic Programming",
    twinSkillSlug: "dsa-dynamic-programming",
    twinSkillName: "Dynamic Programming & Memoization",
    twinDomain: "AI & Data",
    aliases: [
      "dp",
      "dynamic programming",
      "dynamic-programming",
      "memoization",
      "knapsack",
    ],
  },
  {
    slug: "bit-manipulation",
    name: "Bit Manipulation",
    twinSkillSlug: "dsa-bit-manipulation",
    twinSkillName: "Bitwise & Low-Level Optimization",
    twinDomain: "Systems",
    aliases: ["bit manipulation", "bitmasks", "bitwise", "bitmask", "xor"],
  },
  {
    slug: "tries",
    name: "Tries",
    twinSkillSlug: "dsa-tries",
    twinSkillName: "Tries & Prefix Indexing",
    twinDomain: "Backend",
    aliases: ["trie", "tries", "prefix tree", "aho-corasick"],
  },
  {
    slug: "prefix-sums",
    name: "Prefix Sums",
    twinSkillSlug: "dsa-prefix-sums",
    twinSkillName: "Prefix Sums & Range Queries",
    twinDomain: "AI & Data",
    aliases: [
      "prefix sum",
      "prefix sums",
      "prefix-sums",
      "cumulative sum",
      "difference array",
    ],
  },
  {
    slug: "union-find",
    name: "Union Find",
    twinSkillSlug: "dsa-union-find",
    twinSkillName: "Disjoint Set / Union Find",
    twinDomain: "Systems",
    aliases: [
      "union find",
      "union-find",
      "dsu",
      "disjoint set",
      "disjoint set union",
    ],
  },
  {
    slug: "intervals",
    name: "Intervals",
    twinSkillSlug: "dsa-intervals",
    twinSkillName: "Interval Scheduling & Sweep Line",
    twinDomain: "Backend",
    aliases: ["interval", "intervals", "sweep line", "merge intervals", "scheduling"],
  },
];

const TOPIC_BY_SLUG = new Map<string, CanonicalDsaTopic>(
  CANONICAL_DSA_TOPICS.map((topic) => [topic.slug, topic])
);

const ALIAS_LOOKUP = new Map<string, CanonicalDsaTopic>();
for (const topic of CANONICAL_DSA_TOPICS) {
  ALIAS_LOOKUP.set(topic.name.toLowerCase(), topic);
  ALIAS_LOOKUP.set(topic.slug.toLowerCase(), topic);
  for (const alias of topic.aliases) {
    ALIAS_LOOKUP.set(alias.toLowerCase(), topic);
  }
}

const STATEMENT_HEURISTIC_KEYWORDS: Array<{
  pattern: RegExp;
  slug: string;
}> = [
  { pattern: /\b(subarray|sliding window|longest substring)\b/i, slug: "sliding-window" },
  { pattern: /\b(binary search|lower bound|upper bound|monotonic)\b/i, slug: "binary-search" },
  { pattern: /\b(dynamic programming|minimum cost|maximum sum|ways to reach)\b/i, slug: "dynamic-programming" },
  { pattern: /\b(linked list|listnode|next pointer)\b/i, slug: "linked-lists" },
  { pattern: /\b(binary search tree|bst|inorder traversal)\b/i, slug: "binary-search-trees" },
  { pattern: /\b(binary tree|tree node|root node|subtree|ancestor)\b/i, slug: "trees" },
  { pattern: /\b(priority queue|kth largest|min heap|max heap)\b/i, slug: "heaps" },
  { pattern: /\b(union[- ]find|disjoint set|connected components)\b/i, slug: "union-find" },
  { pattern: /\b(breadth[- ]first|shortest path|level order)\b/i, slug: "bfs" },
  { pattern: /\b(depth[- ]first|dfs|island|cycle)\b/i, slug: "dfs" },
  { pattern: /\b(graph|vertex|vertices|directed edge|undirected)\b/i, slug: "graphs" },
  { pattern: /\b(trie|prefix match|autocomplete)\b/i, slug: "tries" },
  { pattern: /\b(prefix sum|range sum|cumulative)\b/i, slug: "prefix-sums" },
  { pattern: /\b(interval|overlap|meeting room)\b/i, slug: "intervals" },
  { pattern: /\b(backtrack|subset|permutation|combination)\b/i, slug: "backtracking" },
  { pattern: /\b(bitwise|xor|bitmask|set bit)\b/i, slug: "bit-manipulation" },
  { pattern: /\b(stack|parenthes|bracket)\b/i, slug: "stacks" },
  { pattern: /\b(queue|deque|fifo)\b/i, slug: "queues" },
  { pattern: /\b(two pointer|pair sum|sorted array)\b/i, slug: "two-pointers" },
  { pattern: /\b(hash|frequency|anagram|duplicate)\b/i, slug: "hashing" },
  { pattern: /\b(sort|ascending|descending|lexicographical)\b/i, slug: "sorting" },
  { pattern: /\b(greedy|minimum number of operations|optimal choice)\b/i, slug: "greedy-algorithms" },
  { pattern: /\b(recursion|recursive|fibonacci)\b/i, slug: "recursion" },
  { pattern: /\b(string|palindrome|substring|character)\b/i, slug: "strings" },
  { pattern: /\b(array|sequence|matrix|elements)\b/i, slug: "arrays" },
];

export function getCanonicalTopicBySlug(
  slug: string
): CanonicalDsaTopic | undefined {
  return TOPIC_BY_SLUG.get(slug.trim().toLowerCase());
}

/**
 * Normalizes heterogeneous external dataset tags (Codeforces, AtCoder, TACO) into
 * matching canonical CAPABL topics cleanly, supporting optional statement keywords
 * when raw tags are sparse or platform-generic.
 */
export function normalizeRawTopicTags(
  rawTags: string[],
  contextText = ""
): CanonicalDsaTopic[] {
  const matched = new Map<string, CanonicalDsaTopic>();

  for (const tag of rawTags) {
    const clean = tag
      .trim()
      .toLowerCase()
      .replace(/[_/]+/g, " ")
      .replace(/\s+/g, " ");
    if (!clean) continue;

    const direct = ALIAS_LOOKUP.get(clean);
    if (direct) {
      matched.set(direct.slug, direct);
      continue;
    }

    for (const [alias, topic] of ALIAS_LOOKUP.entries()) {
      if (clean.includes(alias) && alias.length >= 3) {
        matched.set(topic.slug, topic);
      }
    }
  }

  // Fallback inference from statement/title text only if raw tags produced < 1 canonical topic
  if (matched.size === 0 && contextText.trim()) {
    for (const rule of STATEMENT_HEURISTIC_KEYWORDS) {
      if (rule.pattern.test(contextText)) {
        const topic = TOPIC_BY_SLUG.get(rule.slug);
        if (topic) matched.set(topic.slug, topic);
        if (matched.size >= 3) break;
      }
    }
  }

  if (matched.size === 0) {
    const fallback = TOPIC_BY_SLUG.get("arrays")!;
    matched.set(fallback.slug, fallback);
  }

  return Array.from(matched.values()).slice(0, 5);
}

export function getSkillMappingForTopic(topicSlug: string): {
  skillSlug: string;
  skillName: string;
  domain: CanonicalDsaTopic["twinDomain"];
} {
  const found =
    TOPIC_BY_SLUG.get(topicSlug.trim().toLowerCase()) ??
    TOPIC_BY_SLUG.get("arrays")!;
  return {
    skillSlug: found.twinSkillSlug,
    skillName: found.twinSkillName,
    domain: found.twinDomain,
  };
}
