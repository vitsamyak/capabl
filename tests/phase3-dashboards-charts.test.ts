import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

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

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next-auth/react", () => ({
  signOut: vi.fn(),
}));

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    useReducedMotion: () => true,
    motion: new Proxy(
      {},
      {
        get:
          (_target, tag: string) =>
          ({
            children,
            layoutId: _layoutId,
            variants: _variants,
            initial: _initial,
            animate: _animate,
            exit: _exit,
            transition: _transition,
            whileHover: _whileHover,
            whileTap: _whileTap,
            ...props
          }: {
            children?: React.ReactNode;
            [key: string]: unknown;
          }) => {
            void _layoutId;
            void _variants;
            void _initial;
            void _animate;
            void _exit;
            void _transition;
            void _whileHover;
            void _whileTap;
            return React.createElement(
              typeof tag === "string" ? tag : "div",
              props,
              children
            );
          },
      }
    ),
  };
});

import {
  DifficultyDonutChart,
  DsaWeeklyCadenceChart,
  EvidenceSourceBreakdown,
  GrowthAreaChart,
  TopicPerformanceBars,
  VerificationSplitBar,
} from "@/components/charts/AnalyticsCharts";
import { ChartFrame } from "@/components/charts/ChartPrimitives";
import { ReadinessRing } from "@/components/charts/ReadinessRing";
import { SkillRadarChart } from "@/components/charts/SkillRadarChart";
import { DashboardOverview } from "@/components/dashboard/DashboardOverview";
import { DigitalTwinProfileView } from "@/components/twin/DigitalTwinProfileView";
import { CareerAnalyticsView } from "@/components/analytics/CareerAnalyticsView";
import { CareerRoadmapView } from "@/components/roadmap/CareerRoadmapView";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import type { TwinDashboardSnapshot } from "@/lib/twin/engine";
import type { CareerAnalyticsSnapshot } from "@/lib/analytics/engine";
import type { UserDsaProgressSummary } from "@/lib/dsa/progress";
import type { RoadmapWorkspaceSnapshot } from "@/lib/roadmap/engine";

const POPULATED_TWIN_SNAPSHOT: TwinDashboardSnapshot = {
  user: {
    id: "u_phase3",
    name: "Elena Vance",
    targetRole: "Staff Backend Engineer",
    headline: "Distributed systems & Go specialist",
    publicHandle: "elena-vance",
    isPublic: true,
    onboardingCompleted: true,
    onboardingStep: 8,
    githubUsername: "elenavance",
    resumeFileName: "elena-vance-cv.pdf",
  },
  twin: {
    id: "twin_1",
    version: "v2.4",
    overallScore: 81,
    readinessScore: 86,
    status: "active",
    aiStatus: "active",
    aiProvider: "gemini",
    aiModel: "gemini-2.5-flash",
    scoreBreakdown: {
      baseSkillAverage: 79,
      verifiedShareBonus: 2,
      proofEvidenceBonus: 5,
      totalSkills: 3,
      verifiedSkills: 2,
      steps: [
        "Base skill average across 3 skills: 79/100",
        "Tested proof bonus: +2",
      ],
    },
    lastSyncedAt: "2026-12-06T18:00:00.000Z",
  },
  counts: {
    skillsCount: 3,
    verifiedSkillsCount: 2,
    evidenceCount: 4,
    projectsCount: 1,
    certificatesCount: 1,
    reposCount: 1,
    assessmentsCount: 2,
    interviewsCount: 1,
    milestoneTotal: 3,
    milestoneCompleted: 1,
  },
  domains: [
    {
      domain: "Frontend",
      shortLabel: "Frontend",
      score: 72,
      benchmark: 75,
      skillCount: 1,
      verifiedCount: 0,
    },
    {
      domain: "Backend",
      shortLabel: "Backend",
      score: 88,
      benchmark: 85,
      skillCount: 2,
      verifiedCount: 2,
    },
    {
      domain: "Systems",
      shortLabel: "Systems",
      score: 78,
      benchmark: 80,
      skillCount: 1,
      verifiedCount: 1,
    },
    {
      domain: "Cloud & DevOps",
      shortLabel: "Cloud",
      score: 70,
      benchmark: 75,
      skillCount: 1,
      verifiedCount: 0,
    },
    {
      domain: "AI & Data",
      shortLabel: "AI & Data",
      score: 64,
      benchmark: 70,
      skillCount: 0,
      verifiedCount: 0,
    },
    {
      domain: "Architecture",
      shortLabel: "Architecture",
      score: 82,
      benchmark: 80,
      skillCount: 1,
      verifiedCount: 1,
    },
  ],
  skills: [
    {
      id: "sk_1",
      name: "Distributed Systems",
      slug: "distributed-systems",
      domain: "Backend",
      score: 88,
      targetBenchmark: 85,
      verificationStatus: "Verified",
      confidence: 0.94,
      rationale: "Verified via coding assessment and architecture interview.",
      artifacts: [
        {
          id: "art_1",
          type: "github_repo",
          title: "raft-kv-store",
          subtitle: "Go · 412 commits",
          sourceUrl: "https://github.com/elenavance/raft-kv-store",
          verified: true,
        },
      ],
    },
    {
      id: "sk_2",
      name: "PostgreSQL Internals",
      slug: "postgres-internals",
      domain: "Backend",
      score: 74,
      targetBenchmark: 80,
      verificationStatus: "Inferred",
      confidence: 0.72,
      rationale: "Extracted from production service repository and resume.",
      artifacts: [],
    },
    {
      id: "sk_3",
      name: "Terraform",
      slug: "terraform",
      domain: "Cloud & DevOps",
      score: 60,
      targetBenchmark: 75,
      verificationStatus: "Unverified",
      confidence: 0.45,
      rationale: "Declared in profile without direct test verification.",
      artifacts: [],
    },
  ],
  artifacts: [
    {
      id: "art_1",
      type: "github_repo",
      title: "raft-kv-store",
      subtitle: "Go consensus engine",
      sourceUrl: "https://github.com/elenavance/raft-kv-store",
      verified: true,
      techStack: ["Go", "gRPC"],
      createdAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "art_2",
      type: "resume",
      title: "elena-vance-cv.pdf",
      subtitle: "Uploaded resume",
      sourceUrl: null,
      verified: false,
      techStack: [],
      createdAt: "2026-12-01T09:00:00.000Z",
    },
  ],
  recommendedActions: [
    {
      id: "act_1",
      title: "Verify Terraform knowledge",
      meta: "Run a Cloud Infrastructure scenario to promote inferred skills",
      href: "/assessments",
      kind: "assessment",
    },
  ],
  recentEvaluations: [
    {
      id: "ev_1",
      title: "LRU Cache Concurrency Challenge",
      category: "Technical",
      status: "Passed",
      scoreLabel: "92/100",
      createdAt: "2026-12-05T12:00:00.000Z",
    },
  ],
  growthSeries: [
    { label: "Dec 1", score: 74, delta: 74 },
    { label: "Dec 5", score: 81, delta: 7 },
  ],
  activityFeed: [
    {
      id: "feed_1",
      kind: "assessment",
      title: "Completed Coding Challenge",
      description: "LRU Cache Concurrency passed all test cases.",
      scoreDelta: 7,
      createdAt: "2026-12-05T12:00:00.000Z",
    },
  ],
  strengths: ["Distributed Systems", "Architecture"],
  weaknesses: ["Terraform"],
};

const EMPTY_TWIN_SNAPSHOT: TwinDashboardSnapshot = {
  ...POPULATED_TWIN_SNAPSHOT,
  twin: {
    ...POPULATED_TWIN_SNAPSHOT.twin,
    overallScore: 0,
    readinessScore: 0,
    scoreBreakdown: null,
  },
  counts: {
    skillsCount: 0,
    verifiedSkillsCount: 0,
    evidenceCount: 0,
    projectsCount: 0,
    certificatesCount: 0,
    reposCount: 0,
    assessmentsCount: 0,
    interviewsCount: 0,
    milestoneTotal: 0,
    milestoneCompleted: 0,
  },
  domains: POPULATED_TWIN_SNAPSHOT.domains.map((d) => ({
    ...d,
    score: 0,
    skillCount: 0,
    verifiedCount: 0,
  })),
  skills: [],
  artifacts: [],
  recentEvaluations: [],
  growthSeries: [],
  activityFeed: [],
  strengths: [],
  weaknesses: [],
};

const DSA_PROGRESS: UserDsaProgressSummary = {
  totalSolved: 18,
  easySolved: 12,
  mediumSolved: 6,
  easyAvailable: 650,
  mediumAvailable: 430,
  totalAvailable: 1080,
  totalSubmissions: 25,
  passedSubmissions: 19,
  submissionSuccessRate: 76,
  currentStreakDays: 4,
  weeklyActivity: [
    { date: "2026-12-01", label: "Tue", solved: 2, submissions: 3 },
    { date: "2026-12-06", label: "Sun", solved: 3, submissions: 4 },
  ],
  passRateTrendDelta: 8,
  topicBreakdown: [
    {
      topicSlug: "arrays-hashing",
      topicName: "Arrays & Hashing",
      solvedCount: 6,
      attemptedCount: 1,
      submissionCount: 8,
      averagePassRate: 0.88,
      proficiencyScore: 86,
      sufficientEvidence: true,
      isWeakTopic: false,
    },
    {
      topicSlug: "dynamic-programming",
      topicName: "Dynamic Programming",
      solvedCount: 1,
      attemptedCount: 2,
      submissionCount: 4,
      averagePassRate: 0.45,
      proficiencyScore: 42,
      sufficientEvidence: true,
      isWeakTopic: true,
    },
  ],
  weakestTopics: [],
  strongestTopics: [],
};

const ANALYTICS_SNAPSHOT: CareerAnalyticsSnapshot = {
  user: {
    id: "u_phase3",
    name: "Elena Vance",
    targetRole: "Staff Backend Engineer",
  },
  summary: {
    overallScore: 81,
    readinessScore: 86,
    strongestDomain: "Backend",
    weakestDomain: "Cloud & DevOps",
    totalCompletedAssessments: 5,
    verifiedSkillsCount: 2,
    totalSkillsCount: 3,
    completedRoadmapTasks: 4,
    totalRoadmapTasks: 12,
  },
  methodologyNotes: [
    {
      metric: "Overall Skill Score (0–100)",
      formula: "Average of tracked skill scores plus tested-proof adjustment.",
    },
  ],
  weeklyGrowth: [
    { label: "Dec 1", score: 74, delta: 74 },
    { label: "Dec 5", score: 81, delta: 7 },
  ],
  monthlyGrowth: [{ label: "Dec", score: 81, delta: 7 }],
  assessmentModes: [
    {
      id: "coding",
      label: "Coding Challenges",
      runs: 18,
      averageScore: 84,
      hasData: true,
      formulaNote: "Average across coding runs.",
      statusLabel: "18 submission(s)",
      href: "/arena",
    },
  ],
  domainBenchmarks: [
    {
      domain: "Backend",
      shortLabel: "Backend",
      userScore: 88,
      targetGoal: 85,
      skillCount: 2,
    },
  ],
  skillCompetencies: [
    {
      id: "sk_1",
      name: "Distributed Systems",
      domain: "Backend",
      score: 88,
      targetBenchmark: 85,
      gap: 0,
      verificationStatus: "Verified",
    },
  ],
  coreStrengths: [
    {
      id: "sk_1",
      name: "Distributed Systems",
      domain: "Backend",
      score: 88,
      targetBenchmark: 85,
      gap: 0,
      verificationStatus: "Verified",
    },
  ],
  growthAreas: [
    {
      id: "sk_3",
      name: "Terraform",
      domain: "Cloud & DevOps",
      score: 60,
      targetBenchmark: 75,
      gap: 15,
      verificationStatus: "Unverified",
    },
  ],
  historicalLog: [
    {
      id: "h1",
      modality: "Coding",
      title: "Two Sum (Easy)",
      scoreLabel: "100/100",
      status: "Passed",
      createdAt: "2026-12-05T12:00:00.000Z",
      href: "/arena?problem=two-sum",
    },
  ],
  recommendations: [
    {
      id: "rec1",
      title: "Practice Dynamic Programming",
      rationale: "Strengthen multi-step state transition problems.",
      impactLabel: "Raises DSA pass rate",
      href: "/arena?topic=dynamic-programming",
    },
  ],
};

const ROADMAP_SNAPSHOT: RoadmapWorkspaceSnapshot = {
  targetRole: "Staff Backend Engineer",
  readinessScore: 86,
  overallScore: 81,
  lastSyncedAt: "2026-12-06T18:00:00.000Z",
  provider: "gemini",
  skillGapAnalysis: {
    targetRole: "Staff Backend Engineer",
    totalGaps: 1,
    missingCount: 0,
    partialCount: 1,
    acquiredCount: 1,
    items: [
      {
        id: "g1",
        name: "Terraform",
        slug: "terraform",
        domain: "Cloud & DevOps",
        currentScore: 60,
        targetBenchmark: 75,
        gap: 15,
        status: "Partial",
        filterGroup: "missing",
      },
      {
        id: "g2",
        name: "Distributed Systems",
        slug: "distributed-systems",
        domain: "Backend",
        currentScore: 88,
        targetBenchmark: 85,
        gap: 0,
        status: "Verified",
        filterGroup: "acquired",
      },
    ],
  },
  roadmap: {
    id: "rm_1",
    targetRole: "Staff Backend Engineer",
    weeklyHours: 8,
    estimatedWeeks: 6,
    completedMilestones: 0,
    totalMilestones: 1,
    completedTasks: 0,
    totalTasks: 1,
    progressPercent: 0,
    updatedAt: "2026-12-06T18:00:00.000Z",
    milestones: [
      {
        id: "m1",
        roadmapId: "rm_1",
        orderIndex: 1,
        title: "Infrastructure as Code Foundations",
        description: "Build reproducible cluster modules.",
        timeframe: "Weeks 1–2",
        status: "in_progress",
        tasks: [
          {
            id: "t1",
            milestoneId: "m1",
            title: "Provision VPC & ECS module",
            completed: false,
          },
        ],
        resources: [
          {
            kind: "arena",
            title: "Run Coding Practice",
            duration: "30m",
            href: "/arena",
          },
        ],
      },
    ],
  },
};

describe("Redesign Phase 3 — Core Intelligence Dashboards & Charts", () => {
  it("renders unified ChartPrimitives & Phase 3 charts honestly for empty and populated data", () => {
    const emptyFrame = renderToStaticMarkup(
      React.createElement(
        ChartFrame,
        {
          isEmpty: true,
          emptyTitle: "No chart data yet",
          emptyDescription: "Upload work first.",
        },
        React.createElement("div", null, "chart")
      )
    );
    expect(emptyFrame).toContain("No chart data yet");
    expect(emptyFrame).toContain("Upload work first.");

    const emptyGrowth = renderToStaticMarkup(
      React.createElement(GrowthAreaChart, { data: [] })
    );
    expect(emptyGrowth).toContain("No score timeline yet");

    const emptyTopics = renderToStaticMarkup(
      React.createElement(TopicPerformanceBars, { topics: [] })
    );
    expect(emptyTopics).toContain("No Coding Arena topic attempts yet");

    const emptyCadence = renderToStaticMarkup(
      React.createElement(DsaWeeklyCadenceChart, {
        weeklyActivity: [{ date: "2026-12-06", label: "Sun", solved: 0, submissions: 0 }],
      })
    );
    expect(emptyCadence).toContain("No submissions in the last 7 days");

    const donutHtml = renderToStaticMarkup(
      React.createElement(DifficultyDonutChart, {
        easySolved: 12,
        easyAvailable: 650,
        mediumSolved: 6,
        mediumAvailable: 430,
      })
    );
    expect(donutHtml).toContain("18");
    expect(donutHtml).toContain("Solved");
    expect(donutHtml).toContain("650");

    const splitHtml = renderToStaticMarkup(
      React.createElement(VerificationSplitBar, {
        verified: 2,
        inferred: 1,
        unverified: 1,
      })
    );
    expect(splitHtml).toContain("Tested");
    expect(splitHtml).toContain("From Work");
    expect(splitHtml).toContain("Unverified");

    const sourceHtml = renderToStaticMarkup(
      React.createElement(EvidenceSourceBreakdown, {
        repos: 2,
        projects: 3,
        certificates: 1,
        resumes: 1,
      })
    );
    expect(sourceHtml).toContain("GitHub Repos");
    expect(sourceHtml).toContain("Certificates");

    const ringHtml = renderToStaticMarkup(
      React.createElement(ReadinessRing, { value: 86, label: "Role Match" })
    );
    expect(ringHtml).toContain("Role Match");

    const radarHtml = renderToStaticMarkup(
      React.createElement(SkillRadarChart, {
        domains: POPULATED_TWIN_SNAPSHOT.domains,
        growthSeries: POPULATED_TWIN_SNAPSHOT.growthSeries,
      })
    );
    expect(radarHtml).toContain("Skill Radar");
    expect(radarHtml).toContain("Growth Trend");
  });

  it("renders redesigned DashboardOverview with KPI bento and honest empty onboarding fallback", () => {
    const populated = renderToStaticMarkup(
      React.createElement(DashboardOverview, {
        initialSnapshot: POPULATED_TWIN_SNAPSHOT,
      })
    );
    expect(populated).toContain("Welcome back, Elena Vance");
    expect(populated).toContain("Target Role Alignment");
    expect(populated).toContain("Readiness Gauge");
    expect(populated).toContain("@elenavance");

    const empty = renderToStaticMarkup(
      React.createElement(DashboardOverview, {
        initialSnapshot: EMPTY_TWIN_SNAPSHOT,
      })
    );
    expect(empty).toContain("Your Digital Twin has no tracked skills yet");
    expect(empty).toContain("/onboarding");
  });

  it("renders redesigned DigitalTwinProfileView separating Tested vs From Work vs Pending Review proof", () => {
    const html = renderToStaticMarkup(
      React.createElement(DigitalTwinProfileView, {
        initialSnapshot: POPULATED_TWIN_SNAPSHOT,
      })
    );
    expect(html).toContain("Public Profile Enabled");
    expect(html).toContain("Skills &amp; Evidence Provenance");
    expect(html).toContain("raft-kv-store");
    expect(html).toContain("Pending Review");
    expect(html).toContain("Twin Activity Timeline");
  });

  it("renders redesigned CareerAnalyticsView with genuine DSA telemetry and accurate pass rate formatting", () => {
    const html = renderToStaticMarkup(
      React.createElement(CareerAnalyticsView, {
        initialData: ANALYTICS_SNAPSHOT,
        dsaProgress: DSA_PROGRESS,
      })
    );
    expect(html).toContain("Coding Arena &amp; DSA Telemetry");
    expect(html).toContain("1,080 Runnable Problems");
    expect(html).toContain("76%");
    expect(html).not.toContain("7600%");
    expect(html).toContain("How scores are calculated");
  });

  it("renders migrated CareerRoadmapView using Motion instead of GSAP", () => {
    const html = renderToStaticMarkup(
      React.createElement(CareerRoadmapView, {
        initialData: ROADMAP_SNAPSHOT,
      })
    );
    expect(html).toContain("Learning Plan");
    expect(html).toContain("Infrastructure as Code Foundations");
    expect(html).toContain("Provision VPC &amp; ECS module");
  });

  it("renders refined Sidebar and TopBar navigation chrome", () => {
    const sidebarHtml = renderToStaticMarkup(
      React.createElement(Sidebar, {
        user: { name: "Elena", targetRole: "Backend", readinessScore: 86 },
        mobileOpen: false,
        collapsed: false,
        onCloseMobile: vi.fn(),
        onToggleCollapse: vi.fn(),
      })
    );
    expect(sidebarHtml).toContain("86% Ready");
    expect(sidebarHtml).toContain("Overview");

    const topBarHtml = renderToStaticMarkup(
      React.createElement(TopBar, {
        user: { name: "Elena" },
        notifications: [],
        onOpenMobile: vi.fn(),
      })
    );
    expect(topBarHtml).toContain("Jump to skills, assessments, or settings...");
  });
});
