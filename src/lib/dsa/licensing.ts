import "server-only";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import type { SandboxTestCase } from "@/lib/sandbox/runner";

export interface AuditedSourceDefinition {
  key: string;
  name: string;
  licenseName: string;
  licenseUrl: string;
  redistributionAllowed: boolean;
  attributionText: string;
  termsCheckedAt: Date;
  baseUrl: string;
  isMetadataOnly: boolean;
  auditNotes: string;
}

const CHECKED_DATE = new Date("2026-12-06T00:00:00Z");

export const AUDITED_PROBLEM_SOURCES: readonly AuditedSourceDefinition[] = [
  {
    key: "mbpp",
    name: "Google Research MBPP",
    licenseName: "CC-BY-4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    redistributionAllowed: true,
    attributionText:
      "Google Research Mostly Basic Python Problems (MBPP), licensed under CC-BY-4.0.",
    termsCheckedAt: CHECKED_DATE,
    baseUrl: "https://huggingface.co/datasets/google-research-datasets/mbpp",
    isMetadataOnly: false,
    auditNotes:
      "First-party Google Research benchmark explicitly licensed CC-BY-4.0 allowing redistribution with attribution.",
  },
  {
    key: "exercism",
    name: "Exercism Problem Specifications",
    licenseName: "MIT",
    licenseUrl:
      "https://github.com/exercism/problem-specifications/blob/main/LICENSE",
    redistributionAllowed: true,
    attributionText:
      "Exercism Problem Specifications (MIT License, Copyright Exercism).",
    termsCheckedAt: CHECKED_DATE,
    baseUrl: "https://github.com/exercism/problem-specifications",
    isMetadataOnly: false,
    auditNotes:
      "First-party MIT-licensed exercise specifications and canonical-data.json test suites.",
  },
  {
    key: "taco_aizu",
    name: "Aizu Online Judge (via TACO-verified MIT)",
    licenseName: "MIT / AOJ Public Contest & CC Archive",
    licenseUrl: "https://huggingface.co/datasets/likaixin/TACO-verified",
    redistributionAllowed: true,
    attributionText:
      "Aizu Online Judge (University of Aizu) problem curated in MIT-licensed likaixin/TACO-verified.",
    termsCheckedAt: CHECKED_DATE,
    baseUrl: "https://onlinejudge.u-aizu.ac.jp",
    isMetadataOnly: false,
    auditNotes:
      "University of Aizu academic archive problems with MIT dataset curation & verified test suites.",
  },
  {
    key: "taco_codeforces",
    name: "Codeforces (via TACO-verified MIT & Official CF API)",
    licenseName: "MIT (TACO-verified curation) + ODC-By 4.0",
    licenseUrl: "https://huggingface.co/datasets/likaixin/TACO-verified",
    redistributionAllowed: true,
    attributionText:
      "Codeforces problem archive curated under MIT (TACO-verified) / ODC-By 4.0 (open-r1/codeforces) and enriched via Official Codeforces API.",
    termsCheckedAt: CHECKED_DATE,
    baseUrl: "https://codeforces.com",
    isMetadataOnly: false,
    auditNotes:
      "Enriched with Official Codeforces API ratings, canonical titles, tags, and solved counts; attributed back to canonical codeforces.com URL.",
  },
  {
    key: "open_r1_codeforces",
    name: "Open-R1 Codeforces (ODC-By 4.0)",
    licenseName: "ODC-By-4.0",
    licenseUrl: "https://huggingface.co/datasets/open-r1/codeforces",
    redistributionAllowed: true,
    attributionText:
      "Codeforces problem dataset curated by Open-R1 under ODC-By 4.0 with original Codeforces URL attribution.",
    termsCheckedAt: CHECKED_DATE,
    baseUrl: "https://huggingface.co/datasets/open-r1/codeforces",
    isMetadataOnly: false,
    auditNotes:
      "Open Data Commons Attribution (ODC-By 4.0) explicitly verified on dataset card.",
  },
  {
    key: "codeforces_api_metadata",
    name: "Official Codeforces API (Metadata Only)",
    licenseName: "Codeforces Public API Terms",
    licenseUrl: "https://codeforces.com/apiHelp",
    redistributionAllowed: true,
    attributionText:
      "Metadata index from Official Codeforces API (opens externally; non-runnable).",
    termsCheckedAt: CHECKED_DATE,
    baseUrl: "https://codeforces.com/apiHelp",
    isMetadataOnly: true,
    auditNotes: "API serves metadata/statistics only; never marked runnable.",
  },
  {
    key: "atcoder_kenkoooo_metadata",
    name: "AtCoder Problems (Kenkoooo MIT Metadata)",
    licenseName: "MIT",
    licenseUrl: "https://github.com/kenkoooo/AtCoderProblems/blob/master/LICENSE",
    redistributionAllowed: true,
    attributionText:
      "AtCoder Problems metadata & difficulty calibration via kenkoooo/AtCoderProblems (MIT).",
    termsCheckedAt: CHECKED_DATE,
    baseUrl: "https://kenkoooo.com/atcoder",
    isMetadataOnly: true,
    auditNotes:
      "Kenkoooo dataset is MIT for problem metadata/ratings; scraped full AtCoder statements remain excluded due to AtCoder data licensing.",
  },
  // Explicitly blocked platforms / unclear redistribution rights:
  {
    key: "blocked_leetcode",
    name: "LeetCode (Excluded)",
    licenseName: "Proprietary / Restricted",
    licenseUrl: "https://leetcode.com/terms/",
    redistributionAllowed: false,
    attributionText: "Excluded per platform ToS and anti-scraping policy.",
    termsCheckedAt: CHECKED_DATE,
    baseUrl: "https://leetcode.com",
    isMetadataOnly: true,
    auditNotes: "Explicitly blocked from all ingestion.",
  },
  {
    key: "blocked_atcoder_scrape",
    name: "AtCoder Raw Scraped Statements (Excluded)",
    licenseName: "AtCoder Commercial Dataset Policy",
    licenseUrl: "https://atcoder.jp",
    redistributionAllowed: false,
    attributionText:
      "Excluded — AtCoder restricts wholesale redistribution of scraped statements.",
    termsCheckedAt: CHECKED_DATE,
    baseUrl: "https://atcoder.jp",
    isMetadataOnly: true,
    auditNotes: "Raw statement text excluded; only MIT kenkoooo metadata used.",
  },
  {
    key: "blocked_unclear_platforms",
    name: "Restricted/Unclear Upstream Platforms (Excluded)",
    licenseName: "Unclear / Platform ToS Restricted",
    licenseUrl: "",
    redistributionAllowed: false,
    attributionText:
      "Excluded — unclear or restrictive upstream redistribution permissions.",
    termsCheckedAt: CHECKED_DATE,
    baseUrl: "",
    isMetadataOnly: true,
    auditNotes:
      "Covers codechef, codewars, hackerrank, hackerearth, geeksforgeeks until explicit open redistribution rights are verified.",
  },
];

const SOURCE_BY_KEY = new Map<string, AuditedSourceDefinition>(
  AUDITED_PROBLEM_SOURCES.map((s) => [s.key, s])
);

export function getAuditedSource(key: string): AuditedSourceDefinition | undefined {
  return SOURCE_BY_KEY.get(key);
}

/**
 * Maps an upstream TACO source identifier to an audited CAPABL source key.
 * Rejects leetcode, raw atcoder scrapes, and platforms with unclear redistribution permissions.
 */
export function resolveTacoUpstreamLicense(rawUpstreamSource: string): {
  allowed: boolean;
  sourceKey: string;
  reason?: string;
} {
  const normalized = rawUpstreamSource.trim().toLowerCase();
  if (normalized === "codeforces") {
    return { allowed: true, sourceKey: "taco_codeforces" };
  }
  if (normalized === "aizu") {
    return { allowed: true, sourceKey: "taco_aizu" };
  }
  if (normalized === "leetcode") {
    return {
      allowed: false,
      sourceKey: "blocked_leetcode",
      reason: "LeetCode problems are strictly excluded.",
    };
  }
  if (normalized === "atcoder") {
    return {
      allowed: false,
      sourceKey: "blocked_atcoder_scrape",
      reason:
        "Scraped AtCoder problem statements are excluded due to AtCoder dataset licensing terms.",
    };
  }
  return {
    allowed: false,
    sourceKey: "blocked_unclear_platforms",
    reason: `Upstream source '${normalized || "unknown"}' lacks verified redistribution approval.`,
  };
}

export function verifySourceEligibleForRunnableIngestion(
  sourceKey: string
): AuditedSourceDefinition | null {
  const src = SOURCE_BY_KEY.get(sourceKey);
  if (!src || !src.redistributionAllowed || src.isMetadataOnly) {
    return null;
  }
  return src;
}

export async function ensureProblemSourcesSeeded(): Promise<Map<string, string>> {
  const idByKey = new Map<string, string>();
  for (const src of AUDITED_PROBLEM_SOURCES) {
    const saved = await db.problemSource.upsert({
      where: { key: src.key },
      update: {
        name: src.name,
        licenseName: src.licenseName,
        licenseUrl: src.licenseUrl || null,
        redistributionAllowed: src.redistributionAllowed,
        attributionText: src.attributionText,
        termsCheckedAt: src.termsCheckedAt,
        baseUrl: src.baseUrl || null,
        isMetadataOnly: src.isMetadataOnly,
      },
      create: {
        key: src.key,
        name: src.name,
        licenseName: src.licenseName,
        licenseUrl: src.licenseUrl || null,
        redistributionAllowed: src.redistributionAllowed,
        attributionText: src.attributionText,
        termsCheckedAt: src.termsCheckedAt,
        baseUrl: src.baseUrl || null,
        isMetadataOnly: src.isMetadataOnly,
      },
      select: { id: true, key: true },
    });
    idByKey.set(saved.key, saved.id);
  }
  return idByKey;
}

export interface ProblemExampleView {
  input: string;
  output: string;
  explanation?: string;
}

export interface CanonicalCandidateProblem {
  sourceKey: string;
  externalId: string;
  slug: string;
  title: string;
  description: string;
  difficulty: "Easy" | "Medium" | "Hard";
  constraintsText: string | null;
  inputFormat: string | null;
  outputFormat: string | null;
  examples: ProblemExampleView[];
  sampleTestCases: SandboxTestCase[];
  hiddenTestCases: SandboxTestCase[];
  harnessType: "stdio" | "function" | "expression" | "none";
  starterCode: Record<string, string>;
  supportedLanguages: string[];
  sourcePlatform: string;
  originalUrl: string;
  externalRating: number | null;
  acceptanceRate: number | null;
  solvedCountExternal: number | null;
  timeComplexity: string | null;
  spaceComplexity: string | null;
  estimatedMinutes: number | null;
  isRunnable: boolean;
  metadataOnly: boolean;
  rawTags: string[];
}

export function slugifyProblemTitle(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function computeProblemContentHash(
  title: string,
  description: string
): string {
  const normTitle = title.toLowerCase().replace(/[^a-z0-9]/g, "");
  const normDesc = description
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 600);
  return crypto
    .createHash("sha256")
    .update(`${normTitle}|${normDesc}`, "utf8")
    .digest("hex");
}

/**
 * Enforces the 4-part completeness and licensing gate before any problem can be marked
 * `isRunnable: true` or counted toward the 1,000-problem target.
 */
export function validateQualifiedRunnableProblem(
  candidate: CanonicalCandidateProblem
): { qualified: boolean; licenseVerified: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const sourceDef = verifySourceEligibleForRunnableIngestion(candidate.sourceKey);
  const licenseVerified = Boolean(sourceDef);

  if (!licenseVerified) {
    reasons.push("Source lacks verified open redistribution permissions.");
  }
  if (candidate.metadataOnly) {
    reasons.push("Problem is flagged metadata-only.");
  }
  if (candidate.title.trim().length < 2) {
    reasons.push("Missing problem title.");
  }
  if (candidate.description.trim().length < 30) {
    reasons.push("Missing or incomplete problem description.");
  }
  if (!candidate.originalUrl || !/^https?:\/\//i.test(candidate.originalUrl)) {
    reasons.push("Missing verified canonical source URL.");
  }
  if (
    candidate.harnessType !== "stdio" &&
    candidate.harnessType !== "function" &&
    candidate.harnessType !== "expression"
  ) {
    reasons.push("Unsupported execution harness.");
  }
  if (candidate.sampleTestCases.length < 1) {
    reasons.push("Missing executable sample test cases.");
  }
  if (
    !candidate.starterCode ||
    typeof candidate.starterCode.typescript !== "string" ||
    candidate.starterCode.typescript.trim().length < 10
  ) {
    reasons.push("Missing starter code.");
  }

  return {
    qualified: reasons.length === 0,
    licenseVerified,
    reasons,
  };
}
