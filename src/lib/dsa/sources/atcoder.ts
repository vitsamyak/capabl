export interface AtCoderMetadataEntry {
  id: string;
  contestId: string;
  title: string;
  difficultyRating: number | null;
  calibratedDifficulty: "Easy" | "Medium" | "Hard";
  url: string;
}

const ATCODER_PROBLEMS_JSON =
  "https://kenkoooo.com/atcoder/resources/problems.json";
const ATCODER_MODELS_JSON =
  "https://kenkoooo.com/atcoder/resources/problem-models.json";

export function mapAtCoderEloToDifficulty(
  elo?: number | null
): "Easy" | "Medium" | "Hard" {
  if (typeof elo !== "number" || !Number.isFinite(elo)) return "Medium";
  if (elo < 800) return "Easy";
  if (elo < 1600) return "Medium";
  return "Hard";
}

/**
 * Fetches MIT-licensed problem metadata and Elo models from kenkoooo/AtCoderProblems.
 * Strictly metadata-only (`metadataOnly: true, isRunnable: false`): never scrapes raw statements.
 */
export async function fetchAtCoderMetadataCatalog(limit = 60): Promise<
  AtCoderMetadataEntry[]
> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    const [problemsRes, modelsRes] = await Promise.all([
      fetch(ATCODER_PROBLEMS_JSON, { signal: controller.signal }),
      fetch(ATCODER_MODELS_JSON, { signal: controller.signal }).catch(() => null),
    ]);

    if (!problemsRes.ok) {
      throw new Error(`AtCoder metadata API returned HTTP ${problemsRes.status}`);
    }

    const rawProblems = (await problemsRes.json()) as Array<{
      id?: string;
      contest_id?: string;
      name?: string;
      title?: string;
    }>;

    const rawModels =
      modelsRes && modelsRes.ok
        ? ((await modelsRes.json()) as Record<
            string,
            { difficulty?: number | null }
          >)
        : {};

    const results: AtCoderMetadataEntry[] = [];
    for (const p of rawProblems) {
      if (results.length >= limit) break;
      if (!p.id || !p.contest_id || !(p.title || p.name)) continue;
      if (!p.contest_id.startsWith("abc")) continue;

      const elo =
        typeof rawModels[p.id]?.difficulty === "number"
          ? rawModels[p.id].difficulty!
          : null;
      results.push({
        id: p.id,
        contestId: p.contest_id,
        title: (p.title || p.name || p.id).trim(),
        difficultyRating: elo,
        calibratedDifficulty: mapAtCoderEloToDifficulty(elo),
        url: `https://atcoder.jp/contests/${p.contest_id}/tasks/${p.id}`,
      });
    }

    return results;
  } finally {
    clearTimeout(timeout);
  }
}
