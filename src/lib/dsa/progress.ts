import "server-only";
import { db } from "@/lib/db";
import { CANONICAL_DSA_TOPICS } from "@/lib/dsa/topics";

export interface DsaTopicProgress {
  topicSlug: string;
  topicName: string;
  solvedCount: number;
  attemptedCount: number;
  submissionCount: number;
  averagePassRate: number | null;
  proficiencyScore: number | null;
  sufficientEvidence: boolean;
  isWeakTopic: boolean;
}

export interface DsaWeeklyActivityPoint {
  date: string; // YYYY-MM-DD UTC
  label: string;
  solved: number;
  submissions: number;
}

export interface UserDsaProgressSummary {
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  easyAvailable: number;
  mediumAvailable: number;
  totalAvailable: number;
  totalSubmissions: number;
  passedSubmissions: number;
  submissionSuccessRate: number | null;
  currentStreakDays: number;
  weeklyActivity: DsaWeeklyActivityPoint[];
  passRateTrendDelta: number | null;
  topicBreakdown: DsaTopicProgress[];
  weakestTopics: DsaTopicProgress[];
  strongestTopics: DsaTopicProgress[];
}

export interface ProgressSubmissionInput {
  id: string;
  problemId: string;
  passedCount: number;
  totalCount: number;
  passRate: number;
  status: string;
  timeTakenSec?: number | null;
  createdAt: Date;
  problem: {
    difficulty: string;
    topics: Array<{ topicSlug: string; topicName: string }>;
  };
}

export interface ProgressRecordInput {
  problemId: string;
  status: string;
  attemptsCount: number;
  bestPassRate: number;
  firstSolvedAt: Date | null;
  lastAttemptAt: Date | null;
  problem: {
    difficulty: string;
    topics: Array<{ topicSlug: string; topicName: string }>;
  };
}

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function computeStreakDays(solvedDates: Set<string>, now: Date): number {
  if (solvedDates.size === 0) return 0;

  const todayKey = toUtcDateKey(now);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayKey = toUtcDateKey(yesterday);

  // Streak starts today if solved today, otherwise yesterday if still active
  let cursor = solvedDates.has(todayKey)
    ? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    : solvedDates.has(yesterdayKey)
      ? new Date(
          Date.UTC(
            yesterday.getUTCFullYear(),
            yesterday.getUTCMonth(),
            yesterday.getUTCDate()
          )
        )
      : null;

  if (!cursor) return 0;

  let streak = 0;
  while (solvedDates.has(toUtcDateKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
  }
  return streak;
}

/**
 * Computes genuine per-user DSA progress, weekly cadence, streaks, and data-backed
 * weak topics without fabricating weaknesses when submission history is insufficient.
 */
export function computeDsaProgressFromRecords(params: {
  progressRows: ProgressRecordInput[];
  submissions: ProgressSubmissionInput[];
  catalogCounts: { easyAvailable: number; mediumAvailable: number };
  now?: Date;
}): UserDsaProgressSummary {
  const now = params.now ?? new Date();
  const solvedRows = params.progressRows.filter((r) => r.status === "solved");
  const totalSolved = solvedRows.length;
  const easySolved = solvedRows.filter(
    (r) => r.problem.difficulty === "Easy"
  ).length;
  const mediumSolved = solvedRows.filter(
    (r) => r.problem.difficulty === "Medium"
  ).length;

  const totalSubmissions = params.submissions.length;
  const passedSubmissions = params.submissions.filter(
    (s) => s.status === "passed"
  ).length;
  const submissionSuccessRate =
    totalSubmissions > 0
      ? Math.round((passedSubmissions / totalSubmissions) * 100)
      : null;

  // Solved UTC calendar days for streak & 7-day weekly cadence
  const solvedDayKeys = new Set<string>();
  const solvedCountByDay = new Map<string, Set<string>>();
  for (const sub of params.submissions) {
    if (sub.status === "passed") {
      const key = toUtcDateKey(sub.createdAt);
      solvedDayKeys.add(key);
      if (!solvedCountByDay.has(key)) solvedCountByDay.set(key, new Set());
      solvedCountByDay.get(key)!.add(sub.problemId);
    }
  }
  for (const prog of solvedRows) {
    if (prog.firstSolvedAt) {
      const key = toUtcDateKey(prog.firstSolvedAt);
      solvedDayKeys.add(key);
      if (!solvedCountByDay.has(key)) solvedCountByDay.set(key, new Set());
      solvedCountByDay.get(key)!.add(prog.problemId);
    }
  }

  const currentStreakDays = computeStreakDays(solvedDayKeys, now);

  const subCountByDay = new Map<string, number>();
  for (const sub of params.submissions) {
    const key = toUtcDateKey(sub.createdAt);
    subCountByDay.set(key, (subCountByDay.get(key) ?? 0) + 1);
  }

  const weeklyActivity: DsaWeeklyActivityPoint[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset)
    );
    const key = toUtcDateKey(day);
    const label = day.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    weeklyActivity.push({
      date: key,
      label,
      solved: solvedCountByDay.get(key)?.size ?? 0,
      submissions: subCountByDay.get(key) ?? 0,
    });
  }

  // Recent 5 vs previous 5 pass rate delta
  let passRateTrendDelta: number | null = null;
  if (params.submissions.length >= 4) {
    const sorted = [...params.submissions].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
    const half = Math.min(5, Math.floor(sorted.length / 2));
    const recentSlice = sorted.slice(0, half);
    const prevSlice = sorted.slice(half, half * 2);
    if (recentSlice.length > 0 && prevSlice.length > 0) {
      const recentAvg =
        recentSlice.reduce((sum, s) => sum + s.passRate * 100, 0) /
        recentSlice.length;
      const prevAvg =
        prevSlice.reduce((sum, s) => sum + s.passRate * 100, 0) /
        prevSlice.length;
      passRateTrendDelta = Math.round(recentAvg - prevAvg);
    }
  }

  // Per-topic metrics derived strictly from UserProblemProgress & ProblemSubmission
  const topicBuckets = new Map<
    string,
    {
      topicName: string;
      solvedProblems: Set<string>;
      attemptedProblems: Set<string>;
      submissionRates: number[];
      failedAttempts: number;
      mediumSolved: number;
    }
  >();

  for (const topic of CANONICAL_DSA_TOPICS) {
    topicBuckets.set(topic.slug, {
      topicName: topic.name,
      solvedProblems: new Set(),
      attemptedProblems: new Set(),
      submissionRates: [],
      failedAttempts: 0,
      mediumSolved: 0,
    });
  }

  for (const row of params.progressRows) {
    for (const t of row.problem.topics) {
      const bucket = topicBuckets.get(t.topicSlug);
      if (!bucket) continue;
      if (row.status === "solved") {
        bucket.solvedProblems.add(row.problemId);
        if (row.problem.difficulty === "Medium") bucket.mediumSolved += 1;
      } else if (row.attemptsCount > 0 || row.status === "attempted") {
        bucket.attemptedProblems.add(row.problemId);
      }
    }
  }

  for (const sub of params.submissions) {
    for (const t of sub.problem.topics) {
      const bucket = topicBuckets.get(t.topicSlug);
      if (!bucket) continue;
      bucket.submissionRates.push(sub.passRate);
      if (sub.status !== "passed") {
        bucket.failedAttempts += 1;
      }
    }
  }

  const topicBreakdown: DsaTopicProgress[] = CANONICAL_DSA_TOPICS.map((topic) => {
    const b = topicBuckets.get(topic.slug)!;
    const solvedCount = b.solvedProblems.size;
    const attemptedCount = b.attemptedProblems.size;
    const submissionCount = b.submissionRates.length;

    const averagePassRate =
      submissionCount > 0
        ? Number(
            (
              b.submissionRates.reduce((acc, r) => acc + r, 0) / submissionCount
            ).toFixed(2)
          )
        : null;

    // Require genuine activity (>= 1 submission or solved/attempted record) before computing score
    const hasActivity = submissionCount > 0 || solvedCount > 0 || attemptedCount > 0;
    const proficiencyScore = hasActivity
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              (averagePassRate ?? (solvedCount > 0 ? 1 : 0)) * 75 +
                Math.min(15, solvedCount * 5) +
                Math.min(10, b.mediumSolved * 5)
            )
          )
        )
      : null;

    // Weak topics MUST only be flagged when sufficient submission/attempt evidence demonstrates weakness
    const sufficientEvidence =
      submissionCount >= 2 || (attemptedCount >= 1 && b.failedAttempts >= 1);
    const isWeakTopic = Boolean(
      sufficientEvidence &&
        ((averagePassRate !== null && averagePassRate < 0.75) ||
          (proficiencyScore !== null && proficiencyScore < 65))
    );

    return {
      topicSlug: topic.slug,
      topicName: topic.name,
      solvedCount,
      attemptedCount,
      submissionCount,
      averagePassRate,
      proficiencyScore,
      sufficientEvidence,
      isWeakTopic,
    };
  });

  const weakestTopics = topicBreakdown
    .filter((t) => t.isWeakTopic)
    .sort(
      (a, b) =>
        (a.proficiencyScore ?? 0) - (b.proficiencyScore ?? 0) ||
        b.submissionCount - a.submissionCount
    )
    .slice(0, 5);

  const strongestTopics = topicBreakdown
    .filter(
      (t) =>
        t.sufficientEvidence &&
        !t.isWeakTopic &&
        typeof t.proficiencyScore === "number" &&
        t.proficiencyScore >= 70
    )
    .sort((a, b) => (b.proficiencyScore ?? 0) - (a.proficiencyScore ?? 0))
    .slice(0, 5);

  return {
    totalSolved,
    easySolved,
    mediumSolved,
    easyAvailable: params.catalogCounts.easyAvailable,
    mediumAvailable: params.catalogCounts.mediumAvailable,
    totalAvailable:
      params.catalogCounts.easyAvailable + params.catalogCounts.mediumAvailable,
    totalSubmissions,
    passedSubmissions,
    submissionSuccessRate,
    currentStreakDays,
    weeklyActivity,
    passRateTrendDelta,
    topicBreakdown,
    weakestTopics,
    strongestTopics,
  };
}

export async function getUserDsaProgress(
  userId: string
): Promise<UserDsaProgressSummary> {
  const [progressRows, submissions, easyAvailable, mediumAvailable] =
    await Promise.all([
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
        take: 250,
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

  return computeDsaProgressFromRecords({
    progressRows,
    submissions,
    catalogCounts: { easyAvailable, mediumAvailable },
  });
}
