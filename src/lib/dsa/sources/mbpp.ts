import {
  slugifyProblemTitle,
  type CanonicalCandidateProblem,
  type ProblemExampleView,
} from "@/lib/dsa/licensing";
import type { SandboxTestCase } from "@/lib/sandbox/runner";

const MBPP_SPLITS = [
  { split: "train", maxRows: 374 },
  { split: "test", maxRows: 500 },
  { split: "validation", maxRows: 90 },
  { split: "prompt", maxRows: 10 },
] as const;

interface RawMbppRow {
  task_id: number;
  text: string;
  code: string;
  test_list: string[];
  test_setup_code?: string;
  challenge_test_list?: string[];
}

function toCamelCase(name: string): string {
  return name.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

/**
 * Safely parses simple Python literal syntax (ints, floats, strings, booleans, None, lists, tuples)
 * into JSON-compatible values without ever invoking eval or supporting custom Python expressions.
 */
export function parseSafePythonLiteral(rawExpr: string): { ok: true; value: unknown } | { ok: false } {
  const s = rawExpr.trim();
  if (!s) return { ok: false };

  let i = 0;
  function skipWs() {
    while (i < s.length && /\s/.test(s[i])) i++;
  }

  function parseValue(): unknown {
    skipWs();
    if (i >= s.length) throw new Error("EOF");

    const ch = s[i];
    if (ch === "'" || ch === '"') {
      return parseString(ch);
    }
    if (ch === "[" || ch === "(") {
      return parseSeq(ch === "[" ? "]" : ")");
    }
    if (ch === "-" || ch === "+" || (ch >= "0" && ch <= "9")) {
      return parseNumber();
    }
    if (s.startsWith("True", i) && !isIdentChar(s[i + 4])) {
      i += 4;
      return true;
    }
    if (s.startsWith("False", i) && !isIdentChar(s[i + 5])) {
      i += 5;
      return false;
    }
    if (s.startsWith("None", i) && !isIdentChar(s[i + 4])) {
      i += 4;
      return null;
    }
    throw new Error("Unsupported token");
  }

  function isIdentChar(c: string | undefined): boolean {
    return Boolean(c && /[A-Za-z0-9_]/.test(c));
  }

  function parseString(quote: string): string {
    i++; // consume quote
    let out = "";
    while (i < s.length) {
      const c = s[i++];
      if (c === "\\") {
        if (i >= s.length) throw new Error("Bad escape");
        const esc = s[i++];
        if (esc === "n") out += "\n";
        else if (esc === "t") out += "\t";
        else if (esc === "r") out += "\r";
        else if (esc === "\\" || esc === "'" || esc === '"') out += esc;
        else throw new Error("Unsupported escape");
      } else if (c === quote) {
        return out;
      } else {
        out += c;
      }
    }
    throw new Error("Unterminated string");
  }

  function parseNumber(): number {
    const start = i;
    if (s[i] === "-" || s[i] === "+") i++;
    let digits = 0;
    while (i < s.length && /[0-9]/.test(s[i])) {
      i++;
      digits++;
    }
    if (s[i] === ".") {
      i++;
      while (i < s.length && /[0-9]/.test(s[i])) {
        i++;
        digits++;
      }
    }
    if (digits === 0) throw new Error("Invalid number");
    const num = Number(s.slice(start, i));
    if (!Number.isFinite(num)) throw new Error("Non-finite number");
    return num;
  }

  function parseSeq(closeChar: "]" | ")"): unknown {
    i++; // consume '[' or '('
    skipWs();
    const items: unknown[] = [];
    let hadTrailingComma = false;
    if (s[i] === closeChar) {
      i++;
      return [];
    }
    while (i < s.length) {
      items.push(parseValue());
      skipWs();
      if (s[i] === ",") {
        i++;
        hadTrailingComma = true;
        skipWs();
        if (s[i] === closeChar) {
          i++;
          return items;
        }
      } else if (s[i] === closeChar) {
        i++;
        if (closeChar === ")" && items.length === 1 && !hadTrailingComma) {
          return items[0];
        }
        return items;
      } else {
        throw new Error("Expected comma or close");
      }
    }
    throw new Error("Unclosed sequence");
  }

  try {
    const value = parseValue();
    skipWs();
    if (i !== s.length) return { ok: false };
    return { ok: true, value };
  } catch {
    return { ok: false };
  }
}

export function parseMbppAssertLine(line: string): {
  fnName: string;
  args: unknown[];
  expected: unknown;
} | null {
  const trimmed = line.trim();
  const assertMatch = trimmed.match(/^assert\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/);
  if (!assertMatch) return null;
  const fnName = assertMatch[1];

  // Find matching ')' for the function call arguments outside string literals
  let pos = assertMatch[0].length - 1; // at '('
  let depth = 0;
  let quote: string | null = null;
  let callEnd = -1;
  while (pos < trimmed.length) {
    const c = trimmed[pos];
    if (quote) {
      if (c === "\\") pos++;
      else if (c === quote) quote = null;
    } else {
      if (c === "'" || c === '"') quote = c;
      else if (c === "(") depth++;
      else if (c === ")") {
        depth--;
        if (depth === 0) {
          callEnd = pos;
          break;
        }
      }
    }
    pos++;
  }
  if (callEnd === -1) return null;

  const argsRaw = trimmed.slice(assertMatch[0].length, callEnd).trim();
  const rest = trimmed.slice(callEnd + 1).trim();
  if (!rest.startsWith("==")) return null;
  const expectedRaw = rest.slice(2).trim();

  const parsedArgsWrap = parseSafePythonLiteral(`[${argsRaw}]`);
  const parsedExpected = parseSafePythonLiteral(expectedRaw);
  if (!parsedArgsWrap.ok || !parsedExpected.ok || !Array.isArray(parsedArgsWrap.value)) {
    return null;
  }

  return {
    fnName,
    args: parsedArgsWrap.value,
    expected: parsedExpected.value,
  };
}

function extractPythonSignature(
  code: string,
  targetFn: string
): { params: string[]; lineCount: number } {
  const regex = new RegExp(`def\\s+${targetFn}\\s*\\(([^)]*)\\)`);
  const match = code.match(regex);
  const rawParams = match?.[1]
    ? match[1]
        .split(",")
        .map((p) => p.split(":")[0].split("=")[0].trim())
        .filter(Boolean)
    : [];
  const lineCount = code.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
  return { params: rawParams, lineCount };
}

function buildFunctionStarterCode(fnName: string, params: string[]): Record<string, string> {
  const camel = toCamelCase(fnName);
  const safeParams = params.length > 0 ? params : ["arg0"];
  const tsParams = safeParams.map((p) => `${toCamelCase(p)}: any`).join(", ");
  const jsParams = safeParams.map((p) => toCamelCase(p)).join(", ");
  const pyParams = safeParams.join(", ");
  const goFn = camel.charAt(0).toUpperCase() + camel.slice(1);

  return {
    typescript: `function ${camel}(${tsParams}): any {\n  // TODO: Implement your solution\n  return null;\n}`,
    javascript: `function ${camel}(${jsParams}) {\n  // TODO: Implement your solution\n  return null;\n}`,
    python: `def ${fnName}(${pyParams}):\n    # TODO: Implement your solution\n    return None`,
    go: `package main\n\nfunc ${goFn}(${safeParams.map((p) => `${toCamelCase(p)} interface{}`).join(", ")}) interface{} {\n\t// TODO: Implement your solution\n\treturn nil\n}`,
  };
}

function deriveMbppTitle(text: string, fnName: string): string {
  const cleaned = text
    .replace(/^write a (?:python )?function to\s+/i, "")
    .replace(/[.!?]+$/, "")
    .trim();
  if (cleaned.length >= 6 && cleaned.length <= 72) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  return fnName
    .split("_")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function classifyMbppDifficulty(text: string, lineCount: number): "Easy" | "Medium" {
  const lower = text.toLowerCase();
  if (
    lineCount >= 11 ||
    /\b(dynamic programming|binary tree|bst|graph|shortest|subsequence|knapsack|matrix|recursion|backtrack|heap|trie|interval)\b/.test(
      lower
    )
  ) {
    return "Medium";
  }
  return "Easy";
}

export async function fetchMbppCandidateProblems(
  maxTotal = 974
): Promise<CanonicalCandidateProblem[]> {
  const collected: CanonicalCandidateProblem[] = [];

  for (const { split, maxRows } of MBPP_SPLITS) {
    if (collected.length >= maxTotal) break;
    let offset = 0;
    const pageLen = 100;

    while (offset < maxRows && collected.length < maxTotal) {
      const url = `https://datasets-server.huggingface.co/rows?dataset=google-research-datasets/mbpp&config=full&split=${split}&offset=${offset}&length=${pageLen}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(12_000) });
      if (!res.ok) break;
      const json = (await res.json()) as {
        rows?: Array<{ row?: RawMbppRow }>;
      };
      const rows = json.rows ?? [];
      if (rows.length === 0) break;

      for (const entry of rows) {
        const row = entry.row;
        if (!row || typeof row.text !== "string") continue;
        if (row.test_setup_code && row.test_setup_code.trim().length > 0) continue;

        const allAssertLines = [
          ...(Array.isArray(row.test_list) ? row.test_list : []),
          ...(Array.isArray(row.challenge_test_list) ? row.challenge_test_list : []),
        ];
        const parsedTests = allAssertLines
          .map((line) => parseMbppAssertLine(line))
          .filter((item): item is NonNullable<typeof item> => item !== null);

        if (parsedTests.length < 2) continue;
        const primaryFn = parsedTests[0].fnName;
        const uniformTests = parsedTests.filter((t) => t.fnName === primaryFn);
        if (uniformTests.length < 2) continue;

        const sig = extractPythonSignature(row.code || "", primaryFn);
        const testCases: SandboxTestCase[] = uniformTests.map((t, idx) => ({
          id: `mbpp-${row.task_id}-tc-${idx + 1}`,
          name: idx < 2 ? `Sample Case ${idx + 1}` : `Hidden Case ${idx - 1}`,
          kind: "function",
          fnName: primaryFn,
          args: t.args,
          expected: t.expected,
          hidden: idx >= 2,
        }));

        const sampleTestCases = testCases.filter((t) => !t.hidden);
        const hiddenTestCases = testCases.filter((t) => t.hidden);
        const examples: ProblemExampleView[] = sampleTestCases.map((tc) => ({
          input: `${toCamelCase(primaryFn)}(${(tc.args || []).map((a) => JSON.stringify(a)).join(", ")})`,
          output: JSON.stringify(tc.expected),
        }));

        const title = deriveMbppTitle(row.text, primaryFn);
        const slug = `mbpp-${row.task_id}-${slugifyProblemTitle(title)}`.slice(0, 80);

        collected.push({
          sourceKey: "mbpp",
          externalId: `mbpp-${row.task_id}`,
          slug,
          title,
          description: `${row.text.trim()}\n\nImplement \`${toCamelCase(primaryFn)}\` in TypeScript/JavaScript (or \`${primaryFn}\` in Python) so all test cases return the expected value.`,
          difficulty: classifyMbppDifficulty(row.text, sig.lineCount),
          constraintsText: "Time limit: 2.5s • Pure algorithmic function evaluation",
          inputFormat: `Arguments: ${sig.params.length ? sig.params.join(", ") : "see examples"}`,
          outputFormat: "Return value matching the expected JSON-serializable result.",
          examples,
          sampleTestCases,
          hiddenTestCases,
          harnessType: "function",
          starterCode: buildFunctionStarterCode(primaryFn, sig.params),
          supportedLanguages: ["typescript", "javascript", "python", "go"],
          sourcePlatform: "Google Research MBPP",
          originalUrl: `https://huggingface.co/datasets/google-research-datasets/mbpp#task-${row.task_id}`,
          externalRating: null,
          acceptanceRate: null,
          solvedCountExternal: null,
          timeComplexity: null,
          spaceComplexity: null,
          estimatedMinutes: sig.lineCount >= 11 ? 20 : 12,
          isRunnable: true,
          metadataOnly: false,
          rawTags: [row.text],
        });
      }

      offset += rows.length;
    }
  }

  return collected;
}
