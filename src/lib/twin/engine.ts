import "server-only";
import { db } from "@/lib/db";

export const CANONICAL_DOMAINS = [
  "Frontend",
  "Backend",
  "Systems",
  "Cloud & DevOps",
  "AI & Data",
  "Architecture",
] as const;

export type CanonicalDomain = (typeof CANONICAL_DOMAINS)[number];

const DOMAIN_SHORT_LABELS: Record<CanonicalDomain, string> = {
  Frontend: "Frontend",
  Backend: "Backend",
  Systems: "Systems",
  "Cloud & DevOps": "Cloud",
  "AI & Data": "AI & Data",
  Architecture: "Architecture",
};

export interface TwinSkillInput {
  id: string;
  name: string;
  slug: string;
  domain: string;
  score: number;
  targetBenchmark: number;
  verificationStatus: string;
  confidence: number;
  rationale?: string | null;
  sourceKind?: string | null;
  aiProvider?: string | null;
  aiModel?: string | null;
  artifacts: Array<{
    id: string;
    type: string;
    title: string;
    subtitle: string | null;
    sourceUrl: string | null;
    verified: boolean;
  }>;
}

export interface ScoreCalculationBreakdown {
  baseSkillAverage: number;
  verifiedShareBonus: number;
  proofEvidenceBonus: number;
  totalSkills: number;
  verifiedSkills: number;
  steps: string[];
}

export interface DomainMetric {
  domain: CanonicalDomain;
  shortLabel: string;
  score: number;
  benchmark: number;
  skillCount: number;
  verifiedCount: number;
}

export interface GrowthPoint {
  label: string;
  score: number;
  delta: number;
}

export interface RecommendedAction {
  id: string;
  title: string;
  meta: string;
  href: string;
  kind: "onboarding" | "assessment" | "arena" | "interview";
}

export interface ActivityFeedItem {
  id: string;
  kind: string;
  title: string;
  description: string | null;
  scoreDelta: number | null;
  createdAt: string;
}

export interface EvaluationHistoryItem {
  id: string;
  title: string;
  category: "Evidence" | "Technical" | "Interview";
  status: string;
  scoreLabel: string;
  createdAt: string;
}

export interface TwinArtifactSummary {
  id: string;
  type: string;
  title: string;
  subtitle: string | null;
  sourceUrl: string | null;
  verified: boolean;
  techStack: string[];
  summary?: string | null;
  createdAt: string;
}

export interface TwinDashboardSnapshot {
  user: {
    id: string;
    name: string;
    targetRole: string;
    headline: string | null;
    publicHandle: string | null;
    isPublic: boolean;
    onboardingCompleted: boolean;
    onboardingStep: number;
    githubUsername: string | null;
    resumeFileName: string | null;
  };
  twin: {
    id: string | null;
    version: string;
    overallScore: number;
    readinessScore: number;
    status: string;
    aiStatus?: string | null;
    aiProvider?: string | null;
    aiModel?: string | null;
    scoreBreakdown?: ScoreCalculationBreakdown | null;
    lastSyncedAt: string | null;
  };
  counts: {
    skillsCount: number;
    verifiedSkillsCount: number;
    evidenceCount: number;
    projectsCount: number;
    certificatesCount: number;
    reposCount: number;
    assessmentsCount: number;
    interviewsCount: number;
    milestoneTotal: number;
    milestoneCompleted: number;
  };
  domains: DomainMetric[];
  skills: TwinSkillInput[];
  artifacts: TwinArtifactSummary[];
  recommendedActions: RecommendedAction[];
  recentEvaluations: EvaluationHistoryItem[];
  growthSeries: GrowthPoint[];
  activityFeed: ActivityFeedItem[];
  strengths: string[];
  weaknesses: string[];
}

export interface PublicTwinSnapshot {
  name: string;
  targetRole: string;
  headline: string | null;
  publicHandle: string;
  version: string;
  overallScore: number;
  readinessScore: number;
  lastSyncedAt: string;
  domains: DomainMetric[];
  skills: Array<{
    name: string;
    domain: string;
    score: number;
    verificationStatus: string;
    artifactTitles: string[];
  }>;
  artifacts: Array<{
    id: string;
    type: string;
    title: string;
    subtitle: string | null;
    sourceUrl: string | null;
    verified: boolean;
  }>;
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function computeDomainMetrics(skills: TwinSkillInput[]): DomainMetric[] {
  return CANONICAL_DOMAINS.map((domain) => {
    const matching = skills.filter((s) => s.domain === domain);
    const avg = matching.length
      ? clampScore(
          matching.reduce((sum, item) => sum + item.score, 0) / matching.length
        )
      : 0;
    const benchmark = matching.length
      ? clampScore(
          matching.reduce((sum, item) => sum + item.targetBenchmark, 0) /
            matching.length
        )
      : 80;

    return {
      domain,
      shortLabel: DOMAIN_SHORT_LABELS[domain],
      score: avg,
      benchmark,
      skillCount: matching.length,
      verifiedCount: matching.filter(
        (item) => item.verificationStatus === "Verified"
      ).length,
    };
  });
}

export function computeOverallAndReadiness(params: {
  skills: Array<{ score: number; verificationStatus: string }>;
  artifactsCount: number;
  submissionsCount: number;
  interviewsCount: number;
}): {
  overallScore: number;
  readinessScore: number;
  breakdown: ScoreCalculationBreakdown;
} {
  const { skills, artifactsCount, submissionsCount, interviewsCount } = params;
  if (skills.length === 0) {
    return {
      overallScore: 0,
      readinessScore: 0,
      breakdown: {
        baseSkillAverage: 0,
        verifiedShareBonus: 0,
        proofEvidenceBonus: 0,
        totalSkills: 0,
        verifiedSkills: 0,
        steps: [
          "No skills tracked yet. Add your work or take a test to compute your score.",
        ],
      },
    };
  }

  const baseAvg =
    skills.reduce((sum, item) => sum + item.score, 0) / skills.length;
  const verifiedSkills = skills.filter(
    (s) => s.verificationStatus === "Verified"
  ).length;
  const verifiedRatio = verifiedSkills / skills.length;
  const verifiedShareBonus = Number((verifiedRatio * 4).toFixed(1));

  const overallScore = clampScore(baseAvg + verifiedShareBonus);
  const proofBonusRaw = Math.min(
    12,
    artifactsCount * 1.5 + submissionsCount * 3 + interviewsCount * 3
  );
  const proofEvidenceBonus = Number(proofBonusRaw.toFixed(1));
  const readinessScore = clampScore(overallScore + proofEvidenceBonus);

  return {
    overallScore,
    readinessScore,
    breakdown: {
      baseSkillAverage: Math.round(baseAvg),
      verifiedShareBonus,
      proofEvidenceBonus,
      totalSkills: skills.length,
      verifiedSkills,
      steps: [
        `Average across ${skills.length} tracked skill(s): ${Math.round(baseAvg)}/100.`,
        `Tested skill verification bonus (${verifiedSkills}/${skills.length} tested): +${verifiedShareBonus} pts.`,
        `Supporting proof bonus (${artifactsCount} files/repos, ${submissionsCount} assessments, ${interviewsCount} interviews, capped at +12): +${proofEvidenceBonus} pts.`,
      ],
    },
  };
}

export function deriveRecommendedActions(params: {
  onboardingCompleted: boolean;
  artifactsCount: number;
  skills: TwinSkillInput[];
  submissionsCount: number;
  interviewsCount: number;
}): RecommendedAction[] {
  const actions: RecommendedAction[] = [];

  if (!params.onboardingCompleted || params.artifactsCount === 0) {
    actions.push({
      id: "action-onboarding",
      title: "Complete Evidence Ingestion",
      meta: "Onboarding • Resume, GitHub & Projects",
      href: "/onboarding",
      kind: "onboarding",
    });
  }

  const weakestUnverified = [...params.skills]
    .filter((s) => s.verificationStatus !== "Verified")
    .sort((a, b) => a.score - b.score)[0];

  if (weakestUnverified) {
    actions.push({
      id: `action-verify-${weakestUnverified.slug}`,
      title: `Verify ${weakestUnverified.name}`,
      meta: `${weakestUnverified.domain} • Baseline ${weakestUnverified.score}/100`,
      href: "/assessments",
      kind: "assessment",
    });
  }

  if (params.submissionsCount === 0) {
    actions.push({
      id: "action-arena",
      title: "Run Coding Arena Benchmark",
      meta: "Practical Assessment • Sandboxed",
      href: "/arena",
      kind: "arena",
    });
  }

  if (params.interviewsCount === 0) {
    actions.push({
      id: "action-interview",
      title: "System Design Mock Interview",
      meta: "AI Interview • Rubric Evaluation",
      href: "/interview",
      kind: "interview",
    });
  }

  return actions.slice(0, 3);
}

export function buildGrowthSeries(
  events: ActivityFeedItem[],
  currentScore: number
): GrowthPoint[] {
  if (events.length === 0) {
    return [];
  }

  const chronological = [...events].reverse().slice(-6);
  const totalDelta = chronological.reduce(
    (sum, e) => sum + (typeof e.scoreDelta === "number" ? e.scoreDelta : 0),
    0
  );
  let running = Math.max(0, currentScore - totalDelta);

  return chronological.map((evt, idx) => {
    const delta = typeof evt.scoreDelta === "number" ? Math.round(evt.scoreDelta) : 0;
    if (idx === chronological.length - 1) {
      running = currentScore;
    } else {
      running = clampScore(running + delta);
    }
    return {
      label: new Date(evt.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      score: running,
      delta,
    };
  });
}

function extractTechStackFromMeta(meta: unknown): string[] {
  if (!meta || typeof meta !== "object") return [];
  const obj = meta as Record<string, unknown>;
  const tags: string[] = [];
  if (typeof obj.language === "string") tags.push(obj.language);
  if (Array.isArray(obj.techStack)) {
    tags.push(...obj.techStack.filter((t): t is string => typeof t === "string"));
  }
  if (Array.isArray(obj.topics)) {
    tags.push(...obj.topics.filter((t): t is string => typeof t === "string"));
  }
  return Array.from(new Set(tags)).slice(0, 5);
}

function extractSummaryFromMeta(meta: unknown): string | null {
  if (!meta || typeof meta !== "object") return null;
  const obj = meta as Record<string, unknown>;
  if (typeof obj.summary === "string" && obj.summary.trim()) {
    return obj.summary.trim().slice(0, 300);
  }
  if (typeof obj.description === "string" && obj.description.trim()) {
    return obj.description.trim().slice(0, 300);
  }
  return null;
}

export async function buildTwinDashboardData(
  userId: string
): Promise<TwinDashboardSnapshot | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      targetRole: true,
      headline: true,
      publicHandle: true,
      isPublic: true,
      onboardingCompleted: true,
      onboardingStep: true,
      githubUsername: true,
      resumeFileName: true,
      digitalTwins: {
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: {
          id: true,
          version: true,
          targetRole: true,
          overallScore: true,
          readinessScore: true,
          status: true,
          aiStatus: true,
          aiProvider: true,
          aiModel: true,
          scoreBreakdown: true,
          lastSyncedAt: true,
          skills: {
            orderBy: { score: "desc" },
            select: {
              id: true,
              score: true,
              targetBenchmark: true,
              verificationStatus: true,
              confidence: true,
              rationale: true,
              sourceKind: true,
              aiProvider: true,
              aiModel: true,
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
      evidenceArtifacts: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          type: true,
          title: true,
          subtitle: true,
          sourceUrl: true,
          verified: true,
          metadata: true,
          createdAt: true,
        },
      },
      submissions: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          language: true,
          passedCount: true,
          totalCount: true,
          codeQualityScore: true,
          status: true,
          createdAt: true,
          challenge: { select: { title: true, kind: true } },
        },
      },
      interviewSessions: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          category: true,
          difficulty: true,
          overallScore: true,
          status: true,
          createdAt: true,
        },
      },
      activityEvents: {
        orderBy: { createdAt: "desc" },
        take: 12,
        select: {
          id: true,
          kind: true,
          title: true,
          description: true,
          scoreDelta: true,
          createdAt: true,
        },
      },
      roadmaps: {
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: {
          milestones: {
            select: { status: true },
          },
        },
      },
    },
  });

  if (!user) return null;

  const dsaProblemSubmissions =
    typeof db.problemSubmission?.findMany === "function"
      ? await db.problemSubmission.findMany({
          where: { userId, status: "passed" },
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            id: true,
            passedCount: true,
            totalCount: true,
            codeQualityScore: true,
            status: true,
            createdAt: true,
            problem: { select: { title: true, difficulty: true } },
          },
        })
      : [];

  const activeTwin = user.digitalTwins[0] ?? null;

  const mappedSkills: TwinSkillInput[] = (activeTwin?.skills ?? []).map((ts) => ({
    id: ts.id,
    name: ts.skill.name,
    slug: ts.skill.slug,
    domain: ts.skill.domain,
    score: ts.score,
    targetBenchmark: ts.targetBenchmark,
    verificationStatus: ts.verificationStatus,
    confidence: ts.confidence,
    rationale: ts.rationale,
    sourceKind: ts.sourceKind,
    aiProvider: ts.aiProvider,
    aiModel: ts.aiModel,
    artifacts: ts.evidenceLinks.map((link) => link.artifact),
  }));

  const mappedArtifacts: TwinArtifactSummary[] = user.evidenceArtifacts.map(
    (art) => ({
      id: art.id,
      type: art.type,
      title: art.title,
      subtitle: art.subtitle,
      sourceUrl: art.sourceUrl,
      verified: art.verified,
      techStack: extractTechStackFromMeta(art.metadata),
      summary: extractSummaryFromMeta(art.metadata),
      createdAt: art.createdAt.toISOString(),
    })
  );

  const domains = computeDomainMetrics(mappedSkills);

  const activityFeed: ActivityFeedItem[] = user.activityEvents.map((evt) => ({
    id: evt.id,
    kind: evt.kind,
    title: evt.title,
    description: evt.description,
    scoreDelta: evt.scoreDelta,
    createdAt: evt.createdAt.toISOString(),
  }));

  const recentEvaluations: EvaluationHistoryItem[] = [
    ...user.submissions.map((sub) => ({
      id: sub.id,
      title: sub.challenge.title,
      category: "Technical" as const,
      status: sub.status === "passed" ? "Verified" : "Submitted",
      scoreLabel:
        typeof sub.codeQualityScore === "number"
          ? `${sub.codeQualityScore}/100`
          : `${sub.passedCount}/${sub.totalCount} tests`,
      createdAt: sub.createdAt.toISOString(),
    })),
    ...dsaProblemSubmissions.map((sub) => ({
      id: sub.id,
      title: `${sub.problem.title} (${sub.problem.difficulty})`,
      category: "Technical" as const,
      status: "Verified",
      scoreLabel:
        typeof sub.codeQualityScore === "number"
          ? `${sub.codeQualityScore}/100`
          : `${sub.passedCount}/${sub.totalCount} tests`,
      createdAt: sub.createdAt.toISOString(),
    })),
    ...user.interviewSessions.map((intv) => ({
      id: intv.id,
      title: `${intv.category} Interview (${intv.difficulty})`,
      category: "Interview" as const,
      status: intv.status === "completed" ? "Verified" : "In Progress",
      scoreLabel:
        typeof intv.overallScore === "number"
          ? `${intv.overallScore}/100`
          : "Pending",
      createdAt: intv.createdAt.toISOString(),
    })),
    ...mappedArtifacts.slice(0, 6).map((art) => ({
      id: art.id,
      title: art.title,
      category: "Evidence" as const,
      status: art.verified ? "Verified" : "Ingested",
      scoreLabel: art.type.replace("_", " "),
      createdAt: art.createdAt,
    })),
  ]
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 8);

  const milestones = user.roadmaps[0]?.milestones ?? [];
  const milestoneCompleted = milestones.filter(
    (m) => m.status === "completed"
  ).length;

  const overallScore = activeTwin?.overallScore ?? 0;
  const readinessScore = activeTwin?.readinessScore ?? 0;

  const sortedByScore = [...mappedSkills].sort((a, b) => b.score - a.score);
  const strengths = sortedByScore
    .filter((s) => s.score >= 60)
    .slice(0, 3)
    .map((s) => `${s.name} (${s.score}/100)`);
  const weaknesses = [...mappedSkills]
    .sort((a, b) => a.score - b.score)
    .filter((s) => s.score < s.targetBenchmark)
    .slice(0, 3)
    .map((s) => `${s.name} (${s.score}/${s.targetBenchmark})`);

  return {
    user: {
      id: user.id,
      name: user.name?.trim() || "Capabl Member",
      targetRole: user.targetRole || "Senior Full-Stack Engineer",
      headline: user.headline,
      publicHandle: user.publicHandle,
      isPublic: user.isPublic,
      onboardingCompleted: user.onboardingCompleted,
      onboardingStep: user.onboardingStep,
      githubUsername: user.githubUsername,
      resumeFileName: user.resumeFileName,
    },
    twin: {
      id: activeTwin?.id ?? null,
      version: activeTwin?.version ?? "v1.0",
      overallScore,
      readinessScore,
      status: activeTwin?.status ?? "pending",
      aiStatus: activeTwin?.aiStatus ?? null,
      aiProvider: activeTwin?.aiProvider ?? null,
      aiModel: activeTwin?.aiModel ?? null,
      scoreBreakdown:
        activeTwin?.scoreBreakdown &&
        typeof activeTwin.scoreBreakdown === "object"
          ? (activeTwin.scoreBreakdown as unknown as ScoreCalculationBreakdown)
          : computeOverallAndReadiness({
              skills: mappedSkills,
              artifactsCount: mappedArtifacts.length,
              submissionsCount: user.submissions.length,
              interviewsCount: user.interviewSessions.length,
            }).breakdown,
      lastSyncedAt: activeTwin?.lastSyncedAt
        ? activeTwin.lastSyncedAt.toISOString()
        : null,
    },
    counts: {
      skillsCount: mappedSkills.length,
      verifiedSkillsCount: mappedSkills.filter(
        (s) => s.verificationStatus === "Verified"
      ).length,
      evidenceCount: mappedArtifacts.length,
      projectsCount: mappedArtifacts.filter((a) => a.type === "project").length,
      certificatesCount: mappedArtifacts.filter((a) => a.type === "certificate")
        .length,
      reposCount: mappedArtifacts.filter((a) => a.type === "github_repo").length,
      assessmentsCount: user.submissions.length + dsaProblemSubmissions.length,
      interviewsCount: user.interviewSessions.length,
      milestoneTotal: milestones.length,
      milestoneCompleted,
    },
    domains,
    skills: mappedSkills,
    artifacts: mappedArtifacts,
    recommendedActions: deriveRecommendedActions({
      onboardingCompleted: user.onboardingCompleted,
      artifactsCount: mappedArtifacts.length,
      skills: mappedSkills,
      submissionsCount: user.submissions.length + dsaProblemSubmissions.length,
      interviewsCount: user.interviewSessions.length,
    }),
    recentEvaluations,
    growthSeries: buildGrowthSeries(activityFeed, overallScore),
    activityFeed,
    strengths,
    weaknesses,
  };
}

export async function recalculateDigitalTwin(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      targetRole: true,
      digitalTwins: {
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: {
          id: true,
          overallScore: true,
          skills: {
            select: {
              id: true,
              score: true,
              verificationStatus: true,
              evidenceLinks: {
                select: { artifact: { select: { verified: true } } },
              },
            },
          },
        },
      },
      _count: {
        select: {
          evidenceArtifacts: true,
          submissions: true,
          interviewSessions: true,
        },
      },
    },
  });

  if (!user) return null;

  const activeTwin = user.digitalTwins[0];
  const targetRole = user.targetRole || "Senior Full-Stack Engineer";
  const passedDsaSubmissionsCount =
    typeof db.problemSubmission?.count === "function"
      ? await db.problemSubmission.count({
          where: { userId, status: "passed" },
        })
      : 0;

  const { overallScore, readinessScore } = computeOverallAndReadiness({
    skills: activeTwin?.skills ?? [],
    artifactsCount: user._count.evidenceArtifacts,
    submissionsCount: user._count.submissions + passedDsaSubmissionsCount,
    interviewsCount: user._count.interviewSessions,
  });

  const previousScore = activeTwin?.overallScore ?? 0;
  const delta = overallScore - previousScore;

  await db.$transaction(async (tx) => {
    if (activeTwin) {
      for (const skill of activeTwin.skills) {
        const hasVerifiedArtifact = skill.evidenceLinks.some(
          (l) => l.artifact.verified
        );
        const nextStatus =
          skill.verificationStatus === "Verified" || hasVerifiedArtifact
            ? "Verified"
            : skill.verificationStatus === "Inferred" ||
                skill.evidenceLinks.length > 0
              ? "Inferred"
              : "Unverified";
        if (nextStatus !== skill.verificationStatus) {
          await tx.twinSkill.update({
            where: { id: skill.id },
            data: { verificationStatus: nextStatus },
          });
        }
      }

      await tx.digitalTwin.update({
        where: { id: activeTwin.id },
        data: {
          targetRole,
          overallScore,
          readinessScore,
          lastSyncedAt: new Date(),
        },
      });
    } else {
      await tx.digitalTwin.create({
        data: {
          userId,
          version: "v1.0",
          targetRole,
          overallScore,
          readinessScore,
          status: "active",
        },
      });
    }

    await tx.twinActivityEvent.create({
      data: {
        userId,
        kind: "twin_recalculated",
        title: "Digital Twin updated",
        description: `Overall score updated to ${overallScore}/100 (Job readiness ${readinessScore}%) across ${user._count.evidenceArtifacts} item(s).`,
        scoreDelta: delta,
      },
    });
  });

  return buildTwinDashboardData(userId);
}

export async function getPublicTwinByHandle(
  handle: string
): Promise<PublicTwinSnapshot | null> {
  const normalized = handle.trim().toLowerCase();
  if (!normalized) return null;

  const user = await db.user.findFirst({
    where: {
      publicHandle: normalized,
      isPublic: true,
    },
    select: {
      name: true,
      targetRole: true,
      headline: true,
      publicHandle: true,
      digitalTwins: {
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: {
          version: true,
          overallScore: true,
          readinessScore: true,
          lastSyncedAt: true,
          skills: {
            orderBy: { score: "desc" },
            select: {
              id: true,
              score: true,
              targetBenchmark: true,
              verificationStatus: true,
              confidence: true,
              skill: { select: { name: true, slug: true, domain: true } },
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
      evidenceArtifacts: {
        where: {
          type: { in: ["project", "certificate", "github_repo"] },
        },
        orderBy: { createdAt: "desc" },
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
  });

  if (!user || !user.publicHandle) return null;

  const twin = user.digitalTwins[0];
  const skillsForMetrics: TwinSkillInput[] = (twin?.skills ?? []).map((ts) => ({
    id: ts.id,
    name: ts.skill.name,
    slug: ts.skill.slug,
    domain: ts.skill.domain,
    score: ts.score,
    targetBenchmark: ts.targetBenchmark,
    verificationStatus: ts.verificationStatus,
    confidence: ts.confidence,
    artifacts: ts.evidenceLinks
      .map((l) => l.artifact)
      .filter((a) => a.type !== "resume"),
  }));

  return {
    name: user.name?.trim() || "Capabl Member",
    targetRole: user.targetRole || "Senior Full-Stack Engineer",
    headline: user.headline,
    publicHandle: user.publicHandle,
    version: twin?.version ?? "v1.0",
    overallScore: twin?.overallScore ?? 0,
    readinessScore: twin?.readinessScore ?? 0,
    lastSyncedAt: (twin?.lastSyncedAt ?? new Date()).toISOString(),
    domains: computeDomainMetrics(skillsForMetrics),
    skills: skillsForMetrics.map((s) => ({
      name: s.name,
      domain: s.domain,
      score: s.score,
      verificationStatus: s.verificationStatus,
      artifactTitles: s.artifacts.map((a) => a.title),
    })),
    artifacts: user.evidenceArtifacts,
  };
}
