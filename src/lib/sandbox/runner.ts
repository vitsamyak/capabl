import "server-only";
import crypto from "node:crypto";
import { z } from "zod";
import {
  deriveVerdictFromExecution,
  type ArenaLanguage,
  type SandboxExecutionResponse,
  type SandboxTestCase,
  type SandboxTestCaseResult,
  type SandboxVerdict,
  type VerifiedLanguageCapability,
} from "@/lib/sandbox/language-meta";
import {
  buildNodeHarness,
  executeIsolatedMultiLanguageJob,
} from "@/lib/sandbox/harnesses";
import { runViaJudge0Sandbox } from "@/lib/sandbox/judge0";
import {
  clearSandboxCapabilitiesCache,
  getVerifiedSandboxCapabilities,
  probeLocalHostCompilers,
} from "@/lib/sandbox/languages";

export type {
  SandboxExecutionResponse,
  SandboxTestCase,
  SandboxTestCaseResult,
  SandboxVerdict,
  VerifiedLanguageCapability,
};

export {
  buildNodeHarness,
  clearSandboxCapabilitiesCache,
  getVerifiedSandboxCapabilities,
  probeLocalHostCompilers,
};

const EXECUTION_TIMEOUT_MS = 2500;
const REMOTE_TIMEOUT_MS = 18_000;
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

export function isRemoteSandboxConfigured(
  env: Record<string, string | undefined> = process.env
): boolean {
  const hasRunner = Boolean(
    env.SANDBOX_API_URL?.trim() && env.SANDBOX_API_SECRET?.trim()
  );
  const hasJudge0 = Boolean(env.JUDGE0_API_URL?.trim());
  return hasRunner || hasJudge0;
}

const remoteResultItemSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(160),
  passed: z.boolean(),
  actual: z.string().max(4000).optional(),
  expected: z.string().max(4000).optional(),
  error: z.string().max(2000).optional(),
  durationMs: z.number().min(0).max(30000).default(1),
  memoryKb: z.number().int().min(0).nullable().optional(),
});

const remoteSandboxResponseSchema = z.object({
  status: z.enum(["passed", "failed", "timeout", "error"]).optional(),
  verdict: z
    .enum([
      "Accepted",
      "Wrong Answer",
      "Compilation Error",
      "Runtime Error",
      "Time Limit Exceeded",
      "Memory Limit Exceeded",
      "Internal Execution Error",
    ])
    .optional(),
  runtimeVersion: z.string().max(160).optional(),
  results: z.array(remoteResultItemSchema).max(50),
  stdout: z.string().max(MAX_OUTPUT_BYTES).optional(),
  stderr: z.string().max(MAX_OUTPUT_BYTES).optional(),
  compileError: z.string().max(MAX_OUTPUT_BYTES).optional(),
  runtimeError: z.string().max(MAX_OUTPUT_BYTES).optional(),
  memoryKb: z.number().int().min(0).nullable().optional(),
  error: z.string().max(1000).optional(),
});

export function resolveSandboxExecutionMode():
  | { kind: "remote"; url: string; secret: string | null }
  | { kind: "judge0"; url: string }
  | { kind: "local" }
  | { kind: "unavailable"; reason: string } {
  const isProd = process.env.NODE_ENV === "production";
  const providerPref = process.env.SANDBOX_PROVIDER?.trim().toLowerCase();
  const remoteUrl = process.env.SANDBOX_API_URL?.trim();
  const remoteSecret = process.env.SANDBOX_API_SECRET?.trim() || null;
  const judge0Url = process.env.JUDGE0_API_URL?.trim();

  if (providerPref === "judge0" || (!remoteUrl && judge0Url)) {
    if (!judge0Url) {
      return {
        kind: "unavailable",
        reason: "SANDBOX_PROVIDER=judge0 requires JUDGE0_API_URL.",
      };
    }
    try {
      const parsed = new URL(judge0Url);
      const validProtocol = isProd
        ? parsed.protocol === "https:"
        : parsed.protocol === "https:" || parsed.protocol === "http:";
      if (!validProtocol) {
        return {
          kind: "unavailable",
          reason:
            "JUDGE0_API_URL must use HTTPS in production (or HTTP/HTTPS in development).",
        };
      }
      return { kind: "judge0", url: judge0Url };
    } catch {
      return {
        kind: "unavailable",
        reason: "JUDGE0_API_URL is malformed.",
      };
    }
  }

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

async function runViaRemoteSandbox(params: {
  sandboxUrl: string;
  secret: string | null;
  language: ArenaLanguage;
  code: string;
  testCases: SandboxTestCase[];
}): Promise<SandboxExecutionResponse> {
  if (activeRemoteExecutions >= MAX_CONCURRENT_REMOTE_RUNS) {
    return {
      status: "sandbox_unavailable",
      verdict: "Internal Execution Error",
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

    if (res.status >= 500 || res.status === 429) {
      return {
        status: "sandbox_unavailable",
        verdict: "Internal Execution Error",
        mode: "remote-sandbox",
        language: params.language,
        passedCount: 0,
        totalCount: params.testCases.length,
        results: [],
        stdout: "",
        stderr: `Remote sandbox returned HTTP ${res.status}`,
        durationMs: Date.now() - start,
        error: "Remote sandbox service is temporarily unavailable.",
      };
    }

    if (!res.ok) {
      return {
        status: "error",
        verdict: "Internal Execution Error",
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
        verdict: "Internal Execution Error",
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
        verdict: parsed.data.verdict || "Time Limit Exceeded",
        mode: "remote-sandbox",
        language: params.language,
        runtimeVersion: parsed.data.runtimeVersion,
        passedCount: 0,
        totalCount: params.testCases.length,
        results: parsed.data.results,
        stdout: parsed.data.stdout || "",
        stderr: parsed.data.stderr || "Execution timed out in remote container.",
        durationMs: Date.now() - start,
        memoryKb: parsed.data.memoryKb ?? null,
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

    const verdict =
      parsed.data.verdict ||
      deriveVerdictFromExecution({
        status: derivedStatus,
        passedCount,
        totalCount: params.testCases.length,
        compileError: parsed.data.compileError,
        runtimeError: parsed.data.runtimeError,
      });

    return {
      status: derivedStatus,
      verdict,
      mode: "remote-sandbox",
      language: params.language,
      runtimeVersion: parsed.data.runtimeVersion,
      passedCount,
      totalCount: params.testCases.length,
      results,
      stdout: (parsed.data.stdout || "").slice(0, MAX_OUTPUT_BYTES),
      stderr: (parsed.data.stderr || "").slice(0, MAX_OUTPUT_BYTES),
      ...(parsed.data.compileError ? { compileError: parsed.data.compileError } : {}),
      ...(parsed.data.runtimeError ? { runtimeError: parsed.data.runtimeError } : {}),
      durationMs: Date.now() - start,
      memoryKb: parsed.data.memoryKb ?? null,
      ...(parsed.data.error ? { error: parsed.data.error } : {}),
    };
  } catch {
    return {
      status: "sandbox_unavailable",
      verdict: "Internal Execution Error",
      mode: "unavailable",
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

  if (mode.kind === "judge0") {
    return runViaJudge0Sandbox({
      judge0Url: mode.url,
      language,
      code,
      testCases,
    });
  }

  if (mode.kind === "unavailable") {
    return {
      status: "sandbox_unavailable",
      verdict: "Internal Execution Error",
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

  // Dev-only local execution (NODE_ENV !== "production" && ALLOW_LOCAL_SANDBOX === "true"):
  // Verify the target compiler/runtime actually exists on the dev host before executing.
  const localCaps = probeLocalHostCompilers();
  const cap = localCaps.find((c) => c.id === language);
  if (!cap || !cap.available) {
    return {
      status: "sandbox_unavailable",
      verdict: "Internal Execution Error",
      mode: "unavailable",
      language,
      passedCount: 0,
      totalCount: testCases.length,
      results: [],
      stdout: "",
      stderr: "",
      durationMs: 0,
      error:
        cap?.unavailableReason ||
        `${language} compiler/runtime is not available locally. Configure SANDBOX_API_URL to run it in the isolated container.`,
    };
  }

  const localMode =
    language === "javascript" || language === "typescript"
      ? "node-permission-sandbox"
      : "local-dev-sandbox";

  return executeIsolatedMultiLanguageJob({
    language,
    code,
    testCases,
    mode: localMode,
    runtimeVersion: cap.verifiedVersion ?? undefined,
  });
}
