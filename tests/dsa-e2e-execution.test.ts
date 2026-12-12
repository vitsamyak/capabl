import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import {
  provisionOrRestoreJudgeWorkspace,
  resetJudgeWorkspace,
} from "@/lib/demo/workspace";
import { getUserDsaProgress } from "@/lib/dsa/progress";
import { getOrRefreshRecommendations } from "@/lib/dsa/recommendations";
import { CANONICAL_DSA_TOPICS } from "@/lib/dsa/topics";
import {
  runCodeInSandbox,
  SANDBOX_EXECUTION_LIMITS,
  type SandboxTestCase,
} from "@/lib/sandbox/runner";

describe("Phase 11 Wave 6: Live Sandbox Execution, Production Security & Isolation Audit", () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevAllowLocal = process.env.ALLOW_LOCAL_SANDBOX;
  const prevSandboxUrl = process.env.SANDBOX_API_URL;
  const prevSandboxSecret = process.env.SANDBOX_API_SECRET;
  const createdJudgeIds: string[] = [];

  afterAll(async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
    process.env.ALLOW_LOCAL_SANDBOX = prevAllowLocal;
    process.env.SANDBOX_API_URL = prevSandboxUrl;
    process.env.SANDBOX_API_SECRET = prevSandboxSecret;

    for (const userId of createdJudgeIds) {
      await db.user.deleteMany({ where: { id: userId, isDemo: true } });
    }
  });

  it("enforces fail-closed remote sandbox requirement in production (no local Node fallback even if ALLOW_LOCAL_SANDBOX=true)", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.ALLOW_LOCAL_SANDBOX = "true";
    delete process.env.SANDBOX_API_URL;
    delete process.env.SANDBOX_API_SECRET;

    const result = await runCodeInSandbox({
      language: "typescript",
      code: "function add(a: number, b: number) { return a + b; }",
      testCases: [
        { id: "t1", name: "sample", kind: "function", fnName: "add", args: [1, 2], expected: 3 },
      ],
    });

    expect(result.status).toBe("sandbox_unavailable");
    expect(result.mode).toBe("unavailable");
    expect(result.passedCount).toBe(0);
    expect(result.results).toEqual([]);
  });

  it("executes real ingested Easy & Medium problems (function and stdio harnesses) accurately in local dev sandbox", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    process.env.ALLOW_LOCAL_SANDBOX = "true";
    delete process.env.SANDBOX_API_URL;

    const [mbppEasy, mbppMedium, cfEasy] = await Promise.all([
      db.problem.findUnique({
        where: { slug: "mbpp-10-get-the-n-smallest-items-from-a-dataset" },
        select: { sampleTestCases: true, hiddenTestCases: true },
      }),
      db.problem.findUnique({
        where: { slug: "mbpp-1-min-cost" },
        select: { sampleTestCases: true, hiddenTestCases: true },
      }),
      db.problem.findUnique({
        where: { slug: "cf-1015-c-songs-compression" },
        select: { sampleTestCases: true, hiddenTestCases: true },
      }),
    ]);

    expect(mbppEasy).not.toBeNull();
    expect(mbppMedium).not.toBeNull();
    expect(cfEasy).not.toBeNull();

    // 1. Live MBPP Easy (function harness): passing vs buggy
    const easyCases = [
      ...(mbppEasy!.sampleTestCases as unknown as SandboxTestCase[]),
      ...(mbppEasy!.hiddenTestCases as unknown as SandboxTestCase[]),
    ];
    const easyPass = await runCodeInSandbox({
      language: "typescript",
      code: `function smallNnum(list1: number[], n: number): number[] {
        return [...list1].sort((a, b) => a - b).slice(0, n);
      }`,
      testCases: easyCases,
    });
    expect(easyPass.status).toBe("passed");
    expect(easyPass.passedCount).toBe(easyCases.length);

    const easyFail = await runCodeInSandbox({
      language: "typescript",
      code: `function smallNnum(list1: number[], n: number): number[] {
        return list1.slice(0, n);
      }`,
      testCases: easyCases,
    });
    expect(easyFail.status).toBe("failed");
    expect(easyFail.passedCount).toBeLessThan(easyCases.length);

    // 2. Live MBPP Medium (function harness): 2D DP Min Cost
    const medCases = [
      ...(mbppMedium!.sampleTestCases as unknown as SandboxTestCase[]),
      ...(mbppMedium!.hiddenTestCases as unknown as SandboxTestCase[]),
    ];
    const medPass = await runCodeInSandbox({
      language: "typescript",
      code: `function minCost(cost: number[][], m: number, n: number): number {
        const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
        dp[0][0] = cost[0][0];
        for (let i = 1; i <= m; i++) dp[i][0] = dp[i - 1][0] + cost[i][0];
        for (let j = 1; j <= n; j++) dp[0][j] = dp[0][j - 1] + cost[0][j];
        for (let i = 1; i <= m; i++) {
          for (let j = 1; j <= n; j++) {
            dp[i][j] = Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]) + cost[i][j];
          }
        }
        return dp[m][n];
      }`,
      testCases: medCases,
    });
    expect(medPass.status).toBe("passed");
    expect(medPass.passedCount).toBe(medCases.length);

    // 3. Live Codeforces Easy (stdio harness): Songs Compression (2 sample + 8 hidden)
    const stdioCases = [
      ...(cfEasy!.sampleTestCases as unknown as SandboxTestCase[]),
      ...(cfEasy!.hiddenTestCases as unknown as SandboxTestCase[]),
    ];
    const stdioPass = await runCodeInSandbox({
      language: "typescript",
      code: `function solve(input: string): string {
        const tokens = input.trim().split(/\\s+/).map(Number);
        const n = tokens[0];
        const m = tokens[1];
        let sumA = 0;
        const diffs: number[] = [];
        for (let i = 0; i < n; i++) {
          const a = tokens[2 + i * 2];
          const b = tokens[3 + i * 2];
          sumA += a;
          diffs.push(a - b);
        }
        if (sumA <= m) return "0";
        diffs.sort((x, y) => y - x);
        let compressed = 0;
        for (const d of diffs) {
          sumA -= d;
          compressed++;
          if (sumA <= m) return String(compressed);
        }
        return "-1";
      }`,
      testCases: stdioCases,
    });
    expect(stdioPass.status).toBe("passed");
    expect(stdioPass.passedCount).toBe(stdioCases.length);
  }, 15_000);

  it("verifies Docker reference container enforces unprivileged execution, no network, resource limits, HMAC auth, and tmp cleanup", () => {
    const dockerfile = readFileSync(
      path.join(process.cwd(), "docker/sandbox-runner/Dockerfile"),
      "utf8"
    );
    const readme = readFileSync(
      path.join(process.cwd(), "docker/sandbox-runner/README.md"),
      "utf8"
    );
    const serverSrc = readFileSync(
      path.join(process.cwd(), "docker/sandbox-runner/server.mjs"),
      "utf8"
    );

    expect(dockerfile).toContain("USER 10001:10001");
    expect(readme).toContain("--network=none");
    expect(readme).toContain("--read-only");
    expect(readme).toContain("--cap-drop=ALL");
    expect(readme).toContain("--security-opt=no-new-privileges:true");
    expect(readme).toContain("--pids-limit=32");
    expect(readme).toContain("--memory=\"128m\"");
    expect(serverSrc).toContain("x-capabl-signature");
    expect(serverSrc).toContain("fs.rm(workDir, { recursive: true, force: true })");
    expect(SANDBOX_EXECUTION_LIMITS.networkEnabled).toBe(false);
    expect(SANDBOX_EXECUTION_LIMITS.maxPids).toBe(32);
    expect(SANDBOX_EXECUTION_LIMITS.memoryMb).toBe(128);
  });

  it("verifies live Judge Demo DSA workspace lifecycle, recommendation generation, and clean reset isolation", async () => {
    const provisioned = await provisionOrRestoreJudgeWorkspace(null);
    createdJudgeIds.push(provisioned.user.id);
    const demoUserId = provisioned.user.id;

    // 1. Empty workspace generates deterministic recommendations without needing Gemini
    const initialRecs = await getOrRefreshRecommendations(demoUserId, {
      limit: 5,
      useGemini: false,
    });
    expect(initialRecs.length).toBe(5);
    expect(initialRecs.every((r) => r.whyRecommended.length > 10)).toBe(true);

    // 2. Simulating a DSA submission + progress record updates progress & resets cleanly
    const targetProblem = await db.problem.findUnique({
      where: { slug: "mbpp-10-get-the-n-smallest-items-from-a-dataset" },
      select: { id: true },
    });
    expect(targetProblem).not.toBeNull();

    await db.userProblemProgress.create({
      data: {
        userId: demoUserId,
        problemId: targetProblem!.id,
        status: "solved",
        attemptsCount: 1,
        bestPassRate: 1,
        bestScore: 90,
        lastLanguage: "typescript",
        firstSolvedAt: new Date(),
        lastAttemptAt: new Date(),
      },
    });
    await db.problemSubmission.create({
      data: {
        userId: demoUserId,
        problemId: targetProblem!.id,
        language: "typescript",
        code: "function smallNnum(l,n){return [...l].sort((a,b)=>a-b).slice(0,n);}",
        passedCount: 3,
        totalCount: 3,
        passRate: 1,
        status: "passed",
      },
    });

    const afterSolve = await getUserDsaProgress(demoUserId);
    expect(afterSolve.totalSolved).toBe(1);
    expect(afterSolve.topicBreakdown.length).toBe(CANONICAL_DSA_TOPICS.length);

    // 3. Reset clears all DSA submissions, progress, and cached recommendations
    await resetJudgeWorkspace(demoUserId);

    const [progressAfterReset, recsAfterReset, subsAfterReset] =
      await Promise.all([
        db.userProblemProgress.count({ where: { userId: demoUserId } }),
        db.problemRecommendation.count({ where: { userId: demoUserId } }),
        db.problemSubmission.count({ where: { userId: demoUserId } }),
      ]);

    expect(progressAfterReset).toBe(0);
    expect(recsAfterReset).toBe(0);
    expect(subsAfterReset).toBe(0);
  });
});
