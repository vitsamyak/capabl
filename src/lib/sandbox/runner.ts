import { spawnSync } from "node:child_process";
import type { ArenaLanguage } from "@/lib/validation";

export interface SandboxTestCase {
  id: string;
  name: string;
  expression: string;
  expected: unknown;
  hidden?: boolean;
}

export interface SandboxTestCaseResult {
  id: string;
  name: string;
  passed: boolean;
  actual?: string;
  expected?: string;
  error?: string;
  durationMs: number;
}

export interface SandboxExecutionResponse {
  status: "passed" | "failed" | "timeout" | "error" | "sandbox_unavailable";
  mode: "remote-sandbox" | "node-permission-sandbox" | "unavailable";
  language: ArenaLanguage;
  passedCount: number;
  totalCount: number;
  results: SandboxTestCaseResult[];
  stdout: string;
  stderr: string;
  durationMs: number;
  error?: string;
}

const RESULT_MARKER = "__CAPABL_SANDBOX_RESULT__";
const EXECUTION_TIMEOUT_MS = 2500;
const MAX_OUTPUT_BYTES = 65536;

export function buildNodeHarness(
  code: string,
  testCases: SandboxTestCase[]
): string {
  const serializedCases = JSON.stringify(
    testCases.map((tc) => ({
      id: tc.id,
      name: tc.name,
      expression: tc.expression,
      expected: tc.expected,
    }))
  );

  // Neutralize network globals cleanly while Node --permission enforces OS-level denials
  return `
"use strict";
const __CAPABL_LOG = [];
const __origLog = console.log;
console.log = (...args) => {
  if (__CAPABL_LOG.length < 30) {
    __CAPABL_LOG.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "));
  }
};
try {
  Object.defineProperty(globalThis, "fetch", { value: undefined, configurable: false, writable: false });
} catch {}
try {
  Object.defineProperty(globalThis, "WebSocket", { value: undefined, configurable: false, writable: false });
} catch {}

// === Candidate Submission ===
${code}
// === End Candidate Submission ===

const __CAPABL_CASES = ${serializedCases};
const __CAPABL_RESULTS = [];

function __capablDeepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

for (const tc of __CAPABL_CASES) {
  const t0 = Date.now();
  try {
    // Expressions come strictly from server-owned challenge catalog (never user input)
    let actual;
    switch (tc.id) {
${testCases
  .map(
    (tc) =>
      `      case ${JSON.stringify(tc.id)}: { actual = (() => { ${tc.expression} })(); break; }`
  )
  .join("\n")}
      default:
        throw new Error("Unknown test case id");
    }
    const passed = __capablDeepEqual(actual, tc.expected);
    __CAPABL_RESULTS.push({
      id: tc.id,
      name: tc.name,
      passed,
      actual: JSON.stringify(actual),
      expected: JSON.stringify(tc.expected),
      durationMs: Math.max(1, Date.now() - t0),
    });
  } catch (err) {
    __CAPABL_RESULTS.push({
      id: tc.id,
      name: tc.name,
      passed: false,
      expected: JSON.stringify(tc.expected),
      error: err && err.message ? String(err.message) : String(err),
      durationMs: Math.max(1, Date.now() - t0),
    });
  }
}

process.stdout.write(${JSON.stringify(RESULT_MARKER)} + JSON.stringify({ results: __CAPABL_RESULTS, logs: __CAPABL_LOG }));
`;
}

async function runViaRemoteSandbox(params: {
  sandboxUrl: string;
  language: ArenaLanguage;
  code: string;
  testCases: SandboxTestCase[];
}): Promise<SandboxExecutionResponse> {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(params.sandboxUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        language: params.language,
        code: params.code,
        testCases: params.testCases,
      }),
    });
    clearTimeout(timer);

    if (!res.ok) {
      return {
        status: "error",
        mode: "remote-sandbox",
        language: params.language,
        passedCount: 0,
        totalCount: params.testCases.length,
        results: [],
        stdout: "",
        stderr: `Remote sandbox returned HTTP ${res.status}`,
        durationMs: Date.now() - start,
        error: "Remote sandbox service failed to execute submission.",
      };
    }

    const data = (await res.json()) as {
      results?: SandboxTestCaseResult[];
      stdout?: string;
      stderr?: string;
    };
    const results = Array.isArray(data.results) ? data.results : [];
    const passedCount = results.filter((r) => r.passed).length;

    return {
      status: passedCount === params.testCases.length ? "passed" : "failed",
      mode: "remote-sandbox",
      language: params.language,
      passedCount,
      totalCount: params.testCases.length,
      results,
      stdout: data.stdout || "",
      stderr: data.stderr || "",
      durationMs: Date.now() - start,
    };
  } catch {
    return {
      status: "error",
      mode: "remote-sandbox",
      language: params.language,
      passedCount: 0,
      totalCount: params.testCases.length,
      results: [],
      stdout: "",
      stderr: "Unable to reach configured SANDBOX_API_URL.",
      durationMs: Date.now() - start,
      error: "Remote sandbox connection failed.",
    };
  }
}

export async function runCodeInSandbox(params: {
  language: ArenaLanguage;
  code: string;
  testCases: SandboxTestCase[];
}): Promise<SandboxExecutionResponse> {
  const { language, code, testCases } = params;
  const remoteUrl = process.env.SANDBOX_API_URL?.trim();

  if (remoteUrl) {
    return runViaRemoteSandbox({
      sandboxUrl: remoteUrl,
      language,
      code,
      testCases,
    });
  }

  // Only execute JS/TS locally inside Node --permission isolation.
  // Never invoke unsandboxed python3/go shells or fake passes when SANDBOX_API_URL is unset.
  if (language !== "typescript" && language !== "javascript") {
    return {
      status: "sandbox_unavailable",
      mode: "unavailable",
      language,
      passedCount: 0,
      totalCount: testCases.length,
      results: [],
      stdout: "",
      stderr: "",
      durationMs: 0,
      error: `Isolated ${language} execution requires SANDBOX_API_URL (remote container runner). Switch to TypeScript or JavaScript for local Node --permission sandbox execution.`,
    };
  }

  const inputType =
    language === "typescript" ? "commonjs-typescript" : "commonjs";
  const harness = buildNodeHarness(code, testCases);
  const t0 = Date.now();

  const child = spawnSync(
    process.execPath,
    [
      "--permission",
      "--disallow-code-generation-from-strings",
      "--max-old-space-size=64",
      `--input-type=${inputType}`,
      "-",
    ],
    {
      input: harness,
      encoding: "utf8" as const,
      timeout: EXECUTION_TIMEOUT_MS,
      killSignal: "SIGKILL" as const,
      maxBuffer: MAX_OUTPUT_BYTES,
      env: { NODE_ENV: "production" } as NodeJS.ProcessEnv, // Zero server secrets or PATH leaked
    }
  );

  const durationMs = Date.now() - t0;

  if (child.error && (child.error as NodeJS.ErrnoException).code === "ETIMEDOUT") {
    return {
      status: "timeout",
      mode: "node-permission-sandbox",
      language,
      passedCount: 0,
      totalCount: testCases.length,
      results: testCases.map((tc) => ({
        id: tc.id,
        name: tc.name,
        passed: false,
        error: "Execution timed out (2500ms cap)",
        durationMs,
      })),
      stdout: "",
      stderr: "Process killed due to CPU timeout limit (2500ms).",
      durationMs,
      error: "Execution timed out after 2500ms.",
    };
  }

  const stdoutRaw = typeof child.stdout === "string" ? child.stdout : String(child.stdout || "");
  const stderrRaw = (
    typeof child.stderr === "string" ? child.stderr : String(child.stderr || "")
  ).slice(0, 2000);
  const markerIdx = stdoutRaw.indexOf(RESULT_MARKER);

  if (markerIdx === -1) {
    return {
      status: "error",
      mode: "node-permission-sandbox",
      language,
      passedCount: 0,
      totalCount: testCases.length,
      results: testCases.map((tc) => ({
        id: tc.id,
        name: tc.name,
        passed: false,
        error: stderrRaw || "Compilation or runtime error",
        durationMs,
      })),
      stdout: stdoutRaw.slice(0, 1000),
      stderr: stderrRaw,
      durationMs,
      error: stderrRaw || "Submission threw an uncaught syntax or permission error.",
    };
  }

  try {
    const payloadStr = stdoutRaw.slice(markerIdx + RESULT_MARKER.length);
    const parsed = JSON.parse(payloadStr) as {
      results: SandboxTestCaseResult[];
      logs?: string[];
    };
    const results = Array.isArray(parsed.results) ? parsed.results : [];
    const passedCount = results.filter((r) => r.passed).length;

    return {
      status: passedCount === testCases.length ? "passed" : "failed",
      mode: "node-permission-sandbox",
      language,
      passedCount,
      totalCount: testCases.length,
      results,
      stdout: Array.isArray(parsed.logs) ? parsed.logs.join("\n") : "",
      stderr: stderrRaw,
      durationMs,
    };
  } catch {
    return {
      status: "error",
      mode: "node-permission-sandbox",
      language,
      passedCount: 0,
      totalCount: testCases.length,
      results: [],
      stdout: "",
      stderr: stderrRaw || "Malformed sandbox result",
      durationMs,
      error: "Unable to parse sandbox execution output.",
    };
  }
}
