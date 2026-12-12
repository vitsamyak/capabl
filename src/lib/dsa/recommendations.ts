import "server-only";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { runStructuredGemini } from "@/lib/ai/client";
import {
  computeDsaProgressFromRecords,
  type ProgressRecordInput,
  type ProgressSubmissionInput,
  type UserDsaProgressSummary,
} from "@/lib/dsa/progress";
import { CANONICAL_DSA_TOPICS } from "@/lib/dsa/topics";

export const RECOMMENDATION_TTL_MS = 12 * 60 * 60 * 1000;

export interface EvidenceSignalSummary {
  source: "coding_history" | "digital_twin" | "resume" | "github" | "role_target";
  label: string;
  detail: string;
  weightKind: "proficiency_proof" | "skill_gap" | "tech_familiarity";
}

export interface RecommendationCandidateProblem {
  id: string;
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | string;
  sourcePlatform: string;
  originalUrl: string;
  estimatedMinutes: number | null;
  acceptanceRate: number | null;
  supportedLanguages: string[];
  topics: Array<{ topicSlug: string; topicName: string }>;
}

export interface RecommendedProblemDTO {
  problemId: string;
  slug: string;
  title: string;
  difficulty: string;
  topics: Array<{ topicSlug: string; topicName: string }>;
  sourcePlatform: string;
  originalUrl: string;
  estimatedMinutes: number | null;
  acceptanceRate: number | null;
  supportedLanguages: string[];
  rank: number;
  priorityScore: number;
  whyRecommended: string;
  targetSkill: string;
  currentProficiency: number;
  expectedDifficulty: string;
  learningObjective: string;
  evidenceSignals: EvidenceSignalSummary[];
  aiStatus: "completed" | "deterministic";
  aiProvider: string | null;
  aiModel: string | null;
  generatedAt: string;
}

export interface RecommendationUserContext {
  userId: string;
  targetRole: string;
  selectedSkills: string[];
  githubConnected: boolean;
  githubPrivateCodeConsent: boolean;
  resumeSkills: string[];
  resumeTechnologies: string[];
  githubLanguages: string[];
  githubTechnologies: string[];
  verifiedTwinSkills: Array<{
    slug: string;
    name: string;
    domain: string;
    score: number;
    targetBenchmark: number;
    verificationStatus: string;
    sourceKind: string | null;
  }>;
  progressRows: ProgressRecordInput[];
  submissions: ProgressSubmissionInput[];
  progressSummary: UserDsaProgressSummary;
}

const ROLE_TOPIC_AFFINITY: Array<{
  rolePattern: RegExp;
  preferredTopics: string[];
}> = [
  {
    rolePattern: /ai|ml|data|machine learning/i,
    preferredTopics: [
      "arrays",
      "hashing",
      "dynamic-programming",
      "graphs",
      "heaps",
      "prefix-sums",
      "trees",
    ],
  },
  {
    rolePattern: /backend|distributed|platform|systems|infra|cloud|devops/i,
    preferredTopics: [
      "hashing",
      "queues",
      "heaps",
      "graphs",
      "intervals",
      "binary-search",
      "sliding-window",
      "union-find",
      "tries",
    ],
  },
  {
    rolePattern: /frontend|ui|web/i,
    preferredTopics: [
      "strings",
      "arrays",
      "trees",
      "stacks",
      "hashing",
      "recursion",
      "two-pointers",
    ],
  },
];

const TECH_TOPIC_MAP: Array<{ pattern: RegExp; topics: string[] }> = [
  {
    pattern: /react|next\.js|dom|html|css|frontend|ui|typescript|javascript/i,
    topics: ["trees", "strings", "arrays", "stacks", "recursion"],
  },
  {
    pattern: /postgres|sql|redis|cache|kafka|queue|api|node\.js|go|backend|grpc/i,
    topics: ["hashing", "queues", "heaps", "intervals", "sliding-window", "tries"],
  },
  {
    pattern: /python|pytorch|ml|vector|data|pandas|numpy|ai|llm/i,
    topics: ["arrays", "dynamic-programming", "graphs", "prefix-sums", "sorting"],
  },
  {
    pattern: /docker|kubernetes|terraform|distributed|network|rust|c\+\+/i,
    topics: ["graphs", "union-find", "bit-manipulation", "bfs", "dfs"],
  },
];

function inferTopicFamiliarityFromStrings(values: string[]): Set<string> {
  const matched = new Set<string>();
  const combined = values.join(" ");
  if (!combined.trim()) return matched;

  for (const rule of TECH_TOPIC_MAP) {
    if (rule.pattern.test(combined)) {
      for (const t of rule.topics) matched.add(t);
    }
  }
  return matched;
}

function getRolePreferredTopics(targetRole: string): string[] {
  for (const entry of ROLE_TOPIC_AFFINITY) {
    if (entry.rolePattern.test(targetRole)) {
      return entry.preferredTopics;
    }
  }
  return [
    "arrays",
    "strings",
    "hashing",
    "two-pointers",
    "binary-search",
    "trees",
    "dynamic-programming",
    "graphs",
  ];
}

/**
 * Pure, deterministic, evidence-aware ranking and explanation builder.
 * Guarantees:
 * - GitHub activity informs technology familiarity ONLY, NEVER establishes or inflates DSA proficiency.
 * - Weak topics come strictly from actual coding submissions/progress.
 * - Progression starts with Easy when DSA evidence is limited/weak before escalating to Medium.
 * - Zero fabricated personalization when Resume/GitHub/coding history is absent.
 */
export function rankRecommendationsDeterministically(params: {
  context: RecommendationUserContext;
  candidates: RecommendationCandidateProblem[];
  limit?: number;
  now?: Date;
}): RecommendedProblemDTO[] {
  const { context, candidates } = params;
  const limit = Math.min(20, Math.max(1, params.limit ?? 10));
  const now = params.now ?? new Date();

  const solvedProblemIds = new Set(
    context.progressRows
      .filter((r) => r.status === "solved")
      .map((r) => r.problemId)
  );
  const progressByProblemId = new Map(
    context.progressRows.map((r) => [r.problemId, r])
  );

  // Build authoritative per-topic proficiency ONLY from coding history + direct verified coding/DSA Twin skills
  // Notice GitHub repos/commits are explicitly excluded from establishing DSA proficiency!
  const codingProgressByTopic = new Map(
    context.progressSummary.topicBreakdown.map((t) => [t.topicSlug, t])
  );
  const dsaTwinBySlug = new Map<string, { score: number; target: number; verified: boolean }>();
  const nonDsaTwinGaps = new Map<string, number>();

  for (const ts of context.verifiedTwinSkills) {
    const isGitHubOnly = ts.sourceKind === "github" || ts.sourceKind === "github_repo";
    if (ts.slug.startsWith("dsa-") && !isGitHubOnly) {
      dsaTwinBySlug.set(ts.slug, {
        score: ts.score,
        target: ts.targetBenchmark,
        verified: ts.verificationStatus === "Verified",
      });
    } else if (!isGitHubOnly && ts.score < ts.targetBenchmark) {
      nonDsaTwinGaps.set(ts.slug, ts.targetBenchmark - ts.score);
    }
  }

  const weakTopicSet = new Set(
    context.progressSummary.weakestTopics.map((t) => t.topicSlug)
  );
  const roleTopics = new Set(getRolePreferredTopics(context.targetRole));

  // Technology familiarity from Resume & consented GitHub ONLY adds contextual relevance, never proficiency
  const resumeTechTopics = inferTopicFamiliarityFromStrings([
    ...context.resumeSkills,
    ...context.resumeTechnologies,
    ...context.selectedSkills,
  ]);
  const githubTechTopics = context.githubConnected
    ? inferTopicFamiliarityFromStrings([
        ...context.githubLanguages,
        ...context.githubTechnologies,
      ])
    : new Set<string>();

  const hasAnyCodingHistory = context.progressSummary.totalSubmissions > 0;
  const readyForMedium =
    context.progressSummary.easySolved >= 3 ||
    (context.progressSummary.totalSolved >= 2 &&
      (context.progressSummary.submissionSuccessRate ?? 0) >= 75) ||
    Array.from(dsaTwinBySlug.values()).some((v) => v.verified && v.score >= 70);

  const scored: Array<{
    problem: RecommendationCandidateProblem;
    priorityScore: number;
    whyRecommended: string;
    targetSkill: string;
    currentProficiency: number;
    expectedDifficulty: string;
    learningObjective: string;
    evidenceSignals: EvidenceSignalSummary[];
  }> = [];

  for (const problem of candidates) {
    // Avoid repeating already solved problems
    if (solvedProblemIds.has(problem.id)) continue;

    const primaryTopic =
      problem.topics[0] ??
      ({ topicSlug: "arrays", topicName: "Arrays" } as const);
    const topicStats = codingProgressByTopic.get(primaryTopic.topicSlug);
    const canonicalMeta = CANONICAL_DSA_TOPICS.find(
      (t) => t.slug === primaryTopic.topicSlug
    );
    const twinDsa = canonicalMeta
      ? dsaTwinBySlug.get(canonicalMeta.twinSkillSlug)
      : undefined;

    // Proven DSA proficiency comes from real coding history + verified DSA Twin skills (never GitHub commits)
    const codingScore = topicStats?.proficiencyScore ?? null;
    const twinScore = twinDsa?.verified ? twinDsa.score : null;
    const currentProficiency =
      codingScore !== null && twinScore !== null
        ? Math.round(codingScore * 0.75 + twinScore * 0.25)
        : codingScore ?? twinScore ?? 0;

    const signals: EvidenceSignalSummary[] = [];
    let score = 20;

    // 1. Weak-topic remediation (strongest weight from actual coding failures / low pass rate)
    const weakMatches = problem.topics.filter((t) => weakTopicSet.has(t.topicSlug));
    if (weakMatches.length > 0) {
      const wt = codingProgressByTopic.get(weakMatches[0].topicSlug);
      const passPct =
        wt?.averagePassRate !== null && wt?.averagePassRate !== undefined
          ? Math.round(wt.averagePassRate * 100)
          : 0;
      score += 45;
      signals.push({
        source: "coding_history",
        label: `Weak Topic: ${weakMatches[0].topicName}`,
        detail: `Recent submissions in ${weakMatches[0].topicName} average ${passPct}% tests passed.`,
        weightKind: "proficiency_proof",
      });
    }

    // 2. Digital Twin gap alignment
    if (twinDsa && twinDsa.score < twinDsa.target) {
      score += Math.min(28, Math.round((twinDsa.target - twinDsa.score) * 0.4));
      signals.push({
        source: "digital_twin",
        label: `Twin Skill Gap (${twinDsa.score}/${twinDsa.target})`,
        detail: `${canonicalMeta?.twinSkillName ?? primaryTopic.topicName} is below your role target benchmark.`,
        weightKind: "skill_gap",
      });
    } else if (nonDsaTwinGaps.size > 0 && problem.topics.some((t) => roleTopics.has(t.topicSlug))) {
      score += 14;
      signals.push({
        source: "digital_twin",
        label: "Digital Twin Role Gap",
        detail: `Verified algorithmic practice helps back your ${context.targetRole} Twin skills.`,
        weightKind: "skill_gap",
      });
    }

    // 3. Difficulty progression fit (Easy-to-Medium progression; never throw excessive Mediums at novices/struggling topics)
    const topicPassRate = topicStats?.averagePassRate ?? null;
    const strugglingInTopic =
      weakMatches.length > 0 || (topicPassRate !== null && topicPassRate < 0.6);

    if (problem.difficulty === "Easy") {
      if (!readyForMedium || strugglingInTopic) {
        score += 26;
      } else {
        score += 8;
      }
    } else if (problem.difficulty === "Medium") {
      if (readyForMedium && !strugglingInTopic) {
        score += 24;
      } else if (!hasAnyCodingHistory) {
        // Brand new user: strongly keep Medium below Easy baseline problems
        score -= 35;
      } else {
        // User has failed attempts or <3 Easy solved -> down-rank excessive Medium jumps
        score -= 22;
      }
    }

    // 4. Incomplete previous attempt nudge (cooldown if attempted in last 3 hours so they don't get stuck on one item, slight boost if older)
    const prevProgress = progressByProblemId.get(problem.id);
    if (prevProgress && prevProgress.status === "attempted") {
      const hoursSinceAttempt = prevProgress.lastAttemptAt
        ? (now.getTime() - prevProgress.lastAttemptAt.getTime()) / 3_600_000
        : 24;
      if (hoursSinceAttempt < 3) {
        score -= 10;
      } else {
        score += 12;
        signals.push({
          source: "coding_history",
          label: "Unfinished Attempt",
          detail: `Previously reached ${Math.round(prevProgress.bestPassRate * 100)}% test cases.`,
          weightKind: "proficiency_proof",
        });
      }
    }

    // 5. Role alignment
    if (problem.topics.some((t) => roleTopics.has(t.topicSlug))) {
      score += 15;
      signals.push({
        source: "role_target",
        label: `Target Role: ${context.targetRole}`,
        detail: `${primaryTopic.topicName} frequently appears in ${context.targetRole} technical screens.`,
        weightKind: "skill_gap",
      });
    }

    // 6. Resume & Consented GitHub Technology Familiarity (CONTEXTUAL ONLY, strictly non-proof weighting)
    const resumeMatches = problem.topics.some((t) => resumeTechTopics.has(t.topicSlug));
    if (resumeMatches && (context.resumeSkills.length > 0 || context.resumeTechnologies.length > 0)) {
      score += 10;
      const sampleSkills = [...context.resumeSkills, ...context.resumeTechnologies].slice(0, 3);
      signals.push({
        source: "resume",
        label: "Resume Tech Context",
        detail: `Aligns with your listed experience in ${sampleSkills.join(", ")}.`,
        weightKind: "tech_familiarity",
      });
    }

    const githubMatches =
      context.githubConnected &&
      problem.topics.some((t) => githubTechTopics.has(t.topicSlug));
    if (githubMatches && context.githubLanguages.length > 0) {
      // Small relevance bonus only (never treated as DSA mastery)
      score += 6;
      signals.push({
        source: "github",
        label: "GitHub Language Familiarity",
        detail: `Matches your ${context.githubLanguages.slice(0, 2).join("/")} repository stack (familiarity context only; coding tests verify DSA skill).`,
        weightKind: "tech_familiarity",
      });
    }

    // Build honest, plain-English explanation grounded ONLY in real signals present
    const targetSkillName =
      canonicalMeta?.twinSkillName ?? `${primaryTopic.topicName} Problem Solving`;
    const whyParts: string[] = [];

    if (weakMatches.length > 0) {
      const wt = codingProgressByTopic.get(weakMatches[0].topicSlug);
      const pct =
        wt?.averagePassRate !== null && wt?.averagePassRate !== undefined
          ? Math.round(wt.averagePassRate * 100)
          : 0;
      whyParts.push(
        `Your recent coding submissions in ${weakMatches[0].topicName} averaged ${pct}% test cases passed, making this a priority area to strengthen.`
      );
    } else if (prevProgress && prevProgress.status === "attempted") {
      whyParts.push(
        `You previously passed ${Math.round(prevProgress.bestPassRate * 100)}% of tests on this ${primaryTopic.topicName} problem and can finish it for verified progress.`
      );
    } else if (twinDsa && twinDsa.score < twinDsa.target) {
      whyParts.push(
        `Your Digital Twin currently shows ${currentProficiency}% verified score in ${targetSkillName} versus your ${twinDsa.target}% goal.`
      );
    } else if (hasAnyCodingHistory) {
      whyParts.push(
        `Selected to expand your ${primaryTopic.topicName} coverage at ${problem.difficulty} level based on your recent coding track record.`
      );
    } else if (resumeMatches && context.resumeSkills.length > 0) {
      whyParts.push(
        `Selected for your ${context.targetRole} goal alongside your resume background in ${context.resumeSkills.slice(0, 2).join(" & ")}, starting at ${problem.difficulty} difficulty to build your first verified DSA score.`
      );
    } else {
      whyParts.push(
        `Recommended foundational ${problem.difficulty} problem in ${primaryTopic.topicName} to establish verified problem-solving evidence for ${context.targetRole}.`
      );
    }

    if (githubMatches && context.githubLanguages.length > 0) {
      whyParts.push(
        `Your connected GitHub repositories show familiarity with ${context.githubLanguages.slice(0, 2).join(", ")}, though verified coding passes are still needed to prove ${primaryTopic.topicName} skill.`
      );
    }

    const learningObjective =
      problem.difficulty === "Easy"
        ? `Build reliable ${primaryTopic.topicName} fundamentals and pass edge-case assertions cleanly.`
        : `Apply ${primaryTopic.topicName} techniques under tighter constraints to advance toward Medium-level readiness.`;

    scored.push({
      problem,
      priorityScore: Number(score.toFixed(2)),
      whyRecommended: whyParts.join(" "),
      targetSkill: targetSkillName,
      currentProficiency,
      expectedDifficulty: problem.difficulty,
      learningObjective,
      evidenceSignals: signals.slice(0, 4),
    });
  }

  // Sort by highest priorityScore, enforcing topic diversity in top slots
  scored.sort((a, b) => b.priorityScore - a.priorityScore);

  const selected: RecommendedProblemDTO[] = [];
  const topicOccurrences = new Map<string, number>();

  for (const item of scored) {
    if (selected.length >= limit) break;
    const topicSlug = item.problem.topics[0]?.topicSlug ?? "arrays";
    const count = topicOccurrences.get(topicSlug) ?? 0;
    // Allow at most 2 problems from the same primary topic inside top-10 unless pool exhausted
    if (count >= 2 && scored.length > limit * 2) continue;
    topicOccurrences.set(topicSlug, count + 1);

    selected.push({
      problemId: item.problem.id,
      slug: item.problem.slug,
      title: item.problem.title,
      difficulty: item.problem.difficulty,
      topics: item.problem.topics,
      sourcePlatform: item.problem.sourcePlatform,
      originalUrl: item.problem.originalUrl,
      estimatedMinutes: item.problem.estimatedMinutes,
      acceptanceRate: item.problem.acceptanceRate,
      supportedLanguages: item.problem.supportedLanguages,
      rank: selected.length + 1,
      priorityScore: item.priorityScore,
      whyRecommended: item.whyRecommended,
      targetSkill: item.targetSkill,
      currentProficiency: item.currentProficiency,
      expectedDifficulty: item.expectedDifficulty,
      learningObjective: item.learningObjective,
      evidenceSignals: item.evidenceSignals,
      aiStatus: "deterministic",
      aiProvider: null,
      aiModel: null,
      generatedAt: now.toISOString(),
    });
  }

  return selected;
}

const geminiCoachingRefinementSchema = z.object({
  items: z
    .array(
      z.object({
        slug: z.string().trim().min(1).max(120),
        whyRecommended: z.string().trim().min(12).max(400),
        learningObjective: z.string().trim().min(10).max(240),
      })
    )
    .max(6),
});

async function refineRecommendationsWithGemini(
  recommendations: RecommendedProblemDTO[],
  context: RecommendationUserContext
): Promise<RecommendedProblemDTO[]> {
  if (recommendations.length === 0 || !process.env.GEMINI_API_KEY?.trim()) {
    return recommendations;
  }

  const topSlice = recommendations.slice(0, 5);
  const aiResult = await runStructuredGemini({
    systemInstruction:
      "You refine coding practice recommendation explanations into warm, concise plain English. Never invent facts, metrics, or skills not given in the input. Never claim GitHub repositories prove algorithmic proficiency.",
    userPrompt: JSON.stringify({
      targetRole: context.targetRole,
      solvedCount: context.progressSummary.totalSolved,
      weakTopics: context.progressSummary.weakestTopics.map((t) => ({
        topic: t.topicName,
        passRatePct: t.averagePassRate ? Math.round(t.averagePassRate * 100) : 0,
      })),
      recommendations: topSlice.map((r) => ({
        slug: r.slug,
        title: r.title,
        difficulty: r.difficulty,
        targetSkill: r.targetSkill,
        currentProficiency: r.currentProficiency,
        deterministicWhy: r.whyRecommended,
        learningObjective: r.learningObjective,
      })),
    }),
    schema: geminiCoachingRefinementSchema,
    timeoutMs: 8_000,
    temperature: 0.2,
  });

  if (!aiResult.ok) {
    return recommendations;
  }

  const bySlug = new Map(aiResult.data.items.map((item) => [item.slug, item]));
  return recommendations.map((rec) => {
    const refined = bySlug.get(rec.slug);
    if (!refined) return rec;
    return {
      ...rec,
      whyRecommended: refined.whyRecommended,
      learningObjective: refined.learningObjective,
      aiStatus: "completed",
      aiProvider: aiResult.provider,
      aiModel: aiResult.model,
    };
  });
}

export async function collectUserRecommendationContext(
  userId: string
): Promise<RecommendationUserContext | null> {
  const [
    user,
    githubAccount,
    artifacts,
    activeTwin,
    progressRows,
    submissions,
    easyAvailable,
    mediumAvailable,
  ] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        targetRole: true,
        selectedSkills: true,
        githubUsername: true,
        githubPrivateCodeConsent: true,
      },
    }),
    db.account.findFirst({
      where: { userId, provider: "github" },
      select: { access_token: true },
    }),
    db.evidenceArtifact.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 40,
      select: { type: true, title: true, metadata: true },
    }),
    db.digitalTwin.findFirst({
      where: { userId, status: "active" },
      orderBy: { updatedAt: "desc" },
      select: {
        skills: {
          select: {
            score: true,
            targetBenchmark: true,
            verificationStatus: true,
            sourceKind: true,
            skill: { select: { slug: true, name: true, domain: true } },
          },
        },
      },
    }),
    db.userProblemProgress.findMany({
      where: { userId },
      select: {
        problemId: true,
        status: true,
        attemptsCount: true,
        bestPassRate: true,
        firstSolvedAt: true,
        lastAttemptAt: true,
        problem: {
          select: {
            difficulty: true,
            topics: { select: { topicSlug: true, topicName: true } },
          },
        },
      },
    }),
    db.problemSubmission.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 150,
      select: {
        id: true,
        problemId: true,
        passedCount: true,
        totalCount: true,
        passRate: true,
        status: true,
        timeTakenSec: true,
        createdAt: true,
        problem: {
          select: {
            difficulty: true,
            topics: { select: { topicSlug: true, topicName: true } },
          },
        },
      },
    }),
    db.problem.count({
      where: {
        difficulty: "Easy",
        isRunnable: true,
        metadataOnly: false,
        licenseVerified: true,
      },
    }),
    db.problem.count({
      where: {
        difficulty: "Medium",
        isRunnable: true,
        metadataOnly: false,
        licenseVerified: true,
      },
    }),
  ]);

  if (!user) return null;

  const resumeSkills: string[] = [];
  const resumeTechnologies: string[] = [];
  const githubLanguages: string[] = [];
  const githubTechnologies: string[] = [];

  const githubConnected = Boolean(githubAccount?.access_token);
  const githubConsent = Boolean(user.githubPrivateCodeConsent);

  for (const art of artifacts) {
    const meta =
      art.metadata && typeof art.metadata === "object"
        ? (art.metadata as Record<string, unknown>)
        : {};

    if (art.type === "resume") {
      const structured =
        meta.structured && typeof meta.structured === "object"
          ? (meta.structured as {
              skillClaims?: Array<{ name?: string }>;
              projects?: Array<{ techStack?: string[] }>;
            })
          : null;
      for (const claim of structured?.skillClaims ?? []) {
        if (claim.name) resumeSkills.push(claim.name);
      }
      for (const proj of structured?.projects ?? []) {
        for (const tech of proj.techStack ?? []) {
          resumeTechnologies.push(tech);
        }
      }
    } else if (art.type === "github_repo" && githubConnected) {
      // Strictly respect privacy & consent: private repo metadata only included if consent granted
      const isPrivateRepo = Boolean(meta.isPrivate);
      if (isPrivateRepo && !githubConsent) {
        continue;
      }
      if (typeof meta.language === "string" && meta.language) {
        githubLanguages.push(meta.language);
      }
      if (meta.languagesBreakdown && typeof meta.languagesBreakdown === "object") {
        githubLanguages.push(
          ...Object.keys(meta.languagesBreakdown as Record<string, unknown>)
        );
      }
      if (Array.isArray(meta.frameworks)) {
        githubTechnologies.push(...meta.frameworks.map((f) => String(f)));
      }
      if (Array.isArray(meta.techStack)) {
        githubTechnologies.push(...meta.techStack.map((f) => String(f)));
      }
    } else if (art.type === "project") {
      if (Array.isArray(meta.techStack)) {
        resumeTechnologies.push(...meta.techStack.map((t) => String(t)));
      }
    }
  }

  const verifiedTwinSkills = (activeTwin?.skills ?? []).map((s) => ({
    slug: s.skill.slug,
    name: s.skill.name,
    domain: s.skill.domain,
    score: s.score,
    targetBenchmark: s.targetBenchmark,
    verificationStatus: s.verificationStatus,
    sourceKind: s.sourceKind,
  }));

  const progressSummary = computeDsaProgressFromRecords({
    progressRows,
    submissions,
    catalogCounts: { easyAvailable, mediumAvailable },
  });

  return {
    userId,
    targetRole: user.targetRole || "Senior Full-Stack Engineer",
    selectedSkills: user.selectedSkills ?? [],
    githubConnected,
    githubPrivateCodeConsent: githubConsent,
    resumeSkills: Array.from(new Set(resumeSkills)),
    resumeTechnologies: Array.from(new Set(resumeTechnologies)),
    githubLanguages: Array.from(new Set(githubLanguages)),
    githubTechnologies: Array.from(new Set(githubTechnologies)),
    verifiedTwinSkills,
    progressRows,
    submissions,
    progressSummary,
  };
}

export async function invalidateUserRecommendations(
  userId: string
): Promise<void> {
  await db.problemRecommendation.deleteMany({ where: { userId } });
}

/**
 * Retrieves cached personalized DSA recommendations for `userId`, or recomputes
 * & persists fresh ranked recommendations when expired or invalidated.
 * Strictly read-only on Digital Twin skills and user solve progress.
 */
export async function getOrRefreshRecommendations(
  userId: string,
  options?: {
    forceRefresh?: boolean;
    limit?: number;
    useGemini?: boolean;
  }
): Promise<RecommendedProblemDTO[]> {
  const limit = Math.min(20, Math.max(1, options?.limit ?? 10));
  const now = new Date();

  if (!options?.forceRefresh) {
    const [existingRows, userRow, solvedRows] = await Promise.all([
      db.problemRecommendation.findMany({
        where: { userId },
        orderBy: { rank: "asc" },
        take: limit,
        include: {
          problem: {
            select: {
              id: true,
              slug: true,
              title: true,
              difficulty: true,
              sourcePlatform: true,
              originalUrl: true,
              estimatedMinutes: true,
              acceptanceRate: true,
              supportedLanguages: true,
              isRunnable: true,
              metadataOnly: true,
              licenseVerified: true,
              topics: { select: { topicSlug: true, topicName: true } },
            },
          },
        },
      }),
      db.user.findUnique({
        where: { id: userId },
        select: { evidenceUpdatedAt: true },
      }),
      db.userProblemProgress.findMany({
        where: { userId, status: "solved" },
        select: { problemId: true },
      }),
    ]);

    if (existingRows.length > 0) {
      const oldestGeneratedAt = existingRows[0].generatedAt;
      const isFresh =
        now.getTime() - oldestGeneratedAt.getTime() < RECOMMENDATION_TTL_MS;
      const evidenceNewer =
        userRow?.evidenceUpdatedAt &&
        userRow.evidenceUpdatedAt.getTime() > oldestGeneratedAt.getTime();
      const solvedIds = new Set(solvedRows.map((s) => s.problemId));
      const hasSolvedInCache = existingRows.some((r) => solvedIds.has(r.problemId));

      if (isFresh && !evidenceNewer && !hasSolvedInCache) {
        return existingRows
          .filter(
            (r) =>
              r.problem.isRunnable &&
              !r.problem.metadataOnly &&
              r.problem.licenseVerified
          )
          .map((r) => ({
            problemId: r.problemId,
            slug: r.problem.slug,
            title: r.problem.title,
            difficulty: r.problem.difficulty,
            topics: r.problem.topics,
            sourcePlatform: r.problem.sourcePlatform,
            originalUrl: r.problem.originalUrl,
            estimatedMinutes: r.problem.estimatedMinutes,
            acceptanceRate: r.problem.acceptanceRate,
            supportedLanguages: r.problem.supportedLanguages,
            rank: r.rank,
            priorityScore: r.priorityScore,
            whyRecommended: r.whyRecommended,
            targetSkill: r.targetSkill,
            currentProficiency: r.currentProficiency,
            expectedDifficulty: r.expectedDifficulty,
            learningObjective: r.learningObjective,
            evidenceSignals: Array.isArray(r.evidenceSignals)
              ? (r.evidenceSignals as unknown as EvidenceSignalSummary[])
              : [],
            aiStatus: r.aiStatus === "completed" ? "completed" : "deterministic",
            aiProvider: r.aiProvider,
            aiModel: r.aiModel,
            generatedAt: r.generatedAt.toISOString(),
          }));
      }
    }
  }

  const context = await collectUserRecommendationContext(userId);
  if (!context) return [];

  const weakSlugs = context.progressSummary.weakestTopics.map((w) => w.topicSlug);
  const commonSelect = {
    id: true,
    slug: true,
    title: true,
    difficulty: true,
    sourcePlatform: true,
    originalUrl: true,
    estimatedMinutes: true,
    acceptanceRate: true,
    supportedLanguages: true,
    topics: { select: { topicSlug: true, topicName: true } },
  } as const;

  const [easyCandidates, mediumCandidates, weakCandidates] = await Promise.all([
    db.problem.findMany({
      where: {
        isRunnable: true,
        metadataOnly: false,
        licenseVerified: true,
        difficulty: "Easy",
      },
      orderBy: [{ solvedCountExternal: "desc" }, { id: "asc" }],
      take: 90,
      select: commonSelect,
    }),
    db.problem.findMany({
      where: {
        isRunnable: true,
        metadataOnly: false,
        licenseVerified: true,
        difficulty: "Medium",
      },
      orderBy: [{ solvedCountExternal: "desc" }, { id: "asc" }],
      take: 90,
      select: commonSelect,
    }),
    weakSlugs.length > 0
      ? db.problem.findMany({
          where: {
            isRunnable: true,
            metadataOnly: false,
            licenseVerified: true,
            difficulty: { in: ["Easy", "Medium"] },
            topics: { some: { topicSlug: { in: weakSlugs } } },
          },
          take: 60,
          select: commonSelect,
        })
      : Promise.resolve([]),
  ]);

  const dedupedCandidatesMap = new Map<string, RecommendationCandidateProblem>();
  for (const c of [...weakCandidates, ...easyCandidates, ...mediumCandidates]) {
    if (!dedupedCandidatesMap.has(c.id)) dedupedCandidatesMap.set(c.id, c);
  }
  const candidates = Array.from(dedupedCandidatesMap.values());

  if (candidates.length === 0) {
    return [];
  }

  const ranked = rankRecommendationsDeterministically({
    context,
    candidates,
    limit,
    now,
  });

  const finalList =
    options?.useGemini === false
      ? ranked
      : await refineRecommendationsWithGemini(ranked, context);

  if (finalList.length > 0) {
    await db.$transaction(async (tx) => {
      await tx.problemRecommendation.deleteMany({ where: { userId } });
      await tx.problemRecommendation.createMany({
        data: finalList.map((rec) => ({
          userId,
          problemId: rec.problemId,
          rank: rec.rank,
          priorityScore: rec.priorityScore,
          whyRecommended: rec.whyRecommended,
          targetSkill: rec.targetSkill,
          currentProficiency: rec.currentProficiency,
          expectedDifficulty: rec.expectedDifficulty,
          learningObjective: rec.learningObjective,
          evidenceSignals: rec.evidenceSignals as unknown as Prisma.InputJsonValue,
          aiStatus: rec.aiStatus,
          aiProvider: rec.aiProvider,
          aiModel: rec.aiModel,
          generatedAt: new Date(rec.generatedAt),
        })),
      });
    });
  }

  return finalList;
}
