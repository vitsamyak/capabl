import "server-only";
import { db } from "@/lib/db";
import type {
  SandboxTestCase,
  SandboxTestCaseResult,
} from "@/lib/sandbox/runner";

export interface MaskedTestCaseResult {
  id: string;
  name: string;
  passed: boolean;
  hidden: boolean;
  actual?: string;
  expected?: string;
  error?: string;
  durationMs: number;
}

export async function findProblemByIdOrSlug(identifier: {
  problemId?: string;
  slug?: string;
}) {
  const where = identifier.problemId
    ? { id: identifier.problemId }
    : identifier.slug
      ? { slug: identifier.slug }
      : null;
  if (!where) return null;

  return db.problem.findUnique({
    where,
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      difficulty: true,
      sampleTestCases: true,
      hiddenTestCases: true,
      starterCode: true,
      supportedLanguages: true,
      isRunnable: true,
      metadataOnly: true,
      licenseVerified: true,
      harnessType: true,
      topics: { select: { topicSlug: true, topicName: true } },
    },
  });
}

export function sanitizeSampleTestCases(rawCases: unknown) {
  const arr = Array.isArray(rawCases)
    ? (rawCases as unknown as SandboxTestCase[])
    : [];
  return arr
    .filter((tc) => !tc.hidden)
    .map((tc) => ({
      id: tc.id,
      name: tc.name,
      kind: tc.kind ?? (tc.fnName ? "function" : tc.stdin !== undefined ? "stdio" : "expression"),
      ...(tc.stdin !== undefined ? { stdin: tc.stdin } : {}),
      ...(tc.expectedStdout !== undefined ? { expectedStdout: tc.expectedStdout } : {}),
      ...(tc.fnName ? { fnName: tc.fnName } : {}),
      ...(Array.isArray(tc.args) ? { args: tc.args } : {}),
      ...(tc.expected !== undefined ? { expected: tc.expected } : {}),
    }));
}

export function maskHiddenTestResults(
  results: SandboxTestCaseResult[],
  allCases: SandboxTestCase[]
): MaskedTestCaseResult[] {
  const hiddenById = new Set(allCases.filter((c) => c.hidden).map((c) => c.id));
  let hiddenIdx = 0;

  return results.map((res) => {
    if (hiddenById.has(res.id)) {
      hiddenIdx += 1;
      return {
        id: res.id,
        name: `Hidden Test Case #${hiddenIdx}`,
        passed: res.passed,
        hidden: true,
        durationMs: res.durationMs,
        ...(res.passed ? {} : { error: "Hidden test assertion failed." }),
      };
    }

    return {
      id: res.id,
      name: res.name,
      passed: res.passed,
      hidden: false,
      actual: res.actual,
      expected: res.expected,
      error: res.error,
      durationMs: res.durationMs,
    };
  });
}
