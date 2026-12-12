import { db } from "@/lib/db";

export interface ExternalCodeforcesProblem {
  id: string;
  externalId: string;
  contestId: number;
  problemIndex: string;
  title: string;
  rating: number | null;
  difficulty: "Easy" | "Medium" | "Hard";
  tags: string[];
  url: string;
  syncedAt: string;
}

export interface CodeforcesCatalogResponse {
  source: "codeforces";
  metadataOnly: true;
  disclaimer: string;
  cached: boolean;
  stale: boolean;
  notice: string | null;
  problems: ExternalCodeforcesProblem[];
}

const CODEFORCES_ENDPOINT = "https://codeforces.com/api/problemset.problems";
const MIN_REQUEST_INTERVAL_MS = 2100;
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

let lastCodeforcesFetchAt = 0;
let rateLimitQueue: Promise<void> = Promise.resolve();

export function resetCodeforcesRateLimiterForTest() {
  lastCodeforcesFetchAt = 0;
  rateLimitQueue = Promise.resolve();
}

export function mapCodeforcesRatingToDifficulty(
  rating?: number | null
): "Easy" | "Medium" | "Hard" {
  if (typeof rating !== "number" || !Number.isFinite(rating)) return "Medium";
  if (rating <= 1100) return "Easy";
  if (rating <= 1700) return "Medium";
  return "Hard";
}

async function waitForCodeforcesSlot(): Promise<void> {
  const prev = rateLimitQueue;
  let release!: () => void;
  rateLimitQueue = new Promise<void>((resolve) => {
    release = resolve;
  });

  await prev;
  try {
    const elapsed = Date.now() - lastCodeforcesFetchAt;
    if (elapsed < MIN_REQUEST_INTERVAL_MS) {
      await new Promise((resolve) =>
        setTimeout(resolve, MIN_REQUEST_INTERVAL_MS - elapsed)
      );
    }
    lastCodeforcesFetchAt = Date.now();
  } finally {
    release();
  }
}

interface RawCodeforcesProblem {
  contestId?: number;
  index?: string;
  name?: string;
  type?: string;
  rating?: number;
  tags?: string[];
}

export async function fetchCodeforcesProblemset(options?: {
  tags?: string[];
  maxItems?: number;
}): Promise<Omit<ExternalCodeforcesProblem, "id" | "syncedAt">[]> {
  await waitForCodeforcesSlot();

  const url = new URL(CODEFORCES_ENDPOINT);
  if (options?.tags?.length) {
    url.searchParams.set("tags", options.tags.slice(0, 3).join(";"));
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Codeforces API responded with ${res.status}`);
    }
    const payload = (await res.json()) as {
      status?: string;
      result?: { problems?: RawCodeforcesProblem[] };
    };
    if (payload.status !== "OK" || !Array.isArray(payload.result?.problems)) {
      throw new Error("Unexpected Codeforces API response format");
    }

    const bucketLimits = { Easy: 35, Medium: 45, Hard: 30 };
    const counts = { Easy: 0, Medium: 0, Hard: 0 };
    const maxTotal = options?.maxItems ?? 90;
    const selected: Omit<ExternalCodeforcesProblem, "id" | "syncedAt">[] = [];

    for (const item of payload.result.problems) {
      if (selected.length >= maxTotal) break;
      if (
        typeof item.contestId !== "number" ||
        !item.index ||
        !item.name ||
        item.type !== "PROGRAMMING"
      ) {
        continue;
      }

      const difficulty = mapCodeforcesRatingToDifficulty(item.rating);
      if (counts[difficulty] >= bucketLimits[difficulty]) continue;
      counts[difficulty] += 1;

      const externalId = `${item.contestId}-${item.index}`;
      selected.push({
        externalId,
        contestId: item.contestId,
        problemIndex: item.index,
        title: item.name.slice(0, 140),
        rating: typeof item.rating === "number" ? item.rating : null,
        difficulty,
        tags: Array.isArray(item.tags) ? item.tags.slice(0, 5) : [],
        url: `https://codeforces.com/problemset/problem/${item.contestId}/${item.index}`,
      });
    }

    return selected;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getCachedOrSyncCodeforcesProblems(params?: {
  difficulty?: "Easy" | "Medium" | "Hard";
  limit?: number;
}): Promise<CodeforcesCatalogResponse> {
  const limit = Math.min(50, Math.max(1, params?.limit ?? 18));
  const disclaimer =
    "Extra practice links from the official Codeforces API (metadata only—opens on codeforces.com and is not executed or graded inside Capabl).";

  const existing = await db.externalProblemCatalog.findMany({
    where: {
      source: "codeforces",
      ...(params?.difficulty ? { difficulty: params.difficulty } : {}),
    },
    orderBy: [{ syncedAt: "desc" }, { contestId: "desc" }],
    take: limit,
  });

  const newestSyncMs = existing[0]?.syncedAt
    ? existing[0].syncedAt.getTime()
    : 0;
  const isFresh = newestSyncMs > 0 && Date.now() - newestSyncMs < CACHE_TTL_MS;

  if (isFresh && existing.length > 0) {
    return {
      source: "codeforces",
      metadataOnly: true,
      disclaimer,
      cached: true,
      stale: false,
      notice: null,
      problems: existing.map((row) => ({
        id: row.id,
        externalId: row.externalId,
        contestId: row.contestId,
        problemIndex: row.problemIndex,
        title: row.title,
        rating: row.rating,
        difficulty:
          row.difficulty === "Easy" || row.difficulty === "Hard"
            ? row.difficulty
            : "Medium",
        tags: row.tags,
        url: row.url,
        syncedAt: row.syncedAt.toISOString(),
      })),
    };
  }

  try {
    const fetched = await fetchCodeforcesProblemset();
    const now = new Date();
    for (const item of fetched) {
      await db.externalProblemCatalog.upsert({
        where: { externalId: item.externalId },
        update: {
          title: item.title,
          rating: item.rating,
          difficulty: item.difficulty,
          tags: item.tags,
          url: item.url,
          syncedAt: now,
        },
        create: {
          source: "codeforces",
          externalId: item.externalId,
          contestId: item.contestId,
          problemIndex: item.problemIndex,
          title: item.title,
          rating: item.rating,
          difficulty: item.difficulty,
          tags: item.tags,
          url: item.url,
          syncedAt: now,
        },
      });
    }

    const refreshed = await db.externalProblemCatalog.findMany({
      where: {
        source: "codeforces",
        ...(params?.difficulty ? { difficulty: params.difficulty } : {}),
      },
      orderBy: [{ contestId: "desc" }, { rating: "asc" }],
      take: limit,
    });

    return {
      source: "codeforces",
      metadataOnly: true,
      disclaimer,
      cached: false,
      stale: false,
      notice: null,
      problems: refreshed.map((row) => ({
        id: row.id,
        externalId: row.externalId,
        contestId: row.contestId,
        problemIndex: row.problemIndex,
        title: row.title,
        rating: row.rating,
        difficulty:
          row.difficulty === "Easy" || row.difficulty === "Hard"
            ? row.difficulty
            : "Medium",
        tags: row.tags,
        url: row.url,
        syncedAt: row.syncedAt.toISOString(),
      })),
    };
  } catch {
    return {
      source: "codeforces",
      metadataOnly: true,
      disclaimer,
      cached: existing.length > 0,
      stale: true,
      notice:
        existing.length > 0
          ? "Showing cached Codeforces problem links (live refresh unavailable right now)."
          : "Codeforces external practice links are temporarily unavailable.",
      problems: existing.map((row) => ({
        id: row.id,
        externalId: row.externalId,
        contestId: row.contestId,
        problemIndex: row.problemIndex,
        title: row.title,
        rating: row.rating,
        difficulty:
          row.difficulty === "Easy" || row.difficulty === "Hard"
            ? row.difficulty
            : "Medium",
        tags: row.tags,
        url: row.url,
        syncedAt: row.syncedAt.toISOString(),
      })),
    };
  }
}
