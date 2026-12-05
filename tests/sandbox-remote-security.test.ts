import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  resolveSandboxExecutionMode,
  runCodeInSandbox,
  signRemoteSandboxPayload,
} from "@/lib/sandbox/runner";

const ENV_BACKUP = { ...process.env };

describe("Phase 7 Wave 1: Remote sandbox fail-closed security & local socket blocking", () => {
  beforeEach(() => {
    process.env = { ...ENV_BACKUP };
    delete process.env.SANDBOX_API_URL;
    delete process.env.SANDBOX_API_SECRET;
    delete process.env.ALLOW_LOCAL_SANDBOX;
  });

  afterEach(() => {
    process.env = { ...ENV_BACKUP };
    vi.restoreAllMocks();
  });

  it("fails closed in production whenever SANDBOX_API_URL or SANDBOX_API_SECRET is absent", async () => {
    (process.env as Record<string, string>).NODE_ENV = "production";
    process.env.ALLOW_LOCAL_SANDBOX = "true"; // Should STILL fail closed in production!

    expect(resolveSandboxExecutionMode().kind).toBe("unavailable");

    const res = await runCodeInSandbox({
      language: "javascript",
      code: "function ok() { return true; }",
      testCases: [{ id: "t1", name: "Test", expression: "return ok();", expected: true }],
    });
    expect(res.status).toBe("sandbox_unavailable");
    expect(res.mode).toBe("unavailable");

    // Also fails closed in production if SANDBOX_API_URL exists without SANDBOX_API_SECRET or HTTPS
    process.env.SANDBOX_API_URL = "http://insecure.example.com/run";
    expect(resolveSandboxExecutionMode().kind).toBe("unavailable");

    process.env.SANDBOX_API_URL = "https://sandbox.capabl.internal/run";
    expect(resolveSandboxExecutionMode().kind).toBe("unavailable");

    process.env.SANDBOX_API_SECRET = "super-secret-sandbox-key";
    expect(resolveSandboxExecutionMode().kind).toBe("remote");
  });

  it("refuses local execution in dev unless ALLOW_LOCAL_SANDBOX=true is explicitly set", async () => {
    (process.env as Record<string, string>).NODE_ENV = "development";
    delete process.env.ALLOW_LOCAL_SANDBOX;

    const res = await runCodeInSandbox({
      language: "javascript",
      code: "function ok() { return 1; }",
      testCases: [{ id: "t1", name: "Test", expression: "return ok();", expected: 1 }],
    });
    expect(res.status).toBe("sandbox_unavailable");
  });

  it("signs remote sandbox requests with Bearer + HMAC-SHA256 and validates response schema via Zod", async () => {
    (process.env as Record<string, string>).NODE_ENV = "production";
    process.env.SANDBOX_API_URL = "https://sandbox.capabl.internal/execute";
    process.env.SANDBOX_API_SECRET = "test-shared-secret-32-chars-minimum";

    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        status: "passed",
        results: [{ id: "t1", name: "Case 1", passed: true, durationMs: 4 }],
        stdout: "ok",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await runCodeInSandbox({
      language: "python",
      code: "def solve(): return 42",
      testCases: [{ id: "t1", name: "Case 1", expression: "solve()", expected: 42 }],
    });

    expect(res.status).toBe("passed");
    expect(res.mode).toBe("remote-sandbox");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe(
      "Bearer test-shared-secret-32-chars-minimum"
    );
    expect(init.headers["X-Capabl-Signature"]).toMatch(/^sha256=[a-f0-9]{64}$/);
    const expectedSig = signRemoteSandboxPayload(
      init.body,
      "test-shared-secret-32-chars-minimum",
      init.headers["X-Capabl-Timestamp"]
    );
    expect(init.headers["X-Capabl-Signature"]).toBe(expectedSig.signature);
  });

  it("fails closed when remote sandbox returns malformed JSON shape", async () => {
    (process.env as Record<string, string>).NODE_ENV = "production";
    process.env.SANDBOX_API_URL = "https://sandbox.capabl.internal/execute";
    process.env.SANDBOX_API_SECRET = "test-shared-secret-32-chars-minimum";

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ unexpected: "shape" }),
      })
    );

    const res = await runCodeInSandbox({
      language: "typescript",
      code: "const x = 1;",
      testCases: [{ id: "t1", name: "Case 1", expression: "return 1;", expected: 1 }],
    });
    expect(res.status).toBe("error");
    expect(res.passedCount).toBe(0);
  });

  it("blocks CommonJS node:net and node:http imports inside dev local harness", async () => {
    (process.env as Record<string, string>).NODE_ENV = "test";
    process.env.ALLOW_LOCAL_SANDBOX = "true";

    const probeCode = `
function checkNet() {
  const out = {};
  try { require("node:net").connect(80, "1.1.1.1"); out.net = "LEAK"; } catch (e) { out.net = e.code || "BLOCKED"; }
  try { require("node:http").get("http://1.1.1.1"); out.http = "LEAK"; } catch (e) { out.http = e.code || "BLOCKED"; }
  return out;
}`;

    const res = await runCodeInSandbox({
      language: "javascript",
      code: probeCode,
      testCases: [
        {
          id: "net-1",
          name: "Block Net Modules",
          expression: "return checkNet();",
          expected: { net: "ERR_NETWORK_DISABLED", http: "ERR_NETWORK_DISABLED" },
        },
      ],
    });

    expect(res.status).toBe("passed");
    expect(res.passedCount).toBe(1);
  });
});
