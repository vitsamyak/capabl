import "server-only";
import { db } from "@/lib/db";
import {
  CANONICAL_DOMAINS,
  computeDomainMetrics,
  deriveRecommendedActions,
  type CanonicalDomain,
  type GrowthPoint,
  type TwinSkillInput,
} from "@/lib/twin/engine";

export interface AssessmentModeMetric {
  id: "coding" | "workplace" | "interview" | "evidence";
  label: string;
  runs: number;
  averageScore: number;
  hasData: boolean;
  formulaNote: string;
  statusLabel: string;
  href: string;
}

export interface DomainBenchmarkPoint {
  domain: CanonicalDomain;
  shortLabel: string;
  userScore: number;
  targetGoal: number;
  skillCount: number;
}

export interface AnalyticsSkillEntry {
  id: string;
  name: string;
  domain: string;
  score: number;
  targetBenchmark: number;
  gap: number;
  verificationStatus: string;
}

export interface AnalyticsHistoryRow {
  id: string;
  modality: "Coding" | "Workplace" | "AI Interview" | "Evidence" | "Roadmap";
  title: string;
  scoreLabel: string;
  status: string;
  createdAt: string;
  href: string;
}

export interface AnalyticsRecommendation {
  id: string;
  title: string;
  rationale: string;
  impactLabel: string;
  href: string;
}

export interface MethodologyNote {
  metric: string;
  formula: string;
}

export interface CareerAnalyticsSnapshot {
  user: {
    id: string;
    name: string;
    targetRole: string;
  };
  summary: {
    overallScore: number;
    readinessScore: number;
    strongestDomain: string | null;
    weakestDomain: string | null;
    totalCompletedAssessments: number;
    verifiedSkillsCount: number;
    totalSkillsCount: number;
    completedRoadmapTasks: number;
    totalRoadmapTasks: number;
  };
  methodologyNotes: MethodologyNote[];
  weeklyGrowth: GrowthPoint[];
  monthlyGrowth: GrowthPoint[];
  assessmentModes: AssessmentModeMetric[];
  domainBenchmarks: DomainBenchmarkPoint[];
  skillCompetencies: AnalyticsSkillEntry[];
  coreStrengths: AnalyticsSkillEntry[];
  growthAreas: AnalyticsSkillEntry[];
  historicalLog: AnalyticsHistoryRow[];
  recommendations: AnalyticsRecommendation[];
}

export function buildTrajectorySeries(
  events: Array<{
    kind: string;
    scoreDelta: number | null;
    createdAt: Date | string;
  }>,
  currentScore: number,
  granularity: "weekly" | "monthly"
): GrowthPoint[] {
  if (events.length < 2) {
    return [];
  }

  const ordered = [...events].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  // Back-calculate chronologically from actual persisted scoreDelta values (preserving negative deltas!).
  const totalDelta = ordered.reduce((sum, evt) => sum + (evt.scoreDelta ?? 0), 0);
  let running = Math.max(0, Math.min(100, currentScore - totalDelta));

  const points: GrowthPoint[] = ordered.map((evt) => {
    const delta = evt.scoreDelta ?? 0;
    running = Math.max(0, Math.min(100, running + delta));
    const dt = new Date(evt.createdAt);
    const label =
      granularity === "monthly"
        ? dt.toLocaleDateString("en-US", { month: "short", year: "2-digit" })
        : dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return {
      label,
      score: running,
      delta,
    };
  });

  if (points.length > 0) {
    points[points.length - 1] = {
      ...points[points.length - 1],
      score: Math.max(0, Math.min(100, currentScore)),
    };
  }

  return points.slice(-12);
}

export async function buildCareerAnalytics(
  userId: string
): Promise<CareerAnalyticsSnapshot | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      targetRole: true,
      digitalTwins: {
        where: { status: "active" },
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: {
          overallScore: true,
          readinessScore: true,
          skills: {
            orderBy: { score: "desc" },
            select: {
              id: true,
              score: true,
              targetBenchmark: true,
              verificationStatus: true,
              confidence: true,
              skill: {
                select: { id: true, name: true, slug: true, domain: true },
              },
              evidenceLinks: {
                select: {
                  artifact: {
                    select: {
                      id: true,
                      type: true,
                      title: true,
                      subtitle: true,
                      sourceUrl: true,
                      verified: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
      submissions: {
        orderBy: { createdAt: "desc" },
        take: 30,
        select: {
          id: true,
          language: true,
          passedCount: true,
          totalCount: true,
          codeQualityScore: true,
          status: true,
          createdAt: true,
          challenge: {
            select: { title: true, kind: true },
          },
        },
      },
      interviewSessions: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          category: true,
          difficulty: true,
          overallScore: true,
          status: true,
          createdAt: true,
        },
      },
      evidenceArtifacts: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          type: true,
          title: true,
          verified: true,
          createdAt: true,
        },
      },
      activityEvents: {
        orderBy: { createdAt: "desc" },
        take: 24,
        select: {
          id: true,
          kind: true,
          title: true,
          scoreDelta: true,
          createdAt: true,
        },
      },
      roadmaps: {
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: {
          milestones: {
            select: {
              id: true,
              title: true,
              tasks: {
                select: { id: true, completed: true },
              },
            },
          },
        },
      },
    },
  });

  if (!user) return null;

  const dsaProblemSubs =
    typeof db.problemSubmission?.findMany === "function"
      ? await db.problemSubmission.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 30,
          select: {
            id: true,
            language: true,
            passedCount: true,
            totalCount: true,
            passRate: true,
            codeQualityScore: true,
            status: true,
            createdAt: true,
            problem: { select: { title: true, difficulty: true, slug: true } },
          },
        })
      : [];

  const targetRole = user.targetRole || "Senior Full-Stack Engineer";
  const activeTwin = user.digitalTwins[0] ?? null;

  const twinSkills: TwinSkillInput[] = (activeTwin?.skills ?? []).map((ts) => ({
    id: ts.id,
    name: ts.skill.name,
    slug: ts.skill.slug,
    domain: ts.skill.domain,
    score: ts.score,
    targetBenchmark: ts.targetBenchmark,
    verificationStatus: ts.verificationStatus,
    confidence: ts.confidence,
    artifacts: ts.evidenceLinks.map((l) => l.artifact),
  }));

  const codingSubs = user.submissions.filter(
    (s) => s.challenge.kind === "coding"
  );
  const workplaceSubs = user.submissions.filter(
    (s) => s.challenge.kind === "workplace"
  );
  const completedInterviews = user.interviewSessions.filter(
    (i) => i.status === "completed" && typeof i.overallScore === "number"
  );

  // Average Coding Arena score across legacy challenges and DSA ProblemSubmissions (real test ratios/AI scores).
  const combinedCodingRuns = [
    ...codingSubs.map((sub) =>
      sub.codeQualityScore ??
      (sub.totalCount > 0 ? Math.round((sub.passedCount / sub.totalCount) * 100) : 0)
    ),
    ...dsaProblemSubs.map((sub) =>
      sub.codeQualityScore ?? Math.round(sub.passRate * 100)
    ),
  ];
  const codingAvg = combinedCodingRuns.length
    ? Math.round(
        combinedCodingRuns.reduce((sum, score) => sum + score, 0) /
          combinedCodingRuns.length
      )
    : 0;

  const scoredWorkplace = workplaceSubs.filter(
    (s) => typeof s.codeQualityScore === "number"
  );
  const workplaceAvg = scoredWorkplace.length
    ? Math.round(
        scoredWorkplace.reduce((sum, s) => sum + (s.codeQualityScore ?? 0), 0) /
          scoredWorkplace.length
      )
    : 0;

  const interviewAvg = completedInterviews.length
    ? Math.round(
        completedInterviews.reduce((sum, s) => sum + (s.overallScore ?? 0), 0) /
          completedInterviews.length
      )
    : 0;

  // Evidence verification ratio: real fraction of uploaded items linked/verified (0-100, zero 55+ floor!).
  const verifiedOrAiBackedCount = user.evidenceArtifacts.filter(
    (a) => a.verified
  ).length;
  const linkedEvidenceSkillCount = twinSkills.filter(
    (s) => s.artifacts.length > 0
  ).length;
  const evidenceAvg =
    user.evidenceArtifacts.length > 0
      ? Math.round(
          (Math.max(verifiedOrAiBackedCount, Math.min(user.evidenceArtifacts.length, linkedEvidenceSkillCount)) /
            user.evidenceArtifacts.length) *
            100
        )
      : 0;

  const roadmapMilestones = user.roadmaps?.[0]?.milestones ?? [];
  const totalRoadmapTasks = roadmapMilestones.reduce(
    (sum, m) => sum + m.tasks.length,
    0
  );
  const completedRoadmapTasks = roadmapMilestones.reduce(
    (sum, m) => sum + m.tasks.filter((t) => t.completed).length,
    0
  );

  const assessmentModes: AssessmentModeMetric[] = [
    {
      id: "coding",
      label: "Coding Challenges",
      runs: combinedCodingRuns.length,
      averageScore: codingAvg,
      hasData: combinedCodingRuns.length > 0,
      formulaNote: "Average of test pass rates and AI code-quality reviews.",
      statusLabel:
        combinedCodingRuns.length > 0
          ? `${combinedCodingRuns.length} submission(s)`
          : "No coding submissions yet",
      href: "/arena",
    },
    {
      id: "workplace",
      label: "Work Scenarios",
      runs: workplaceSubs.length,
      averageScore: workplaceAvg,
      hasData: scoredWorkplace.length > 0,
      formulaNote: "Average score across graded engineering scenario rubrics.",
      statusLabel:
        workplaceSubs.length > 0
          ? `${workplaceSubs.length} scenario(s)`
          : "No scenarios completed yet",
      href: "/assessments",
    },
    {
      id: "interview",
      label: "AI Interviews",
      runs: completedInterviews.length,
      averageScore: interviewAvg,
      hasData: completedInterviews.length > 0,
      formulaNote: "Average overall rating across finished mock interviews.",
      statusLabel:
        completedInterviews.length > 0
          ? `${completedInterviews.length} finished`
          : "No interviews completed yet",
      href: "/interview",
    },
    {
      id: "evidence",
      label: "Verified Work Files",
      runs: user.evidenceArtifacts.length,
      averageScore: evidenceAvg,
      hasData: user.evidenceArtifacts.length > 0,
      formulaNote: "Share of your uploaded resumes, repos, or projects verified by skills or checks.",
      statusLabel:
        user.evidenceArtifacts.length > 0
          ? `${user.evidenceArtifacts.length} file(s)/repo(s)`
          : "No work uploaded yet",
      href: "/onboarding",
    },
  ];

  const domainMetrics = computeDomainMetrics(twinSkills);
  const domainBenchmarks: DomainBenchmarkPoint[] = CANONICAL_DOMAINS.map(
    (domain) => {
      const m = domainMetrics.find((d) => d.domain === domain);
      return {
        domain,
        shortLabel: m?.shortLabel ?? domain,
        userScore: m?.score ?? 0,
        targetGoal: m?.benchmark ?? 80,
        skillCount: m?.skillCount ?? 0,
      };
    }
  );

  const skillCompetencies: AnalyticsSkillEntry[] = twinSkills.map((ts) => ({
    id: ts.id,
    name: ts.name,
    domain: ts.domain,
    score: ts.score,
    targetBenchmark: ts.targetBenchmark,
    gap: Math.max(0, ts.targetBenchmark - ts.score),
    verificationStatus: ts.verificationStatus,
  }));

  const coreStrengths = skillCompetencies
    .filter((s) => s.score >= 60)
    .slice(0, 6);
  const growthAreas = skillCompetencies
    .filter((s) => s.score < s.targetBenchmark)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 6);

  const populatedDomains = domainMetrics.filter((d) => d.skillCount > 0);
  const strongestDomain =
    populatedDomains.length > 0
      ? [...populatedDomains].sort((a, b) => b.score - a.score)[0]?.domain ?? null
      : null;
  const weakestDomain =
    populatedDomains.length > 0
      ? [...populatedDomains].sort((a, b) => a.score - b.score)[0]?.domain ?? null
      : null;

  const historicalLog: AnalyticsHistoryRow[] = [
    ...user.submissions.map((sub) => ({
      id: sub.id,
      modality: (sub.challenge.kind === "coding"
        ? "Coding"
        : "Workplace") as AnalyticsHistoryRow["modality"],
      title: sub.challenge.title,
      scoreLabel:
        typeof sub.codeQualityScore === "number"
          ? `${sub.codeQualityScore}/100`
          : `${sub.passedCount}/${sub.totalCount} tests`,
      status: sub.status === "passed" ? "Passed" : "Submitted",
      createdAt: sub.createdAt.toISOString(),
      href: sub.challenge.kind === "coding" ? "/arena" : "/assessments",
    })),
    ...dsaProblemSubs.map((sub) => ({
      id: sub.id,
      modality: "Coding" as const,
      title: `${sub.problem.title} (${sub.problem.difficulty})`,
      scoreLabel:
        typeof sub.codeQualityScore === "number"
          ? `${sub.codeQualityScore}/100`
          : `${sub.passedCount}/${sub.totalCount} tests`,
      status: sub.status === "passed" ? "Passed" : "Submitted",
      createdAt: sub.createdAt.toISOString(),
      href: `/arena?problem=${sub.problem.slug}`,
    })),
    ...user.interviewSessions.map((intv) => ({
      id: intv.id,
      modality: "AI Interview" as const,
      title: `${intv.category} (${intv.difficulty})`,
      scoreLabel:
        typeof intv.overallScore === "number"
          ? `${intv.overallScore}/100`
          : "In Progress",
      status: intv.status === "completed" ? "Graded" : "Active",
      createdAt: intv.createdAt.toISOString(),
      href: "/interview",
    })),
    ...user.evidenceArtifacts.map((art) => ({
      id: art.id,
      modality: "Evidence" as const,
      title: art.title,
      scoreLabel: art.verified ? "Verified" : "Attached",
      status: art.type.replace(/_/g, " "),
      createdAt: art.createdAt.toISOString(),
      href: "/twin",
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 24);

  const twinActions = deriveRecommendedActions({
    onboardingCompleted: twinSkills.length > 0,
    artifactsCount: user.evidenceArtifacts.length,
    skills: twinSkills,
    submissionsCount: user.submissions.length,
    interviewsCount: user.interviewSessions.length,
  });

  const recommendations: AnalyticsRecommendation[] = twinActions.map((act) => ({
    id: act.id,
    title: act.title,
    rationale: act.meta,
    impactLabel:
      act.kind === "arena"
        ? "Adds tested coding proof"
        : act.kind === "interview"
          ? "Tests spoken explanations"
          : "Updates skill profile",
    href: act.href,
  }));

  const overallScore = activeTwin?.overallScore ?? 0;

  return {
    user: {
      id: user.id,
      name: user.name?.trim() || "Capabl Member",
      targetRole,
    },
    summary: {
      overallScore,
      readinessScore: activeTwin?.readinessScore ?? 0,
      strongestDomain,
      weakestDomain,
      totalCompletedAssessments:
        codingSubs.length + workplaceSubs.length + completedInterviews.length,
      verifiedSkillsCount: twinSkills.filter(
        (s) => s.verificationStatus === "Verified"
      ).length,
      totalSkillsCount: twinSkills.length,
      completedRoadmapTasks,
      totalRoadmapTasks,
    },
    methodologyNotes: [
      {
        metric: "Overall Skill Score (0–100)",
        formula:
          "Average of your tracked skill scores plus up to +4 points based on the share of tested skills.",
      },
      {
        metric: "Job Readiness (%)",
        formula:
          "Overall Skill Score plus up to +12 proof points from uploaded work files, completed tests, and mock interviews.",
      },
      {
        metric: "Progress Timeline",
        formula:
          "Plots actual score changes saved from your submissions, interviews, and milestones—no estimates are added when activity is empty.",
      },
    ],
    weeklyGrowth: buildTrajectorySeries(
      user.activityEvents,
      overallScore,
      "weekly"
    ),
    monthlyGrowth: buildTrajectorySeries(
      user.activityEvents,
      overallScore,
      "monthly"
    ),
    assessmentModes,
    domainBenchmarks,
    skillCompetencies,
    coreStrengths,
    growthAreas,
    historicalLog,
    recommendations,
  };
}
