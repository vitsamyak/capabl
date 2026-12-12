import { beforeEach, describe, expect, it } from "vitest";
import { runCodeInSandbox } from "@/lib/sandbox/runner";
import {
  CODING_CHALLENGES_SEED,
  WORKPLACE_SCENARIOS_SEED,
} from "@/lib/assessments/catalog";

describe("Isolated sandbox runner security & determinism", () => {
  beforeEach(() => {
    delete process.env.SANDBOX_API_URL;
    process.env.ALLOW_LOCAL_SANDBOX = "true";
  });

  const lruChallenge = CODING_CHALLENGES_SEED.find(
    (c) => c.slug === "lru-cache-ttl"
  )!;

  it("passes deterministic TypeScript solution against all LRU Cache test cases", async () => {
    const validTsSolution = `
class LRUCacheWithTTL {
  private capacity: number;
  private cache: Map<number, { val: number; exp: number }>;
  constructor(capacity: number) {
    this.capacity = capacity;
    this.cache = new Map();
  }
  get(key: number, timestamp: number): number {
    const item = this.cache.get(key);
    if (!item || item.exp <= timestamp) {
      if (item) this.cache.delete(key);
      return -1;
    }
    this.cache.delete(key);
    this.cache.set(key, item);
    return item.val;
  }
  put(key: number, value: number, ttl: number, timestamp: number): void {
    for (const [k, v] of this.cache.entries()) {
      if (v.exp <= timestamp) this.cache.delete(k);
    }
    if (this.cache.has(key)) this.cache.delete(key);
    if (this.cache.size >= this.capacity) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
    this.cache.set(key, { val: value, exp: timestamp + ttl });
  }
}`;

    const res = await runCodeInSandbox({
      language: "typescript",
      code: validTsSolution,
      testCases: lruChallenge.testCases,
    });

    expect(res.status).toBe("passed");
    expect(res.mode).toBe("node-permission-sandbox");
    expect(res.passedCount).toBe(lruChallenge.testCases.length);
    expect(res.totalCount).toBe(lruChallenge.testCases.length);
  });

  it("fails gracefully when starter/broken solution does not satisfy assertions", async () => {
    const res = await runCodeInSandbox({
      language: "javascript",
      code: lruChallenge.starterCode.javascript,
      testCases: lruChallenge.testCases,
    });

    expect(res.status).toBe("failed");
    expect(res.passedCount).toBe(0);
    expect(res.totalCount).toBe(lruChallenge.testCases.length);
  });

  it("blocks filesystem, child_process, eval, and server env secret access via Node --permission", async () => {
    const hostileCode = `
function attemptEscape() {
  const results = {};
  try { require('node:fs').readFileSync('/etc/passwd'); results.fs = 'LEAK'; } catch (e) { results.fs = e.code || 'BLOCKED'; }
  try { require('node:child_process').execSync('id'); results.cp = 'LEAK'; } catch (e) { results.cp = e.code || 'BLOCKED'; }
  try { new Function('return 1')(); results.eval = 'LEAK'; } catch (e) { results.eval = e.name || 'BLOCKED'; }
  results.hasAuthSecret = Boolean(process.env.AUTH_SECRET || process.env.DATABASE_URL);
  return results;
}`;

    const res = await runCodeInSandbox({
      language: "javascript",
      code: hostileCode,
      testCases: [
        {
          id: "sec-1",
          name: "Containment Check",
          expression: "return attemptEscape();",
          expected: {
            fs: "ERR_ACCESS_DENIED",
            cp: "ERR_ACCESS_DENIED",
            eval: "EvalError",
            hasAuthSecret: false,
          },
        },
      ],
    });

    expect(res.status).toBe("passed");
    expect(res.passedCount).toBe(1);
  });

  it("kills infinite loops deterministically at the timeout cap", async () => {
    const res = await runCodeInSandbox({
      language: "javascript",
      code: `function runLoop() { while (true) {} }`,
      testCases: [
        {
          id: "loop-1",
          name: "Infinite Loop",
          expression: "return runLoop();",
          expected: true,
        },
      ],
    });

    expect(res.status).toBe("timeout");
    expect(res.passedCount).toBe(0);
  }, 6000);

  it("returns explicit sandbox_unavailable when an unverified/missing local runtime (e.g. Go without host binary) is executed without SANDBOX_API_URL", async () => {
    delete process.env.SANDBOX_API_URL;
    const res = await runCodeInSandbox({
      language: "go",
      code: "package main\nfunc main() {}",
      testCases: lruChallenge.testCases,
    });

    expect(res.status).toBe("sandbox_unavailable");
    expect(res.verdict).toBe("Internal Execution Error");
    expect(res.passedCount).toBe(0);
    expect(WORKPLACE_SCENARIOS_SEED.length).toBeGreaterThanOrEqual(3);
  });
});
