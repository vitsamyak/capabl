import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import { z } from "zod";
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
const REMOTE_TIMEOUT_MS = 5000;
const MAX_OUTPUT_BYTES = 65536;
const MAX_CONCURRENT_REMOTE_RUNS = 8;

let activeRemoteExecutions = 0;

export const SANDBOX_EXECUTION_LIMITS = {
  cpuMs: EXECUTION_TIMEOUT_MS,
  wallMs: 4000,
  memoryMb: 128,
  maxOutputBytes: MAX_OUTPUT_BYTES,
  maxPids: 32,
  networkEnabled: false,
} as const;

const remoteResultItemSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(160),
  passed: z.boolean(),
  actual: z.string().max(4000).optional(),
  expected: z.string().max(4000).optional(),
  error: z.string().max(2000).optional(),
  durationMs: z.number().min(0).max(30000).default(1),
});

const remoteSandboxResponseSchema = z.object({
  status: z.enum(["passed", "failed", "timeout", "error"]).optional(),
  results: z.array(remoteResultItemSchema).max(50),
  stdout: z.string().max(MAX_OUTPUT_BYTES).optional(),
  stderr: z.string().max(MAX_OUTPUT_BYTES).optional(),
  error: z.string().max(1000).optional(),
});

export function resolveSandboxExecutionMode():
  | { kind: "remote"; url: string; secret: string | null }
  | { kind: "local" }
  | { kind: "unavailable"; reason: string } {
  const isProd = process.env.NODE_ENV === "production";
  const remoteUrl = process.env.SANDBOX_API_URL?.trim();
  const remoteSecret = process.env.SANDBOX_API_SECRET?.trim() || null;

  if (remoteUrl) {
    try {
      const parsed = new URL(remoteUrl);
      const validProtocol = isProd
        ? parsed.protocol === "https:"
        : parsed.protocol === "https:" || parsed.protocol === "http:";
      if (!validProtocol) {
        return {
          kind: "unavailable",
          reason:
            "SANDBOX_API_URL must use HTTPS in production (or HTTP/HTTPS in development).",
        };
      }
    } catch {
      return {
        kind: "unavailable",
        reason: "SANDBOX_API_URL is malformed.",
      };
    }

    if (isProd && !remoteSecret) {
      return {
        kind: "unavailable",
        reason:
          "Authenticated remote sandbox requires SANDBOX_API_SECRET in production.",
      };
    }

    return { kind: "remote", url: remoteUrl, secret: remoteSecret };
  }

  // Production MUST fail closed whenever authenticated remote sandbox is unavailable.
  if (isProd) {
    return {
      kind: "unavailable",
      reason:
        "Remote isolated container sandbox (SANDBOX_API_URL + SANDBOX_API_SECRET) is required in production.",
    };
  }

  // Local execution allowed ONLY in non-production WITH explicit opt-in.
  if (process.env.ALLOW_LOCAL_SANDBOX === "true") {
    return { kind: "local" };
  }

  return {
    kind: "unavailable",
    reason:
      "Local sandbox execution requires explicit ALLOW_LOCAL_SANDBOX=true opt-in in development, or configure SANDBOX_API_URL.",
  };
}

export function signRemoteSandboxPayload(
  bodyJson: string,
  secret: string,
  timestamp = String(Math.floor(Date.now() / 1000))
): { timestamp: string; signature: string } {
  const digest = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${bodyJson}`)
    .digest("hex");
  return { timestamp, signature: `sha256=${digest}` };
}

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

  // Neutralize both network globals and CommonJS socket modules while Node --permission guards fs/cp/eval
  return `
"use strict";
const __CAPABL_BLOCKED_NET = new Set([
  "net", "node:net",
  "http", "node:http",
  "https", "node:https",
  "http2", "node:http2",
  "tls", "node:tls",
  "dns", "node:dns",
  "dgram", "node:dgram",
  "inspector", "node:inspector"
]);
try {
  const __Module = require("node:module");
  const __origLoad = __Module._load;
  __Module._load = function(request, parent, isMain) {
    if (__CAPABL_BLOCKED_NET.has(String(request))) {
      const err = new Error("Outbound networking is disabled inside Capabl sandbox.");
      err.code = "ERR_NETWORK_DISABLED";
      throw err;
    }
    return __origLoad.call(this, request, parent, isMain);
  };
} catch {}
const __CAPABL_LOG = [];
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
  secret: string | null;
  language: ArenaLanguage;
  code: string;
  testCases: SandboxTestCase[];
}): Promise<SandboxExecutionResponse> {
  if (activeRemoteExecutions >= MAX_CONCURRENT_REMOTE_RUNS) {
    return {
      status: "error",
      mode: "remote-sandbox",
      language: params.language,
      passedCount: 0,
      totalCount: params.testCases.length,
      results: [],
      stdout: "",
      stderr: "Sandbox concurrency capacity reached.",
      durationMs: 0,
      error: "Remote sandbox is temporarily at capacity. Please retry in a few seconds.",
    };
  }

  activeRemoteExecutions += 1;
  const start = Date.now();

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REMOTE_TIMEOUT_MS);

    const payload = JSON.stringify({
      language: params.language,
      code: params.code,
      testCases: params.testCases,
      limits: SANDBOX_EXECUTION_LIMITS,
    });

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (params.secret) {
      const signed = signRemoteSandboxPayload(payload, params.secret);
      headers.Authorization = `Bearer ${params.secret}`;
      headers["X-Capabl-Timestamp"] = signed.timestamp;
      headers["X-Capabl-Signature"] = signed.signature;
    }

    const res = await fetch(params.sandboxUrl, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: payload,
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

    const rawJson = await res.json();
    const parsed = remoteSandboxResponseSchema.safeParse(rawJson);
    if (!parsed.success) {
      return {
        status: "error",
        mode: "remote-sandbox",
        language: params.language,
        passedCount: 0,
        totalCount: params.testCases.length,
        results: [],
        stdout: "",
        stderr: "Malformed remote sandbox response schema",
        durationMs: Date.now() - start,
        error: "Remote sandbox returned an invalid verification payload.",
      };
    }

    if (parsed.data.status === "timeout") {
      return {
        status: "timeout",
        mode: "remote-sandbox",
        language: params.language,
        passedCount: 0,
        totalCount: params.testCases.length,
        results: parsed.data.results,
        stdout: parsed.data.stdout || "",
        stderr: parsed.data.stderr || "Execution timed out in remote container.",
        durationMs: Date.now() - start,
        error: parsed.data.error || "Execution timed out.",
      };
    }

    const results = parsed.data.results;
    const passedCount = results.filter((r) => r.passed).length;
    const derivedStatus =
      parsed.data.status === "error"
        ? "error"
        : passedCount === params.testCases.length && results.length > 0
          ? "passed"
          : "failed";

    return {
      status: derivedStatus,
      mode: "remote-sandbox",
      language: params.language,
      passedCount,
      totalCount: params.testCases.length,
      results,
      stdout: (parsed.data.stdout || "").slice(0, MAX_OUTPUT_BYTES),
      stderr: (parsed.data.stderr || "").slice(0, MAX_OUTPUT_BYTES),
      durationMs: Date.now() - start,
      ...(parsed.data.error ? { error: parsed.data.error } : {}),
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
  } finally {
    activeRemoteExecutions = Math.max(0, activeRemoteExecutions - 1);
  }
}

export async function runCodeInSandbox(params: {
  language: ArenaLanguage;
  code: string;
  testCases: SandboxTestCase[];
}): Promise<SandboxExecutionResponse> {
  const { language, code, testCases } = params;
  const mode = resolveSandboxExecutionMode();

  if (mode.kind === "remote") {
    return runViaRemoteSandbox({
      sandboxUrl: mode.url,
      secret: mode.secret,
      language,
      code,
      testCases,
    });
  }

  if (mode.kind === "unavailable") {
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
      error: mode.reason,
    };
  }

  // Dev-only local fallback (NODE_ENV !== "production" && ALLOW_LOCAL_SANDBOX === "true"):
  // Only JS/TS runs via Node --permission isolation; never execute Python/Go locally.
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
      error: `Isolated ${language} execution requires SANDBOX_API_URL (remote container runner). Switch to TypeScript or JavaScript for local dev execution.`,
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
      env: { NODE_ENV: "production" } as NodeJS.ProcessEnv,
    }
  );

  const durationMs = Date.now() - t0;

  if (
    child.error &&
    (child.error as NodeJS.ErrnoException).code === "ETIMEDOUT"
  ) {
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

  const stdoutRaw =
    typeof child.stdout === "string"
      ? child.stdout
      : String(child.stdout || "");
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
      error:
        stderrRaw ||
        "Submission threw an uncaught syntax or permission error.",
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
