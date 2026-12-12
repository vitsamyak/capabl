import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CAPABL_COPY, formatFriendlyApiError } from "@/lib/copy/plain-english";
import type { UserDsaProgressSummary } from "@/lib/dsa/progress";
import type { RecommendedProblemDTO } from "@/lib/dsa/recommendations";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => React.createElement("a", { href, ...rest }, children),
}));

vi.mock("next/dynamic", () => ({
  default: () => () =>
    React.createElement("div", { "data-testid": "monaco-mock" }, "Editor"),
}));

import {
  CodingArenaDiscovery,
  type DiscoveryProblemItem,
  type DiscoveryTopicSummary,
} from "@/components/arena/CodingArenaDiscovery";
import {
  CodingArenaWorkspace,
  type DsaProblemDetailView,
} from "@/components/arena/CodingArenaWorkspace";

const sampleStats: UserDsaProgressSummary & { attemptedCount: number } = {
  totalSolved: 14,
  easySolved: 10,
  mediumSolved: 4,
  easyAvailable: 968,
  mediumAvailable: 452,
  totalAvailable: 1420,
  totalSubmissions: 22,
  passedSubmissions: 16,
  submissionSuccessRate: 73,
  currentStreakDays: 4,
  weeklyActivity: [
    { date: "2026-12-01", label: "Tue", solved: 2, submissions: 3 },
    { date: "2026-12-02", label: "Wed", solved: 1, submissions: 2 },
    { date: "2026-12-03", label: "Thu", solved: 3, submissions: 4 },
    { date: "2026-12-04", label: "Fri", solved: 0, submissions: 1 },
    { date: "2026-12-05", label: "Sat", solved: 2, submissions: 3 },
    { date: "2026-12-06", label: "Sun", solved: 1, submissions: 1 },
    { date: "2026-12-07", label: "Mon", solved: 0, submissions: 0 },
  ],
  passRateTrendDelta: 6,
  topicBreakdown: [
    {
      topicSlug: "arrays",
      topicName: "Arrays",
      solvedCount: 5,
      attemptedCount: 1,
      submissionCount: 8,
      averagePassRate: 0.9,
      proficiencyScore: 84,
      sufficientEvidence: true,
      isWeakTopic: false,
    },
    {
      topicSlug: "dynamic-programming",
      topicName: "Dynamic Programming",
      solvedCount: 1,
      attemptedCount: 2,
      submissionCount: 5,
      averagePassRate: 0.4,
      proficiencyScore: 42,
      sufficientEvidence: true,
      isWeakTopic: true,
    },
  ],
  weakestTopics: [
    {
      topicSlug: "dynamic-programming",
      topicName: "Dynamic Programming",
      solvedCount: 1,
      attemptedCount: 2,
      submissionCount: 5,
      averagePassRate: 0.4,
      proficiencyScore: 42,
      sufficientEvidence: true,
      isWeakTopic: true,
    },
  ],
  strongestTopics: [],
  attemptedCount: 3,
};

const sampleRecommendations: RecommendedProblemDTO[] = [
  {
    problemId: "prob-1",
    slug: "climb-stairs-dp",
    title: "Climb Distinct Stairs",
    difficulty: "Easy",
    topics: [{ topicSlug: "dynamic-programming", topicName: "Dynamic Programming" }],
    sourcePlatform: "mbpp",
    originalUrl: "https://github.com/google-research/google-research",
    estimatedMinutes: 15,
    acceptanceRate: null,
    supportedLanguages: ["typescript", "javascript", "python", "go"],
    rank: 1,
    priorityScore: 92,
    whyRecommended:
      "Targets Dynamic Programming where your recent pass rate is 40% across 5 submissions.",
    targetSkill: "Dynamic Programming",
    currentProficiency: 42,
    expectedDifficulty: "Easy",
    learningObjective: "Build state transitions before harder DP problems.",
    evidenceSignals: [
      {
        source: "coding_history",
        label: "Coding History",
        detail: "5 recent submissions in Dynamic Programming",
        weightKind: "proficiency_proof",
      },
    ],
    aiStatus: "deterministic",
    aiProvider: null,
    aiModel: null,
    generatedAt: "2026-12-06T10:00:00.000Z",
  },
];

const sampleCatalogProblems: DiscoveryProblemItem[] = [
  {
    id: "prob-1",
    slug: "climb-stairs-dp",
    title: "Climb Distinct Stairs",
    difficulty: "Easy",
    topics: [{ topicSlug: "dynamic-programming", topicName: "Dynamic Programming" }],
    sourcePlatform: "mbpp",
    source: { key: "mbpp", name: "Google Research MBPP", licenseName: "CC-BY-4.0" },
    originalUrl: "https://github.com/google-research/google-research",
    estimatedMinutes: 15,
    acceptanceRate: null,
    supportedLanguages: ["typescript", "python"],
    isRunnable: true,
    metadataOnly: false,
    sampleCaseCount: 2,
    userStatus: "attempted",
  },
  {
    id: "prob-2",
    slug: "two-sum-array-pair",
    title: "Array Pair Target Sum",
    difficulty: "Medium",
    topics: [{ topicSlug: "arrays", topicName: "Arrays" }],
    sourcePlatform: "taco_codeforces",
    source: { key: "taco_codeforces", name: "Codeforces (MIT)", licenseName: "MIT" },
    originalUrl: "https://codeforces.com/problemset/problem/1/A",
    estimatedMinutes: 25,
    acceptanceRate: 64.2,
    supportedLanguages: ["typescript", "javascript", "python", "go"],
    isRunnable: true,
    metadataOnly: false,
    sampleCaseCount: 2,
    userStatus: "solved",
  },
];

const sampleTopics: DiscoveryTopicSummary[] = [
  {
    slug: "arrays",
    name: "Arrays",
    twinDomain: "Data Structures",
    problemCount: 312,
    solvedCount: 5,
    attemptedCount: 1,
    proficiencyScore: 84,
    isWeakTopic: false,
  },
  {
    slug: "dynamic-programming",
    name: "Dynamic Programming",
    twinDomain: "Algorithms",
    problemCount: 140,
    solvedCount: 1,
    attemptedCount: 2,
    proficiencyScore: 42,
    isWeakTopic: true,
  },
];

describe("Wave 5 Coding Arena Discovery & DSA Problem Workspace UI", () => {
  it("formats SANDBOX_UNAVAILABLE errors using plain-English sandbox copy", () => {
    expect(
      formatFriendlyApiError({
        status: 503,
        code: "SANDBOX_UNAVAILABLE",
        serverError: "SANDBOX_API_URL missing",
      })
    ).toBe(CAPABL_COPY.states.sandboxUnavailable);
  });

  it("renders CodingArenaDiscovery with genuine progress stats, recommendations, and demo banner", () => {
    const html = renderToStaticMarkup(
      React.createElement(CodingArenaDiscovery, {
        initialProblems: sampleCatalogProblems,
        initialTotal: 1420,
        initialTotalPages: 71,
        initialRecommendations: sampleRecommendations,
        initialTopics: sampleTopics,
        initialStats: sampleStats,
        initialDailyProblem: sampleCatalogProblems[1],
        isDemo: true,
      })
    );

    const visibleText = html
      .replace(/<!-- -->/g, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");

    expect(visibleText).toContain("Recommended For You");
    expect(visibleText).toContain("All Problems");
    expect(visibleText).toContain("Topic Explorer");
    expect(visibleText).toContain("Daily Challenge");
    expect(visibleText).toContain("Recently Added");
    expect(visibleText).toContain("Random Problem");
    expect(visibleText).toContain("Climb Distinct Stairs");
    expect(visibleText).toContain("Targets Dynamic Programming");
    expect(visibleText).toContain("Easy: 10 /968");
    expect(visibleText).toContain("Medium: 4 /452");
    expect(visibleText).toContain("73%");
    expect(visibleText).toContain("4 days");
    expect(visibleText).toContain("Demo Practice Workspace:");
  });

  it("switches to All Problems catalog cleanly when initialTopic is set and hides missing acceptance rates", () => {
    const html = renderToStaticMarkup(
      React.createElement(CodingArenaDiscovery, {
        initialProblems: [sampleCatalogProblems[0]],
        initialTotal: 1,
        initialTotalPages: 1,
        initialRecommendations: [],
        initialTopics: sampleTopics,
        initialStats: sampleStats,
        initialDailyProblem: sampleCatalogProblems[0],
        initialTopic: "dynamic-programming",
        isDemo: false,
      })
    );

    expect(html).not.toContain("Demo Practice Workspace:");
    expect(html).toContain("Climb Distinct Stairs");
    expect(html).toContain("Google Research MBPP");
    // Null acceptanceRate must not render "0% acceptance" or "undefined%"
    expect(html).not.toContain("undefined%");
    expect(html).not.toContain("0% acc");
  });

  it("renders CodingArenaWorkspace in DSA mode with sample tests, hidden count note, submissions, and next picks", () => {
    const dsaProblem: DsaProblemDetailView = {
      id: "prob-2",
      slug: "two-sum-array-pair",
      title: "Array Pair Target Sum",
      description: "Given an integer array nums and target k, return true if a pair sums to k.",
      difficulty: "Medium",
      topics: [{ topicSlug: "arrays", topicName: "Arrays" }],
      constraintsText: "2 <= n <= 10^5",
      inputFormat: "n elements followed by k",
      outputFormat: "true or false",
      examples: [{ input: "[2, 7, 11], k = 9", output: "true" }],
      sampleTestCases: [
        {
          id: "s1",
          name: "Sample 1",
          kind: "function",
          fnName: "hasPair",
          args: [[2, 7, 11], 9],
          expected: true,
        },
      ],
      hiddenCaseCount: 4,
      harnessType: "function",
      starterCode: {
        typescript: "export function hasPair(nums: number[], k: number): boolean {\n  return false;\n}",
      },
      supportedLanguages: ["typescript", "javascript"],
      sourcePlatform: "taco_codeforces",
      originalUrl: "https://codeforces.com/problemset/problem/1/A",
      externalRating: 1200,
      acceptanceRate: 64.2,
      timeComplexity: "O(n)",
      spaceComplexity: "O(n)",
      estimatedMinutes: 25,
      isRunnable: true,
      metadataOnly: false,
      source: {
        key: "taco_codeforces",
        name: "Codeforces (MIT)",
        licenseName: "MIT",
        licenseUrl: null,
        attributionText: "MIT-licensed benchmark subset",
      },
    };

    const html = renderToStaticMarkup(
      React.createElement(CodingArenaWorkspace, {
        dsaProblem,
        initialDsaProgress: {
          status: "solved",
          attemptsCount: 2,
          bestPassRate: 1,
          bestScore: 91,
          lastLanguage: "typescript",
          lastCode: null,
          bestTimeTakenSec: 185,
          firstSolvedAt: "2026-12-06T09:00:00.000Z",
          lastAttemptAt: "2026-12-06T09:00:00.000Z",
        },
        initialDsaSubmissions: [
          {
            id: "sub-1",
            language: "typescript",
            passedCount: 5,
            totalCount: 5,
            passRate: 1,
            status: "passed",
            durationMs: 42,
            timeTakenSec: 185,
            codeQualityScore: 91,
            timeComplexity: "O(n)",
            spaceComplexity: "O(n)",
            aiFeedback: "Clean single-pass hash lookup.",
            aiReviewStatus: "completed",
            aiProvider: "gemini",
            aiModel: "gemini-2.5-flash",
            createdAt: "2026-12-06T09:00:00.000Z",
          },
        ],
        relatedRecommendations: sampleRecommendations,
        remoteSandboxEnabled: false,
      })
    );

    const text = html.replace(/<!-- -->/g, "");

    expect(text).toContain("Problem Bank");
    expect(text).toContain("Array Pair Target Sum");
    expect(text).toContain("64% Acceptance");
    expect(text).toContain("Submissions (1)");
    expect(text).toContain("Next Picks (1)");
    expect(text).toContain("+4 hidden test cases will run when you submit.");
    expect(text).toContain("Run Sample Tests");
    expect(text).toContain("Submit &amp; Save Score");
    expect(text).toContain("91/100");
    expect(text).toContain("AI Review (gemini-2.5-flash)");
    expect(text).toContain("MIT-licensed benchmark subset");
  });

  it("blocks local execution controls cleanly on metadata-only external DSA problems", () => {
    const metadataProblem: DsaProblemDetailView = {
      id: "prob-meta",
      slug: "atcoder-meta-demo",
      title: "External Reference Task",
      description: "Read full statement on source judge.",
      difficulty: "Medium",
      topics: [{ topicSlug: "graphs", topicName: "Graphs" }],
      constraintsText: null,
      inputFormat: null,
      outputFormat: null,
      examples: [],
      sampleTestCases: [],
      hiddenCaseCount: 0,
      harnessType: "stdio",
      starterCode: {},
      supportedLanguages: ["typescript"],
      sourcePlatform: "atcoder",
      originalUrl: "https://atcoder.jp",
      externalRating: null,
      acceptanceRate: null,
      timeComplexity: null,
      spaceComplexity: null,
      estimatedMinutes: null,
      isRunnable: false,
      metadataOnly: true,
      source: null,
    };

    const html = renderToStaticMarkup(
      React.createElement(CodingArenaWorkspace, {
        dsaProblem: metadataProblem,
      })
    );

    expect(html).toContain("stored as metadata only");
    expect(html).toContain("Metadata Only");
  });

  it("renders CodingArenaDiscovery gracefully when the database has zero problems or submissions without fabricating metrics", () => {
    const emptyStats: UserDsaProgressSummary & { attemptedCount: number } = {
      totalSolved: 0,
      easySolved: 0,
      mediumSolved: 0,
      easyAvailable: 0,
      mediumAvailable: 0,
      totalAvailable: 0,
      totalSubmissions: 0,
      passedSubmissions: 0,
      submissionSuccessRate: null,
      currentStreakDays: 0,
      weeklyActivity: [],
      passRateTrendDelta: null,
      topicBreakdown: [],
      weakestTopics: [],
      strongestTopics: [],
      attemptedCount: 0,
    };

    const html = renderToStaticMarkup(
      React.createElement(CodingArenaDiscovery, {
        initialProblems: [],
        initialTotal: 0,
        initialTotalPages: 1,
        initialRecommendations: [],
        initialTopics: [],
        initialStats: emptyStats,
        initialDailyProblem: null,
        isDemo: false,
      })
    );

    const visibleText = html
      .replace(/<!-- -->/g, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");

    expect(visibleText).toContain("All Problems (0)");
    expect(visibleText).toContain("No submissions yet");
    expect(visibleText).toContain("0 days");
    expect(visibleText).toContain("No personalized recommendations match");
  });
});
