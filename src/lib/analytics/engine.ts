import { db } from "@/lib/db";
import {
  CANONICAL_DOMAINS,
  computeDomainMetrics,
  type CanonicalDomain,
  type GrowthPoint,
  type TwinSkillInput,
} from "@/lib/twin/engine";

export interface AssessmentModeMetric {
  id: "coding" | "workplace" | "interview" | "evidence";
  label: string;
  weightPercent: number;
  runs: number;
  averageScore: number;
  hasData: boolean;
  statusLabel: string;
  href: string;
}

export interface DomainBenchmarkPoint {
  domain: CanonicalDomain;
  shortLabel: string;
  userScore: number;
  p75Benchmark: number;
  gap: number;
  skillCount: number;
  verifiedCount: number;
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
  title: string;
  modality: "Coding Arena" | "Workplace Task" | "AI Interview" | "Evidence";
  status: string;
  scoreLabel: string;
  scoreValue: number | null;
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

export interface CareerAnalyticsSnapshot {
  generatedAt: string;
  user: {
    id: string;
    name: string;
    targetRole: string;
  };
  summary: {
    overallScore: number;
    readinessScore: number;
    totalCompletedAssessments: number;
    verifiedSkillsCount: number;
    totalSkillsCount: number;
    strongestDomain: string | null;
    weakestDomain: string | null;
  };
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

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getRoleP75Baseline(targetRole: string, domain: CanonicalDomain): number {
  const lower = targetRole.toLowerCase();
  const isStaff = /\b(staff|principal|architect|lead)\b/.test(lower);
  const isJunior = /\b(junior|entry|intern|associate)\b/.test(lower);
  const offset = isStaff ? 6 : isJunior ? -8 : 0;

  const baseByDomain: Record<CanonicalDomain, number> = {
    Frontend: 78,
    Backend: 82,
    Systems: 80,
    "Cloud & DevOps": 76,
    "AI & Data": 74,
    Architecture: 80,
  };

  return clampScore(baseByDomain[domain] + offset);
}

export function buildTrajectorySeries(
  events: Array<{ createdAt: string; scoreDelta: number | null }>,
  currentScore: number,
  granularity: "weekly" | "monthly"
): GrowthPoint[] {
  if (events.length === 0) {
    return [{ label: "Current", score: clampScore(currentScore), delta: 0 }];
  }

  const ordered = [...events].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const buckets = new Map<
    string,
    { label: string; deltaSum: number; sortMs: number }
  >();

  for (const evt of ordered) {
    const dt = new Date(evt.createdAt);
    let key: string;
    let label: string;

    if (granularity === "monthly") {
      key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
      label = dt.toLocaleDateString("en-US", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      });
    } else {
      // Bucket by UTC day/week window cleanly
      const dayOfWeek = dt.getUTCDay();
      const weekStart = new Date(dt);
      weekStart.setUTCDate(dt.getUTCDate() - dayOfWeek);
      key = weekStart.toISOString().slice(0, 10);
      label = weekStart.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
    }

    const existing = buckets.get(key);
    const delta = typeof evt.scoreDelta === "number" ? evt.scoreDelta : 0;
    if (existing) {
      existing.deltaSum += delta;
    } else {
      buckets.set(key, {
        label,
        deltaSum: delta,
        sortMs: dt.getTime(),
      });
    }
  }

  const seriesBuckets = Array.from(buckets.values())
    .sort((a, b) => a.sortMs - b.sortMs)
    .slice(-8);

  const totalPositiveDelta = seriesBuckets.reduce(
    (sum, item) => sum + (item.deltaSum > 0 ? item.deltaSum : 0),
    0
  );
  let running = Math.max(0, clampScore(currentScore - totalPositiveDelta));

  return seriesBuckets.map((bucket, idx) => {
    const roundedDelta = Math.round(bucket.deltaSum);
    if (idx === seriesBuckets.length - 1) {
      running = clampScore(currentScore);
    } else {
      running = clampScore(running + (roundedDelta > 0 ? roundedDelta : 0));
    }
    return {
      label: bucket.label,
      score: running,
      delta: roundedDelta,
    };
  });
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
        take: 40,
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
        take: 25,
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
        take: 40,
        select: {
          id: true,
          type: true,
          title: true,
          verified: true,
          createdAt: true,
        },
      },
      activityEvents: {
        orderBy: { createdAt: "asc" },
        take: 80,
        select: {
          id: true,
          kind: true,
          title: true,
          description: true,
          scoreDelta: true,
          createdAt: true,
        },
      },
    },
  });

  if (!user) return null;

  const targetRole = user.targetRole || "Senior Full-Stack Engineer";
  const activeTwin = user.digitalTwins[0];
  const overallScore = activeTwin?.overallScore ?? 0;
  const readinessScore = activeTwin?.readinessScore ?? 0;

  const mappedSkills: TwinSkillInput[] = (activeTwin?.skills ?? []).map(
    (ts) => ({
      id: ts.id,
      name: ts.skill.name,
      slug: ts.skill.slug,
      domain: ts.skill.domain,
      score: ts.score,
      targetBenchmark: ts.targetBenchmark,
      verificationStatus: ts.verificationStatus,
      confidence: ts.confidence,
      artifacts: ts.evidenceLinks.map((l) => l.artifact),
    })
  );

  const computedDomains = computeDomainMetrics(mappedSkills);
  const domainBenchmarks: DomainBenchmarkPoint[] = computedDomains.map((d) => {
    const p75 =
      d.skillCount > 0 ? d.benchmark : getRoleP75Baseline(targetRole, d.domain);
    return {
      domain: d.domain,
      shortLabel: d.shortLabel,
      userScore: d.score,
      p75Benchmark: p75,
      gap: d.score - p75,
      skillCount: d.skillCount,
      verifiedCount: d.verifiedCount,
    };
  });

  const codingSubs = user.submissions.filter(
    (s) => s.challenge.kind === "coding"
  );
  const workplaceSubs = user.submissions.filter(
    (s) => s.challenge.kind === "workplace"
  );
  const completedInterviews = user.interviewSessions.filter(
    (i) => i.status === "completed" && typeof i.overallScore === "number"
  );
  const evidenceCount = user.evidenceArtifacts.length;
  const verifiedEvidenceCount = user.evidenceArtifacts.filter(
    (a) => a.verified
  ).length;

  const codingAvg = codingSubs.length
    ? clampScore(
        codingSubs.reduce(
          (sum, s) =>
            sum +
            (typeof s.codeQualityScore === "number"
              ? s.codeQualityScore
              : s.totalCount > 0
                ? (s.passedCount / s.totalCount) * 100
                : 0),
          0
        ) / codingSubs.length
      )
    : 0;

  const workplaceAvg = workplaceSubs.length
    ? clampScore(
        workplaceSubs.reduce(
          (sum, s) => sum + (s.codeQualityScore ?? 0),
          0
        ) / workplaceSubs.length
      )
    : 0;

  const interviewAvg = completedInterviews.length
    ? clampScore(
        completedInterviews.reduce(
          (sum, i) => sum + (i.overallScore ?? 0),
          0
        ) / completedInterviews.length
      )
    : 0;

  const evidenceScore =
    evidenceCount > 0
      ? clampScore((verifiedEvidenceCount / evidenceCount) * 40 + 55)
      : 0;

  const assessmentModes: AssessmentModeMetric[] = [
    {
      id: "coding",
      label: "Coding Arena",
      weightPercent: 35,
      runs: codingSubs.length,
      averageScore: codingAvg,
      hasData: codingSubs.length > 0,
      statusLabel:
        codingSubs.length > 0
          ? `${codingSubs.length} benchmark${codingSubs.length === 1 ? "" : "s"}`
          : "No runs yet",
      href: "/arena",
    },
    {
      id: "workplace",
      label: "Workplace Tasks",
      weightPercent: 25,
      runs: workplaceSubs.length,
      averageScore: workplaceAvg,
      hasData: workplaceSubs.length > 0,
      statusLabel:
        workplaceSubs.length > 0
          ? `${workplaceSubs.length} simulation${workplaceSubs.length === 1 ? "" : "s"}`
          : "No runs yet",
      href: "/assessments",
    },
    {
      id: "interview",
      label: "AI Interview",
      weightPercent: 25,
      runs: completedInterviews.length,
      averageScore: interviewAvg,
      hasData: completedInterviews.length > 0,
      statusLabel:
        completedInterviews.length > 0
          ? `${completedInterviews.length} graded session${completedInterviews.length === 1 ? "" : "s"}`
          : "No sessions yet",
      href: "/interview",
    },
    {
      id: "evidence",
      label: "Evidence Audits",
      weightPercent: 15,
      runs: evidenceCount,
      averageScore: evidenceScore,
      hasData: evidenceCount > 0,
      statusLabel:
        evidenceCount > 0
          ? `${verifiedEvidenceCount}/${evidenceCount} verified`
          : "No artifacts yet",
      href: "/onboarding",
    },
  ];

  const skillCompetencies: AnalyticsSkillEntry[] = mappedSkills
    .map((s) => ({
      id: s.id,
      name: s.name,
      domain: s.domain,
      score: s.score,
      targetBenchmark: s.targetBenchmark,
      gap: s.score - s.targetBenchmark,
      verificationStatus: s.verificationStatus,
    }))
    .sort((a, b) => b.score - a.score);

  const coreStrengths = skillCompetencies
    .filter((s) => s.score >= 60)
    .slice(0, 4);

  const growthAreas = [...skillCompetencies]
    .filter((s) => s.score < s.targetBenchmark)
    .sort((a, b) => a.gap - b.gap)
    .slice(0, 4);

  const historicalLog: AnalyticsHistoryRow[] = [
    ...user.submissions.map((sub) => {
      const scoreValue =
        typeof sub.codeQualityScore === "number"
          ? sub.codeQualityScore
          : sub.totalCount > 0
            ? clampScore((sub.passedCount / sub.totalCount) * 100)
            : null;
      const isWorkplace = sub.challenge.kind === "workplace";
      return {
        id: sub.id,
        title: sub.challenge.title,
        modality: isWorkplace
          ? ("Workplace Task" as const)
          : ("Coding Arena" as const),
        status: sub.status === "passed" ? "Passed" : "Reviewed",
        scoreLabel: scoreValue !== null ? `${scoreValue}/100` : "Recorded",
        scoreValue,
        createdAt: sub.createdAt.toISOString(),
        href: isWorkplace ? "/assessments" : "/arena",
      };
    }),
    ...user.interviewSessions.map((intv) => ({
      id: intv.id,
      title: `${intv.category} (${intv.difficulty})`,
      modality: "AI Interview" as const,
      status: intv.status === "completed" ? "Graded" : "In Progress",
      scoreLabel:
        typeof intv.overallScore === "number"
          ? `${intv.overallScore}/100`
          : "Pending",
      scoreValue: intv.overallScore,
      createdAt: intv.createdAt.toISOString(),
      href: "/interview",
    })),
    ...user.evidenceArtifacts.slice(0, 10).map((art) => ({
      id: art.id,
      title: art.title,
      modality: "Evidence" as const,
      status: art.verified ? "Verified" : "Ingested",
      scoreLabel: art.type.replace("_", " "),
      scoreValue: null,
      createdAt: art.createdAt.toISOString(),
      href: "/twin",
    })),
  ]
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 15);

  const recommendations: AnalyticsRecommendation[] = [];
  if (codingSubs.length === 0) {
    recommendations.push({
      id: "rec-coding",
      title: "Establish Sandboxed Coding Baseline",
      rationale:
        "Complete a Coding Arena challenge to contribute 35% weighted verified performance telemetry.",
      impactLabel: "+35% Mode Weight",
      href: "/arena",
    });
  }
  if (workplaceSubs.length === 0) {
    recommendations.push({
      id: "rec-workplace",
      title: "Complete a Workplace Incident Simulation",
      rationale:
        "Document architecture diagnosis and rollout trade-offs under production incident constraints.",
      impactLabel: "+25% Mode Weight",
      href: "/assessments",
    });
  }
  if (completedInterviews.length === 0) {
    recommendations.push({
      id: "rec-interview",
      title: "Run an Adaptive AI Technical Interview",
      rationale:
        "Complete a multi-turn Aria session to calibrate Technical Accuracy and Communication scores.",
      impactLabel: "+25% Mode Weight",
      href: "/interview",
    });
  }
  if (growthAreas[0]) {
    recommendations.push({
      id: `rec-gap-${growthAreas[0].id}`,
      title: `Close ${growthAreas[0].name} Benchmark Gap`,
      rationale: `Currently ${growthAreas[0].score}/100 vs ${growthAreas[0].targetBenchmark}/100 target for ${targetRole}.`,
      impactLabel: `${growthAreas[0].gap} pts vs P75`,
      href: "/assessments",
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      id: "rec-roadmap",
      title: "Advance Target Role Milestones",
      rationale: `All assessment modalities have telemetry recorded; review your Digital Twin & Learning Roadmap to sustain P75+ readiness.`,
      impactLabel: `${readinessScore}% Readiness`,
      href: "/twin",
    });
  }

  const populatedDomains = domainBenchmarks.filter((d) => d.skillCount > 0);
  const strongestDomain =
    [...populatedDomains].sort((a, b) => b.userScore - a.userScore)[0]
      ?.domain ?? null;
  const weakestDomain =
    [...populatedDomains].sort((a, b) => a.gap - b.gap)[0]?.domain ?? null;

  const eventInputs = user.activityEvents.map((e) => ({
    createdAt: e.createdAt.toISOString(),
    scoreDelta: e.scoreDelta,
  }));

  // Ensure CANONICAL_DOMAINS import stays grounded
  void CANONICAL_DOMAINS;

  return {
    generatedAt: new Date().toISOString(),
    user: {
      id: user.id,
      name: user.name?.trim() || "Capabl Member",
      targetRole,
    },
    summary: {
      overallScore,
      readinessScore,
      totalCompletedAssessments:
        codingSubs.length + workplaceSubs.length + completedInterviews.length,
      verifiedSkillsCount: mappedSkills.filter(
        (s) => s.verificationStatus === "Verified"
      ).length,
      totalSkillsCount: mappedSkills.length,
      strongestDomain,
      weakestDomain,
    },
    weeklyGrowth: buildTrajectorySeries(eventInputs, overallScore, "weekly"),
    monthlyGrowth: buildTrajectorySeries(eventInputs, overallScore, "monthly"),
    assessmentModes,
    domainBenchmarks,
    skillCompetencies,
    coreStrengths,
    growthAreas,
    historicalLog,
    recommendations: recommendations.slice(0, 4),
  };
}
