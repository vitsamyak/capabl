import { mapCodeforcesRatingToDifficulty } from "@/lib/assessments/codeforces";

export interface CodeforcesEnrichmentEntry {
  externalId: string; // e.g. "1492-B"
  contestId: number;
  problemIndex: string;
  title: string;
  rating: number | null;
  difficulty: "Easy" | "Medium" | "Hard";
  tags: string[];
  solvedCount: number | null;
  url: string;
}

const CODEFORCES_PROBLEMSET_URL = "https://codeforces.com/api/problemset.problems";

export function parseCodeforcesUrlToKey(url?: string | null): string | null {
  if (!url) return null;
  const match =
    url.match(/codeforces\.com\/(?:problemset\/problem|contest)\/(\d+)\/(?:problem\/)?([A-Za-z0-9]+)/i);
  if (!match) return null;
  return `${match[1]}-${match[2].toUpperCase()}`;
}

/**
 * Fetches canonical titles, ratings, tags, and solved counts from the official
 * Codeforces Public API so ingested problems never rely on empty/missing metadata.
 */
export async function fetchCodeforcesEnrichmentMap(): Promise<
  Map<string, CodeforcesEnrichmentEntry>
> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const res = await fetch(CODEFORCES_PROBLEMSET_URL, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Codeforces API returned HTTP ${res.status}`);
    }

    const payload = (await res.json()) as {
      status?: string;
      result?: {
        problems?: Array<{
          contestId?: number;
          index?: string;
          name?: string;
          type?: string;
          rating?: number;
          tags?: string[];
        }>;
        problemStatistics?: Array<{
          contestId?: number;
          index?: string;
          solvedCount?: number;
        }>;
      };
    };

    if (payload.status !== "OK" || !Array.isArray(payload.result?.problems)) {
      throw new Error("Unexpected Codeforces problemset API format");
    }

    const solvedMap = new Map<string, number>();
    for (const stat of payload.result.problemStatistics ?? []) {
      if (typeof stat.contestId === "number" && stat.index && typeof stat.solvedCount === "number") {
        solvedMap.set(`${stat.contestId}-${stat.index.toUpperCase()}`, stat.solvedCount);
      }
    }

    const resultMap = new Map<string, CodeforcesEnrichmentEntry>();
    for (const item of payload.result.problems) {
      if (
        typeof item.contestId !== "number" ||
        !item.index ||
        !item.name ||
        item.type !== "PROGRAMMING"
      ) {
        continue;
      }
      const key = `${item.contestId}-${item.index.toUpperCase()}`;
      const rating = typeof item.rating === "number" ? item.rating : null;
      resultMap.set(key, {
        externalId: key,
        contestId: item.contestId,
        problemIndex: item.index.toUpperCase(),
        title: item.name.trim(),
        rating,
        difficulty: mapCodeforcesRatingToDifficulty(rating),
        tags: Array.isArray(item.tags) ? item.tags : [],
        solvedCount: solvedMap.get(key) ?? null,
        url: `https://codeforces.com/problemset/problem/${item.contestId}/${item.index}`,
      });
    }

    return resultMap;
  } finally {
    clearTimeout(timeout);
  }
}
