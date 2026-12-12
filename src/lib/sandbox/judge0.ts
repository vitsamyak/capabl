import "server-only";
import crypto from "node:crypto";
import {
  deriveVerdictFromExecution,
  type ArenaLanguage,
  type SandboxExecutionResponse,
  type SandboxTestCase,
  type SandboxTestCaseResult,
} from "@/lib/sandbox/language-meta";
import {
  buildNodeHarness,
} from "@/lib/sandbox/harnesses";
import {
  inferFunctionSignature,
  SERVER_LANGUAGE_CONFIGS,
} from "@/lib/sandbox/languages";

interface Judge0SubmissionResult {
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time?: string | null;
  memory?: number | null;
  status?: { id: number; description?: string };
}

function b64Encode(s: string): string {
  return Buffer.from(s, "utf8").toString("base64");
}

function b64Decode(s: string | null | undefined): string {
  if (!s) return "";
  try {
    return Buffer.from(s, "base64").toString("utf8");
  } catch {
    return String(s);
  }
}

function normalizeStdout(raw: string): string {
  return String(raw || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

export async function runViaJudge0Sandbox(params: {
  judge0Url: string;
  language: ArenaLanguage;
  code: string;
  testCases: SandboxTestCase[];
}): Promise<SandboxExecutionResponse> {
  const { judge0Url, language, code, testCases } = params;
  const base = judge0Url.replace(/\/+$/, "");
  const cfg = SERVER_LANGUAGE_CONFIGS[language];
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (process.env.JUDGE0_API_KEY?.trim()) {
    headers["X-RapidAPI-Key"] = process.env.JUDGE0_API_KEY.trim();
  }
  if (process.env.JUDGE0_AUTH_TOKEN?.trim()) {
    headers["X-Auth-Token"] = process.env.JUDGE0_AUTH_TOKEN.trim();
  }

  const isStdioOnly = testCases.every(
    (tc) => tc.kind === "stdio" || (tc.stdin !== undefined && !tc.fnName && !tc.operations?.length)
  );
  const start = Date.now();

  try {
    if (isStdioOnly && language !== "javascript" && language !== "typescript") {
      // Execute stdio test cases via Judge0
      const results: SandboxTestCaseResult[] = [];
      let peakMemoryKb: number | null = null;
      let totalExecMs = 0;
      const stdoutSnippets: string[] = [];
      let stderrCombined = "";

      for (const tc of testCases) {
        const res = await fetch(`${base}/submissions?base64_encoded=true&wait=true`, {
          method: "POST",
          headers,
          signal: AbortSignal.timeout(12_000),
          body: JSON.stringify({
            source_code: b64Encode(code),
            language_id: cfg.judge0LanguageId,
            stdin: b64Encode(tc.stdin ?? ""),
            cpu_time_limit: Math.max(1, cfg.execTimeoutMs / 1000),
            memory_limit: cfg.memoryMb * 1024,
          }),
        });

        if (!res.ok) {
          return {
            status: "sandbox_unavailable",
            verdict: "Internal Execution Error",
            mode: "unavailable",
            language,
            passedCount: 0,
            totalCount: testCases.length,
            results: [],
            stdout: "",
            stderr: `Judge0 returned HTTP ${res.status}`,
            durationMs: Date.now() - start,
            error: "Remote Judge0 execution service returned an error.",
          };
        }

        const data = (await res.json()) as Judge0SubmissionResult;
        const statusId = data.status?.id ?? 13;
        const caseMs = data.time ? Math.max(1, Math.round(Number(data.time) * 1000)) : 1;
        totalExecMs += caseMs;
        if (typeof data.memory === "number") {
          peakMemoryKb = peakMemoryKb === null ? data.memory : Math.max(peakMemoryKb, data.memory);
        }

        const compileOut = b64Decode(data.compile_output).trim();
        const rawOut = b64Decode(data.stdout);
        const rawErr = b64Decode(data.stderr).trim();
        if (rawErr) stderrCombined = `${stderrCombined}\n${rawErr}`.trim().slice(0, 4000);

        if (statusId === 6) {
          return {
            status: "error",
            verdict: "Compilation Error",
            mode: "judge0-sandbox",
            language,
            passedCount: 0,
            totalCount: testCases.length,
            results: testCases.map((rem) => ({
              id: rem.id,
              name: rem.name,
              passed: false,
              error: "Compilation failed",
              durationMs: 1,
            })),
            stdout: "",
            stderr: compileOut || "Compilation error",
            compileError: compileOut || "Compilation error",
            durationMs: Date.now() - start,
            memoryKb: peakMemoryKb,
            error: compileOut || "Compilation error",
          };
        }

        if (statusId === 5) {
          return {
            status: "timeout",
            verdict: "Time Limit Exceeded",
            mode: "judge0-sandbox",
            language,
            passedCount: results.filter((r) => r.passed).length,
            totalCount: testCases.length,
            results: [
              ...results,
              ...testCases.slice(results.length).map((rem) => ({
                id: rem.id,
                name: rem.name,
                passed: false,
                expected: normalizeStdout(rem.expectedStdout || ""),
                error: "Time Limit Exceeded",
                durationMs: caseMs,
              })),
            ],
            stdout: stdoutSnippets.join("\n---\n").slice(0, 4000),
            stderr: stderrCombined || "Time Limit Exceeded",
            durationMs: totalExecMs,
            memoryKb: peakMemoryKb,
            error: "Time Limit Exceeded.",
          };
        }

        if (statusId >= 7) {
          const msg = rawErr || b64Decode(data.message) || data.status?.description || "Runtime Error";
          const isOom = /memory|oom|bad_alloc|OutOfMemoryError/i.test(msg);
          return {
            status: "error",
            verdict: isOom ? "Memory Limit Exceeded" : statusId === 13 ? "Internal Execution Error" : "Runtime Error",
            mode: "judge0-sandbox",
            language,
            passedCount: results.filter((r) => r.passed).length,
            totalCount: testCases.length,
            results,
            stdout: rawOut.slice(0, 4000),
            stderr: msg.slice(0, 4000),
            runtimeError: msg.slice(0, 4000),
            durationMs: totalExecMs,
            memoryKb: peakMemoryKb,
            error: msg,
          };
        }

        if (stdoutSnippets.length < 5 && rawOut.trim()) {
          stdoutSnippets.push(rawOut.trim().slice(0, 1000));
        }
        const actual = normalizeStdout(rawOut);
        const expected = normalizeStdout(tc.expectedStdout || "");
        results.push({
          id: tc.id,
          name: tc.name,
          passed: actual === expected,
          actual,
          expected,
          durationMs: caseMs,
          memoryKb: data.memory ?? null,
        });
      }

      const passedCount = results.filter((r) => r.passed).length;
      const status = passedCount === testCases.length && testCases.length > 0 ? "passed" : "failed";
      return {
        status,
        verdict: deriveVerdictFromExecution({
          status,
          passedCount,
          totalCount: testCases.length,
        }),
        mode: "judge0-sandbox",
        language,
        passedCount,
        totalCount: testCases.length,
        results,
        stdout: stdoutSnippets.join("\n---\n").slice(0, 4000),
        stderr: stderrCombined,
        durationMs: Math.max(1, totalExecMs),
        memoryKb: peakMemoryKb,
      };
    }

    // For JS/TS stdio or function problems on Judge0, delegate to JS/Python single-run driver
    if (language === "javascript" || language === "typescript") {
      const marker = `__CAPABL_RES_${crypto.randomBytes(6).toString("hex")}__`;
      const source = buildNodeHarness(code, testCases, marker);
      const res = await fetch(`${base}/submissions?base64_encoded=true&wait=true`, {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(12_000),
        body: JSON.stringify({
          source_code: b64Encode(source),
          language_id: cfg.judge0LanguageId,
          cpu_time_limit: Math.max(1, cfg.execTimeoutMs / 1000),
          memory_limit: cfg.memoryMb * 1024,
        }),
      });
      if (!res.ok) {
        return {
          status: "sandbox_unavailable",
          verdict: "Internal Execution Error",
          mode: "unavailable",
          language,
          passedCount: 0,
          totalCount: testCases.length,
          results: [],
          stdout: "",
          stderr: `Judge0 HTTP ${res.status}`,
          durationMs: Date.now() - start,
          error: "Judge0 execution service unavailable.",
        };
      }
      const data = (await res.json()) as Judge0SubmissionResult;
      const compileOut = b64Decode(data.compile_output).trim();
      const rawOut = b64Decode(data.stdout);
      const rawErr = b64Decode(data.stderr).trim();
      if (data.status?.id === 6) {
        return {
          status: "error",
          verdict: "Compilation Error",
          mode: "judge0-sandbox",
          language,
          passedCount: 0,
          totalCount: testCases.length,
          results: [],
          stdout: "",
          stderr: compileOut,
          compileError: compileOut,
          durationMs: Date.now() - start,
          error: compileOut,
        };
      }
      const idx = rawOut.indexOf(marker);
      if (idx === -1) {
        return {
          status: data.status?.id === 5 ? "timeout" : "error",
          verdict: data.status?.id === 5 ? "Time Limit Exceeded" : "Runtime Error",
          mode: "judge0-sandbox",
          language,
          passedCount: 0,
          totalCount: testCases.length,
          results: [],
          stdout: rawOut.slice(0, 2000),
          stderr: rawErr,
          runtimeError: rawErr,
          durationMs: Date.now() - start,
          memoryKb: data.memory ?? null,
          error: rawErr || "Execution error.",
        };
      }
      const parsed = JSON.parse(rawOut.slice(idx + marker.length)) as {
        results: SandboxTestCaseResult[];
        logs?: string[];
      };
      const results = Array.isArray(parsed.results) ? parsed.results : [];
      const passedCount = results.filter((r) => r.passed).length;
      const status = passedCount === testCases.length ? "passed" : "failed";
      return {
        status,
        verdict: deriveVerdictFromExecution({
          status,
          passedCount,
          totalCount: testCases.length,
        }),
        mode: "judge0-sandbox",
        language,
        passedCount,
        totalCount: testCases.length,
        results,
        stdout: Array.isArray(parsed.logs) ? parsed.logs.join("\n") : "",
        stderr: rawErr,
        durationMs: data.time ? Math.max(1, Math.round(Number(data.time) * 1000)) : Date.now() - start,
        memoryKb: data.memory ?? null,
      };
    }

    const sig = inferFunctionSignature({ testCases });
    return {
      status: "sandbox_unavailable",
      verdict: "Internal Execution Error",
      mode: "unavailable",
      language,
      passedCount: 0,
      totalCount: testCases.length,
      results: [],
      stdout: "",
      stderr: `Judge0 ${sig ? "function" : "structured"} execution requires SANDBOX_API_URL (CAPABL container runner).`,
      durationMs: Date.now() - start,
      error: "Use CAPABL container runner (SANDBOX_API_URL) for typed function harnesses.",
    };
  } catch {
    return {
      status: "sandbox_unavailable",
      verdict: "Internal Execution Error",
      mode: "unavailable",
      language,
      passedCount: 0,
      totalCount: testCases.length,
      results: [],
      stdout: "",
      stderr: "Unable to reach configured Judge0 sandbox server.",
      durationMs: Date.now() - start,
      error: "Remote Judge0 sandbox connection failed.",
    };
  }
}
