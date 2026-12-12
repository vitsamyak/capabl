import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  resolveSandboxExecutionMode,
  runCodeInSandbox,
} from "@/lib/sandbox/runner";

const ENV_SNAPSHOT = { ...process.env };

describe("Phase 11 Sandbox Security & Stdio/Function Harnesses", () => {
  beforeEach(() => {
    process.env = { ...ENV_SNAPSHOT };
  });

  afterEach(() => {
    process.env = { ...ENV_SNAPSHOT };
  });

  it("fails closed in production and refuses local Node execution when SANDBOX_API_URL is absent", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    delete process.env.SANDBOX_API_URL;
    delete process.env.SANDBOX_API_SECRET;
    process.env.ALLOW_LOCAL_SANDBOX = "true"; // Must still fail closed in prod!

    const mode = resolveSandboxExecutionMode();
    expect(mode.kind).toBe("unavailable");

    const res = await runCodeInSandbox({
      language: "typescript",
      code: "function solve(input: string) { return input.trim(); }",
      testCases: [
        {
          id: "p1",
          name: "Sample 1",
          kind: "stdio",
          stdin: "42\n",
          expectedStdout: "42",
        },
      ],
    });

    expect(res.status).toBe("sandbox_unavailable");
    expect(res.mode).toBe("unavailable");
  });

  it("executes stdio problems accurately in isolated local dev sandbox", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    delete process.env.SANDBOX_API_URL;
    process.env.ALLOW_LOCAL_SANDBOX = "true";

    const passRes = await runCodeInSandbox({
      language: "typescript",
      code: `function solve(input: string): string {
        const nums = input.trim().split(/\\s+/).map(Number);
        return String((nums[0] || 0) + (nums[1] || 0));
      }`,
      testCases: [
        {
          id: "io-1",
          name: "Case 1",
          kind: "stdio",
          stdin: "3 7\n",
          expectedStdout: "10\n",
        },
        {
          id: "io-2",
          name: "Case 2",
          kind: "stdio",
          stdin: "100 250",
          expectedStdout: "350",
        },
      ],
    });

    expect(passRes.status).toBe("passed");
    expect(passRes.passedCount).toBe(2);

    const failRes = await runCodeInSandbox({
      language: "typescript",
      code: `function solve(_input: string): string { return "wrong"; }`,
      testCases: [
        {
          id: "io-1",
          name: "Case 1",
          kind: "stdio",
          stdin: "3 7\n",
          expectedStdout: "10",
        },
      ],
    });
    expect(failRes.status).toBe("failed");
    expect(failRes.passedCount).toBe(0);
  });

  it("executes function-signature problems supporting both snake_case and camelCase identifiers", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    delete process.env.SANDBOX_API_URL;
    process.env.ALLOW_LOCAL_SANDBOX = "true";

    const res = await runCodeInSandbox({
      language: "typescript",
      code: `function reverseWords(s: string): string {
        return s.trim().split(/\\s+/).reverse().join(" ");
      }`,
      testCases: [
        {
          id: "fn-1",
          name: "Sample 1",
          kind: "function",
          fnName: "reverse_words",
          args: ["capabl builds proof"],
          expected: "proof builds capabl",
        },
      ],
    });

    expect(res.status).toBe("passed");
    expect(res.passedCount).toBe(1);
  });
});
