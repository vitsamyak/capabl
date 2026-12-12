import {
  resolveTacoUpstreamLicense,
  slugifyProblemTitle,
  type CanonicalCandidateProblem,
  type ProblemExampleView,
} from "@/lib/dsa/licensing";
import {
  parseCodeforcesUrlToKey,
  type CodeforcesEnrichmentEntry,
} from "@/lib/dsa/sources/codeforces";
import type { SandboxTestCase } from "@/lib/sandbox/runner";

export interface TacoBatchFetchResult {
  rowsScanned: number;
  excludedByLicense: number;
  candidates: CanonicalCandidateProblem[];
  nextOffset: number;
  hasMore: boolean;
}

interface RawTacoRow {
  id: number | string;
  question?: string | null;
  starter_code?: string | null;
  input_output?: string | null;
  difficulty?: string | null;
  raw_tags?: string | null;
  name?: string | null;
  source?: string | null;
  tags?: string | null;
  url?: string | null;
  time_limit?: string | null;
  memory_limit?: string | null;
  ["Expected Time Complexity"]?: string | null;
  ["Expected Auxiliary Space"]?: string | null;
}

function parsePythonStyleTagArray(raw?: string | null): string[] {
  if (!raw || typeof raw !== "string") return [];
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "[]") return [];
  try {
    const jsonLike = trimmed.replace(/'/g, '"');
    const parsed = JSON.parse(jsonLike);
    if (Array.isArray(parsed)) {
      return parsed.map((v) => String(v).trim()).filter(Boolean);
    }
  } catch {
    return trimmed
      .replace(/^\[|\]$/g, "")
      .split(",")
      .map((s) => s.replace(/['"]/g, "").trim())
      .filter(Boolean);
  }
  return [];
}

function buildStdioStarterCode(): Record<string, string> {
  return {
    typescript: `function solve(input: string): string {
  const lines = input.trim().split(/\\r?\\n/);
  // TODO: Parse lines and return formatted stdout output
  void lines;
  return "";
}`,
    javascript: `function solve(input) {
  const lines = input.trim().split(/\\r?\\n/);
  // TODO: Parse lines and return formatted stdout output
  void lines;
  return "";
}`,
    python: `def solve(input_str: str = "") -> str:
    lines = input_str.strip().splitlines()
    # TODO: Parse lines and return formatted stdout output
    return ""`,
    go: `package main

import (
\t"fmt"
\t"io"
\t"os"
)

func main() {
\tinputBytes, _ := io.ReadAll(os.Stdin)
\t_ = inputBytes
\t// TODO: Write stdout output
\tfmt.Println("")
}`,
  };
}

function extractSections(question: string): {
  description: string;
  inputFormat: string | null;
  outputFormat: string | null;
} {
  const inputSplit = question.split(/\n?-{3,}\s*Input\s*-{3,}\n?/i);
  if (inputSplit.length >= 2) {
    const description = inputSplit[0].trim();
    const rest = inputSplit[1];
    const outputSplit = rest.split(/\n?-{3,}\s*Output\s*-{3,}\n?/i);
    if (outputSplit.length >= 2) {
      const examplesSplit = outputSplit[1].split(
        /\n?-{3,}\s*(?:Examples?|Sample\s+Input|Note)\s*-{3,}\n?/i
      );
      return {
        description: description || question.trim(),
        inputFormat: outputSplit[0].trim() || null,
        outputFormat: examplesSplit[0].trim() || null,
      };
    }
  }
  return {
    description: question.trim(),
    inputFormat: null,
    outputFormat: null,
  };
}

function mapDifficulty(
  rawTacoDiff: string | null | undefined,
  cfRating?: number | null
): "Easy" | "Medium" | "Hard" {
  if (typeof cfRating === "number" && Number.isFinite(cfRating)) {
    if (cfRating <= 1150) return "Easy";
    if (cfRating <= 1700) return "Medium";
    return "Hard";
  }
  const upper = (rawTacoDiff || "").toUpperCase();
  if (upper === "EASY") return "Easy";
  if (upper === "MEDIUM") return "Medium";
  return "Hard";
}

function deriveFallbackTitle(
  row: RawTacoRow,
  sourceKey: string,
  cfEntry?: CodeforcesEnrichmentEntry
): string {
  if (cfEntry?.title) return cfEntry.title;
  if (row.name && row.name.trim().length >= 2) return row.name.trim();

  if (row.url) {
    const cfKey = parseCodeforcesUrlToKey(row.url);
    if (cfKey) return `Codeforces Problem ${cfKey}`;
    const tail = row.url.split("/").filter(Boolean).pop();
    if (tail) return `${sourceKey === "taco_aizu" ? "AOJ" : "DSA"} ${tail}`;
  }
  return `${sourceKey === "taco_aizu" ? "Aizu Archive" : "Algorithmic"} Problem #${row.id}`;
}

export function normalizeTacoRowToCandidate(
  row: RawTacoRow,
  cfLookup: Map<string, CodeforcesEnrichmentEntry>
): {
  excludedByLicense: boolean;
  candidate: CanonicalCandidateProblem | null;
} {
  const upstreamSource = String(row.source || "").trim().toLowerCase();
  const licenseCheck = resolveTacoUpstreamLicense(upstreamSource);
  if (!licenseCheck.allowed) {
    return { excludedByLicense: true, candidate: null };
  }

  const question = typeof row.question === "string" ? row.question.trim() : "";
  if (question.length < 40) {
    return { excludedByLicense: false, candidate: null };
  }

  let ioParsed: {
    fn_name?: string;
    inputs?: unknown[];
    outputs?: unknown[];
  } | null = null;
  try {
    ioParsed = JSON.parse(row.input_output || "{}");
  } catch {
    ioParsed = null;
  }

  if (
    !ioParsed ||
    !Array.isArray(ioParsed.inputs) ||
    !Array.isArray(ioParsed.outputs) ||
    ioParsed.inputs.length === 0 ||
    ioParsed.inputs.length !== ioParsed.outputs.length
  ) {
    return { excludedByLicense: false, candidate: null };
  }

  // Only ingest stdio problems cleanly from TACO (function problems in TACO can involve Python stdin-less types)
  if (typeof ioParsed.fn_name === "string" && ioParsed.fn_name.trim().length > 0) {
    return { excludedByLicense: false, candidate: null };
  }

  const cfKey = parseCodeforcesUrlToKey(row.url);
  const cfEntry = cfKey ? cfLookup.get(cfKey) : undefined;
  const difficulty = mapDifficulty(row.difficulty, cfEntry?.rating);
  if (difficulty === "Hard") {
    return { excludedByLicense: false, candidate: null };
  }

  const title = deriveFallbackTitle(row, licenseCheck.sourceKey, cfEntry);
  const pairs: Array<{ input: string; output: string }> = [];
  for (let idx = 0; idx < ioParsed.inputs.length && pairs.length < 10; idx++) {
    const inp = ioParsed.inputs[idx];
    const out = ioParsed.outputs[idx];
    if (typeof inp !== "string" || typeof out !== "string") continue;
    if (inp.length > 8000 || out.length > 8000) continue;
    pairs.push({ input: inp, output: out });
  }
  if (pairs.length < 1) {
    return { excludedByLicense: false, candidate: null };
  }

  const sampleSplitCount = pairs.length >= 3 ? 2 : 1;
  const testCases: SandboxTestCase[] = pairs.map((p, idx) => ({
    id: `taco-${row.id}-tc-${idx + 1}`,
    name:
      idx < sampleSplitCount
        ? `Sample Case ${idx + 1}`
        : `Hidden Case ${idx - sampleSplitCount + 1}`,
    kind: "stdio",
    stdin: p.input,
    expectedStdout: p.output,
    hidden: idx >= sampleSplitCount,
  }));

  const sampleTestCases = testCases.filter((tc) => !tc.hidden);
  const hiddenTestCases = testCases.filter((tc) => tc.hidden);
  const examples: ProblemExampleView[] = pairs
    .slice(0, sampleSplitCount)
    .map((p) => ({
      input: p.input.trimEnd(),
      output: p.output.trimEnd(),
    }));

  const sections = extractSections(question);
  const limitsParts = [
    row.time_limit ? `Time limit: ${row.time_limit}` : null,
    row.memory_limit ? `Memory limit: ${row.memory_limit}` : null,
  ].filter(Boolean);

  const rawTags = Array.from(
    new Set([
      ...(cfEntry?.tags ?? []),
      ...parsePythonStyleTagArray(row.tags),
      ...parsePythonStyleTagArray(row.raw_tags),
    ])
  );

  const extId = cfKey || `${licenseCheck.sourceKey}-${row.id}`;
  const canonicalUrl =
    (row.url && /^https?:\/\//i.test(row.url) ? row.url.trim() : null) ||
    cfEntry?.url ||
    (licenseCheck.sourceKey === "taco_aizu"
      ? `https://onlinejudge.u-aizu.ac.jp/problems`
      : `https://huggingface.co/datasets/likaixin/TACO-verified`);

  const slugPrefix =
    licenseCheck.sourceKey === "taco_codeforces" ? "cf" : "aoj";
  const slug = `${slugPrefix}-${extId.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${slugifyProblemTitle(title)}`.slice(
    0,
    85
  );

  return {
    excludedByLicense: false,
    candidate: {
      sourceKey: licenseCheck.sourceKey,
      externalId: extId,
      slug,
      title,
      description: sections.description,
      difficulty,
      constraintsText: limitsParts.length > 0 ? limitsParts.join(" • ") : null,
      inputFormat: sections.inputFormat,
      outputFormat: sections.outputFormat,
      examples,
      sampleTestCases,
      hiddenTestCases,
      harnessType: "stdio",
      starterCode: buildStdioStarterCode(),
      supportedLanguages: ["typescript", "javascript", "python", "go"],
      sourcePlatform:
        licenseCheck.sourceKey === "taco_codeforces"
          ? "Codeforces (TACO-verified MIT)"
          : "Aizu Online Judge (TACO-verified MIT)",
      originalUrl: canonicalUrl,
      externalRating: cfEntry?.rating ?? null,
      acceptanceRate: null, // Never fabricate acceptance rate when platform API only gives solve counts
      solvedCountExternal: cfEntry?.solvedCount ?? null,
      timeComplexity: row["Expected Time Complexity"] || null,
      spaceComplexity: row["Expected Auxiliary Space"] || null,
      estimatedMinutes: difficulty === "Easy" ? 15 : 25,
      isRunnable: true,
      metadataOnly: false,
      rawTags,
    },
  };
}

/**
 * Fetches one resumable batch (up to 100 rows) from `likaixin/TACO-verified` via
 * Hugging Face Datasets Server with retry/backoff handling for transient 429/5xx.
 */
export async function fetchTacoVerifiedBatch(params: {
  offset: number;
  length?: number;
  cfLookup: Map<string, CodeforcesEnrichmentEntry>;
}): Promise<TacoBatchFetchResult> {
  const length = Math.min(100, Math.max(10, params.length ?? 50));
  const url = `https://datasets-server.huggingface.co/rows?dataset=likaixin/TACO-verified&config=default&split=train&offset=${params.offset}&length=${length}`;

  let payload: {
    rows?: Array<{ row?: RawTacoRow }>;
    num_rows_total?: number;
  } | null = null;
  let lastErr: unknown = null;

  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(45_000) });
      if (!res.ok) {
        lastErr = new Error(`HTTP ${res.status}`);
        if (res.status === 429 || res.status >= 500) {
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
          continue;
        }
        break;
      }
      payload = (await res.json()) as {
        rows?: Array<{ row?: RawTacoRow }>;
        num_rows_total?: number;
      };
      break;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
    }
  }

  if (!payload) {
    throw new Error(
      `TACO-verified API failed at offset ${params.offset}: ${
        lastErr instanceof Error ? lastErr.message : "network"
      }`
    );
  }
  const rows = payload.rows ?? [];
  const totalRows = payload.num_rows_total ?? 12898;

  const candidates: CanonicalCandidateProblem[] = [];
  let excludedByLicense = 0;

  for (const item of rows) {
    if (!item.row) continue;
    const mapped = normalizeTacoRowToCandidate(item.row, params.cfLookup);
    if (mapped.excludedByLicense) excludedByLicense += 1;
    if (mapped.candidate) candidates.push(mapped.candidate);
  }

  const nextOffset = params.offset + rows.length;
  return {
    rowsScanned: rows.length,
    excludedByLicense,
    candidates,
    nextOffset,
    hasMore: rows.length > 0 && nextOffset < totalRows,
  };
}
