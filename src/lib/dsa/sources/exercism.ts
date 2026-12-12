import {
  slugifyProblemTitle,
  type CanonicalCandidateProblem,
  type ProblemExampleView,
} from "@/lib/dsa/licensing";
import type { SandboxTestCase } from "@/lib/sandbox/runner";

const EXERCISM_TREE_URL =
  "https://api.github.com/repos/exercism/problem-specifications/git/trees/main?recursive=1";
const EXERCISM_RAW_BASE =
  "https://raw.githubusercontent.com/exercism/problem-specifications/main/exercises";

interface ExercismCaseNode {
  uuid?: string;
  description?: string;
  property?: string;
  input?: Record<string, unknown>;
  expected?: unknown;
  cases?: ExercismCaseNode[];
}

function flattenExercismCases(nodes: ExercismCaseNode[]): ExercismCaseNode[] {
  const out: ExercismCaseNode[] = [];
  for (const node of nodes) {
    if (Array.isArray(node.cases)) {
      out.push(...flattenExercismCases(node.cases));
    } else if (
      node.property &&
      node.input &&
      node.expected !== undefined &&
      !(typeof node.expected === "object" && node.expected !== null && "error" in (node.expected as Record<string, unknown>))
    ) {
      out.push(node);
    }
  }
  return out;
}

function toSnakeCase(camel: string): string {
  return camel.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
}

export async function fetchExercismCandidateProblems(
  maxExercises = 55
): Promise<CanonicalCandidateProblem[]> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
  };
  if (process.env.GITHUB_TOKEN?.trim()) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }

  let exerciseSlugs: string[] = [];
  try {
    const treeRes = await fetch(EXERCISM_TREE_URL, {
      headers,
      signal: AbortSignal.timeout(10_000),
    });
    if (!treeRes.ok) return [];
    const treeJson = (await treeRes.json()) as {
      tree?: Array<{ path?: string }>;
    };
    const hasCanon = new Set<string>();
    const hasDesc = new Set<string>();
    for (const item of treeJson.tree ?? []) {
      const m = item.path?.match(/^exercises\/([^/]+)\/(canonical-data\.json|description\.md)$/);
      if (!m) continue;
      if (m[2] === "canonical-data.json") hasCanon.add(m[1]);
      if (m[2] === "description.md") hasDesc.add(m[1]);
    }
    exerciseSlugs = Array.from(hasCanon)
      .filter((slug) => hasDesc.has(slug))
      .slice(0, maxExercises);
  } catch {
    return [];
  }

  const collected: CanonicalCandidateProblem[] = [];

  for (const exSlug of exerciseSlugs) {
    try {
      const [descRes, canonRes] = await Promise.all([
        fetch(`${EXERCISM_RAW_BASE}/${exSlug}/description.md`, {
          signal: AbortSignal.timeout(8_000),
        }),
        fetch(`${EXERCISM_RAW_BASE}/${exSlug}/canonical-data.json`, {
          signal: AbortSignal.timeout(8_000),
        }),
      ]);
      if (!descRes.ok || !canonRes.ok) continue;

      const [description, canon] = await Promise.all([
        descRes.text(),
        canonRes.json() as Promise<{
          exercise?: string;
          cases?: ExercismCaseNode[];
        }>,
      ]);

      const flatCases = flattenExercismCases(canon.cases ?? []);
      if (flatCases.length < 2) continue;

      const primaryProp = flatCases[0].property!;
      const uniform = flatCases.filter((c) => c.property === primaryProp);
      if (uniform.length < 2) continue;

      const argKeys = Object.keys(uniform[0].input || {});
      const testCases: SandboxTestCase[] = uniform.slice(0, 10).map((c, idx) => ({
        id: `ex-${exSlug}-tc-${idx + 1}`,
        name:
          c.description ||
          (idx < 2 ? `Sample Case ${idx + 1}` : `Hidden Case ${idx - 1}`),
        kind: "function",
        fnName: primaryProp,
        args: argKeys.map((k) => c.input?.[k]),
        expected: c.expected,
        hidden: idx >= 2,
      }));

      const sampleTestCases = testCases.filter((t) => !t.hidden);
      const hiddenTestCases = testCases.filter((t) => t.hidden);
      const examples: ProblemExampleView[] = sampleTestCases.map((tc) => ({
        input: `${primaryProp}(${(tc.args || []).map((a) => JSON.stringify(a)).join(", ")})`,
        output: JSON.stringify(tc.expected),
      }));

      const title = exSlug
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
      const pyFn = toSnakeCase(primaryProp);

      collected.push({
        sourceKey: "exercism",
        externalId: exSlug,
        slug: `exercism-${slugifyProblemTitle(exSlug)}`,
        title,
        description: `${description.trim()}\n\nImplement \`${primaryProp}\` in TypeScript/JavaScript (or \`${pyFn}\` in Python).`,
        difficulty: uniform.length >= 6 || description.length > 1400 ? "Medium" : "Easy",
        constraintsText: "MIT-licensed Exercism problem specification",
        inputFormat: argKeys.length ? `Parameters: ${argKeys.join(", ")}` : null,
        outputFormat: "Return value matching expected output.",
        examples,
        sampleTestCases,
        hiddenTestCases,
        harnessType: "function",
        starterCode: {
          typescript: `function ${primaryProp}(${argKeys.map((k) => `${k}: any`).join(", ")}): any {\n  // TODO: Implement ${title}\n  return null;\n}`,
          javascript: `function ${primaryProp}(${argKeys.join(", ")}) {\n  // TODO: Implement ${title}\n  return null;\n}`,
          python: `def ${pyFn}(${argKeys.map((k) => toSnakeCase(k)).join(", ")}):\n    # TODO: Implement ${title}\n    return None`,
          go: `package main\n\nfunc ${primaryProp.charAt(0).toUpperCase() + primaryProp.slice(1)}(${argKeys.map((k) => `${k} interface{}`).join(", ")}) interface{} {\n\treturn nil\n}`,
        },
        supportedLanguages: ["typescript", "javascript", "python", "go"],
        sourcePlatform: "Exercism",
        originalUrl: `https://github.com/exercism/problem-specifications/tree/main/exercises/${exSlug}`,
        externalRating: null,
        acceptanceRate: null,
        solvedCountExternal: null,
        timeComplexity: null,
        spaceComplexity: null,
        estimatedMinutes: 15,
        isRunnable: true,
        metadataOnly: false,
        rawTags: [title, description.slice(0, 400)],
      });
    } catch {
      continue;
    }
  }

  return collected;
}
