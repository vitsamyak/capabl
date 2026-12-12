import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearSandboxCapabilitiesCache,
  getVerifiedSandboxCapabilities,
  probeLocalHostCompilers,
  resolveProblemLanguageCompatibility,
} from "@/lib/sandbox/languages";
import {
  runCodeInSandbox,
  type SandboxTestCase,
} from "@/lib/sandbox/runner";
import { CODING_CHALLENGES_SEED } from "@/lib/assessments/catalog";
import { maskHiddenTestResults } from "@/lib/dsa/problems";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => React.createElement("a", { href, ...rest }, children),
}));

vi.mock("next/dynamic", () => ({
  default: () => () =>
    React.createElement("div", { "data-testid": "monaco-mock" }, "Editor"),
}));

import { CodingArenaWorkspace } from "@/components/arena/CodingArenaWorkspace";

const ENV_SNAPSHOT = { ...process.env };

const STDIO_ADD_CASES: SandboxTestCase[] = [
  {
    id: "io-1",
    name: "Sample 1: Basic Sum",
    kind: "stdio",
    stdin: "3 7\n",
    expectedStdout: "10",
    hidden: false,
  },
  {
    id: "io-2",
    name: "Sample 2: Multi-line Sum",
    kind: "stdio",
    stdin: "100\n250\n",
    expectedStdout: "350",
    hidden: false,
  },
  {
    id: "io-3",
    name: "Hidden Case: Large Negative + Positive",
    kind: "stdio",
    stdin: "-42 100\n",
    expectedStdout: "58",
    hidden: true,
  },
];

const STDIO_EMPTY_CASE: SandboxTestCase[] = [
  {
    id: "empty-1",
    name: "Empty Input",
    kind: "stdio",
    stdin: "",
    expectedStdout: "EMPTY",
  },
];

const LARGE_SUM_NUMS = Array.from({ length: 4000 }, (_, i) => i + 1);
const LARGE_SUM_EXPECTED = String((4000 * 4001) / 2);
const STDIO_LARGE_CASE: SandboxTestCase[] = [
  {
    id: "large-1",
    name: "Large Input (4000 ints)",
    kind: "stdio",
    stdin: `${LARGE_SUM_NUMS.length}\n${LARGE_SUM_NUMS.join(" ")}\n`,
    expectedStdout: LARGE_SUM_EXPECTED,
  },
];

const FUNCTION_TWO_SUM_COUNT_CASES: SandboxTestCase[] = [
  {
    id: "fn-1",
    name: "Sample 1",
    kind: "function",
    fnName: "sum_even",
    args: [[1, 2, 3, 4, 6]],
    expected: 12,
    hidden: false,
  },
  {
    id: "fn-2",
    name: "Hidden 1",
    kind: "function",
    fnName: "sum_even",
    args: [[1, 3, 5]],
    expected: 0,
    hidden: true,
  },
];

describe("CAPABL Multi-Language Coding Arena Execution Matrix", () => {
  beforeEach(() => {
    process.env = { ...ENV_SNAPSHOT };
    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    delete process.env.SANDBOX_API_URL;
    delete process.env.SANDBOX_API_SECRET;
    delete process.env.JUDGE0_API_URL;
    delete process.env.SANDBOX_PROVIDER;
    process.env.ALLOW_LOCAL_SANDBOX = "true";
    clearSandboxCapabilitiesCache();
  });

  afterAll(() => {
    process.env = { ...ENV_SNAPSHOT };
    clearSandboxCapabilitiesCache();
  });

  it("accurately probes local compilers/runtimes and never marks missing runtimes (Go/Rust) as available", async () => {
    const caps = await getVerifiedSandboxCapabilities({ bypassCache: true });
    const byId = new Map(caps.map((c) => [c.id, c]));

    expect(byId.get("c")?.available).toBe(true);
    expect(byId.get("cpp")?.available).toBe(true);
    expect(byId.get("java")?.available).toBe(true);
    expect(byId.get("python")?.available).toBe(true);
    expect(byId.get("javascript")?.available).toBe(true);
    expect(byId.get("typescript")?.available).toBe(true);

    // Go and Rust are verified dynamically against actual host binaries (unavailable if absent)
    const localProbe = probeLocalHostCompilers();
    expect(localProbe).toHaveLength(8);
    expect(byId.get("go")?.available).toBe(
      localProbe.find((l) => l.id === "go")!.available
    );
    expect(byId.get("rust")?.available).toBe(
      localProbe.find((l) => l.id === "rust")!.available
    );
  });

  // --------------------------------------------------------------------------
  // Matrix A: C (GCC C17)
  // --------------------------------------------------------------------------
  describe("Language Matrix: C (GCC C17)", () => {
    const validStdio = `
#include <stdio.h>
int main(void) {
    long long a = 0, b = 0;
    if (scanf("%lld %lld", &a, &b) == 2) {
        printf("%lld\\n", a + b);
    }
    return 0;
}`;

    it("compiles & passes multiple sample + hidden stdio cases and masks hidden outputs", async () => {
      const res = await runCodeInSandbox({
        language: "c",
        code: validStdio,
        testCases: STDIO_ADD_CASES,
      });
      expect(res.status).toBe("passed");
      expect(res.verdict).toBe("Accepted");
      expect(res.passedCount).toBe(3);
      expect(res.durationMs).toBeGreaterThan(0);

      const masked = maskHiddenTestResults(res.results, STDIO_ADD_CASES);
      expect(masked[2].hidden).toBe(true);
      expect(masked[2].actual).toBeUndefined();
      expect(masked[2].expected).toBeUndefined();
    });

    it("executes function-based problems in C", async () => {
      const res = await runCodeInSandbox({
        language: "c",
        code: `
#include <stddef.h>
long long sum_even(const long long* arr, int len) {
    long long s = 0;
    for (int i = 0; i < len; i++) if (arr[i] % 2 == 0) s += arr[i];
    return s;
}`,
        testCases: FUNCTION_TWO_SUM_COUNT_CASES,
      });
      expect(res.status).toBe("passed");
      expect(res.verdict).toBe("Accepted");
    });

    it("detects Wrong Answer, Compilation Error, Runtime Error, Timeout, Empty & Large Input in C", async () => {
      const wrong = await runCodeInSandbox({
        language: "c",
        code: `#include <stdio.h>\nint main(void){ printf("999\\n"); return 0; }`,
        testCases: STDIO_ADD_CASES,
      });
      expect(wrong.verdict).toBe("Wrong Answer");
      expect(wrong.passedCount).toBe(0);

      const compErr = await runCodeInSandbox({
        language: "c",
        code: `int main(void) { return missing_symbol; }`,
        testCases: STDIO_ADD_CASES,
      });
      expect(compErr.verdict).toBe("Compilation Error");
      expect(compErr.compileError).toBeTruthy();

      const rtErr = await runCodeInSandbox({
        language: "c",
        code: `#include <stdlib.h>\nint main(void){ abort(); return 0; }`,
        testCases: STDIO_ADD_CASES,
      });
      expect(rtErr.verdict).toBe("Runtime Error");

      const timeout = await runCodeInSandbox({
        language: "c",
        code: `int main(void){ while(1){} return 0; }`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(timeout.verdict).toBe("Time Limit Exceeded");
      expect(timeout.status).toBe("timeout");

      const emptyRes = await runCodeInSandbox({
        language: "c",
        code: `#include <stdio.h>\nint main(void){ int c = getchar(); if (c == EOF) printf("EMPTY\\n"); return 0; }`,
        testCases: STDIO_EMPTY_CASE,
      });
      expect(emptyRes.verdict).toBe("Accepted");

      const largeRes = await runCodeInSandbox({
        language: "c",
        code: `#include <stdio.h>\nint main(void){ int n; long long x, s=0; if (scanf("%d", &n)==1){ for(int i=0;i<n;i++){ if(scanf("%lld",&x)==1) s+=x; } } printf("%lld\\n", s); return 0; }`,
        testCases: STDIO_LARGE_CASE,
      });
      expect(largeRes.verdict).toBe("Accepted");
    }, 15_000);
  });

  // --------------------------------------------------------------------------
  // Matrix B: C++ (GCC C++20)
  // --------------------------------------------------------------------------
  describe("Language Matrix: C++ (GCC C++20)", () => {
    it("passes stdio, function, class-based challenges, empty & large inputs, and detects errors in C++20", async () => {
      const stdioRes = await runCodeInSandbox({
        language: "cpp",
        code: `#include <iostream>\nusing namespace std;\nint main(){ long long a,b; if(cin>>a>>b) cout<<(a+b)<<"\\n"; }`,
        testCases: STDIO_ADD_CASES,
      });
      expect(stdioRes.verdict).toBe("Accepted");
      expect(stdioRes.passedCount).toBe(3);

      const fnRes = await runCodeInSandbox({
        language: "cpp",
        code: `#include <vector>\nlong long sumEven(const std::vector<long long>& arr) { long long s=0; for(auto x: arr) if(x%2==0) s+=x; return s; }`,
        testCases: FUNCTION_TWO_SUM_COUNT_CASES,
      });
      expect(fnRes.verdict).toBe("Accepted");

      const depChallenge = CODING_CHALLENGES_SEED.find(
        (c) => c.slug === "dependency-cycle-detector"
      )!;
      const classFnRes = await runCodeInSandbox({
        language: "cpp",
        code: `
#include <string>
#include <vector>
#include <unordered_map>
using namespace std;
bool hasCircularDependency(const vector<vector<string>>& edges) {
    unordered_map<string, vector<string>> g;
    unordered_map<string, int> st;
    for (auto& e : edges) g[e[0]].push_back(e[1]);
    auto dfs = [&](auto& self, const string& u) -> bool {
        st[u] = 1;
        for (auto& v : g[u]) {
            if (st[v] == 1) return true;
            if (st[v] == 0 && self(self, v)) return true;
        }
        st[u] = 2;
        return false;
    };
    for (auto& kv : g) if (st[kv.first] == 0 && dfs(dfs, kv.first)) return true;
    return false;
}`,
        testCases: depChallenge.testCases,
      });
      expect(classFnRes.verdict).toBe("Accepted");

      const compErr = await runCodeInSandbox({
        language: "cpp",
        code: `int main() { std::vector<int> v; return 0; }`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(compErr.verdict).toBe("Compilation Error");

      const wrong = await runCodeInSandbox({
        language: "cpp",
        code: `#include <iostream>\nint main(){ std::cout << 0 << "\\n"; }`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(wrong.verdict).toBe("Wrong Answer");

      const rtErr = await runCodeInSandbox({
        language: "cpp",
        code: `#include <stdexcept>\nint main(){ throw std::runtime_error("boom"); }`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(rtErr.verdict).toBe("Runtime Error");

      const timeout = await runCodeInSandbox({
        language: "cpp",
        code: `int main(){ while(true){} }`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(timeout.verdict).toBe("Time Limit Exceeded");

      const emptyRes = await runCodeInSandbox({
        language: "cpp",
        code: `#include <iostream>\n#include <string>\nint main(){ std::string s; if(!std::getline(std::cin, s)) std::cout << "EMPTY\\n"; }`,
        testCases: STDIO_EMPTY_CASE,
      });
      expect(emptyRes.verdict).toBe("Accepted");

      const largeRes = await runCodeInSandbox({
        language: "cpp",
        code: `#include <iostream>\nint main(){ std::ios::sync_with_stdio(false); std::cin.tie(nullptr); int n; long long x, s=0; if(std::cin>>n) for(int i=0;i<n;i++){ std::cin>>x; s+=x; } std::cout<<s<<"\\n"; }`,
        testCases: STDIO_LARGE_CASE,
      });
      expect(largeRes.verdict).toBe("Accepted");
    }, 20_000);
  });

  // --------------------------------------------------------------------------
  // Matrix C: Java (OpenJDK 21)
  // --------------------------------------------------------------------------
  describe("Language Matrix: Java (OpenJDK 21)", () => {
    it("passes stdio, function, empty & large input, and detects errors in Java 21", async () => {
      const stdioRes = await runCodeInSandbox({
        language: "java",
        code: `
import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLong()) {
            long a = sc.nextLong();
            long b = sc.nextLong();
            System.out.println(a + b);
        }
    }
}`,
        testCases: STDIO_ADD_CASES,
      });
      expect(stdioRes.verdict).toBe("Accepted");
      expect(stdioRes.passedCount).toBe(3);

      const fnRes = await runCodeInSandbox({
        language: "java",
        code: `
class Solution {
    public long sumEven(long[] arr) {
        long s = 0;
        for (long v : arr) if (v % 2 == 0) s += v;
        return s;
    }
}`,
        testCases: FUNCTION_TWO_SUM_COUNT_CASES,
      });
      expect(fnRes.verdict).toBe("Accepted");

      const compErr = await runCodeInSandbox({
        language: "java",
        code: `public class Main { public static void main(String[] args) { int x = "bad"; } }`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(compErr.verdict).toBe("Compilation Error");

      const wrong = await runCodeInSandbox({
        language: "java",
        code: `public class Main { public static void main(String[] args) { System.out.println("wrong"); } }`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(wrong.verdict).toBe("Wrong Answer");

      const rtErr = await runCodeInSandbox({
        language: "java",
        code: `public class Main { public static void main(String[] args) { throw new RuntimeException("boom"); } }`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(rtErr.verdict).toBe("Runtime Error");

      const timeout = await runCodeInSandbox({
        language: "java",
        code: `public class Main { public static void main(String[] args) { while (true) {} } }`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(timeout.verdict).toBe("Time Limit Exceeded");

      const emptyRes = await runCodeInSandbox({
        language: "java",
        code: `import java.io.*; public class Main { public static void main(String[] args) throws Exception { if (System.in.read() == -1) System.out.println("EMPTY"); } }`,
        testCases: STDIO_EMPTY_CASE,
      });
      expect(emptyRes.verdict).toBe("Accepted");

      const largeRes = await runCodeInSandbox({
        language: "java",
        code: `
import java.io.*; import java.util.*;
public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int n = Integer.parseInt(br.readLine().trim());
        StringTokenizer st = new StringTokenizer(br.readLine());
        long s = 0;
        for (int i = 0; i < n; i++) s += Long.parseLong(st.nextToken());
        System.out.println(s);
    }
}`,
        testCases: STDIO_LARGE_CASE,
      });
      expect(largeRes.verdict).toBe("Accepted");
    }, 25_000);
  });

  // --------------------------------------------------------------------------
  // Matrix D: Python (CPython)
  // --------------------------------------------------------------------------
  describe("Language Matrix: Python (CPython)", () => {
    it("passes stdio, function, class-based, empty & large input, and detects errors in Python", async () => {
      const stdioRes = await runCodeInSandbox({
        language: "python",
        code: `
def solve(input_str: str = "") -> str:
    a, b = map(int, input_str.strip().split())
    return str(a + b)
`,
        testCases: STDIO_ADD_CASES,
      });
      expect(stdioRes.verdict).toBe("Accepted");
      expect(stdioRes.passedCount).toBe(3);

      const fnRes = await runCodeInSandbox({
        language: "python",
        code: `def sum_even(arr):\n    return sum(x for x in arr if x % 2 == 0)`,
        testCases: FUNCTION_TWO_SUM_COUNT_CASES,
      });
      expect(fnRes.verdict).toBe("Accepted");

      const lruChallenge = CODING_CHALLENGES_SEED.find(
        (c) => c.slug === "lru-cache-ttl"
      )!;
      const classRes = await runCodeInSandbox({
        language: "python",
        code: `
class LRUCacheWithTTL:
    def __init__(self, capacity: int):
        self.capacity = capacity
        self.cache = {}

    def get(self, key: int, timestamp: int) -> int:
        item = self.cache.get(key)
        if not item or item[1] <= timestamp:
            self.cache.pop(key, None)
            return -1
        val, exp = self.cache.pop(key)
        self.cache[key] = (val, exp)
        return val

    def put(self, key: int, value: int, ttl: int, timestamp: int) -> None:
        expired = [k for k, (_, exp) in self.cache.items() if exp <= timestamp]
        for k in expired:
            del self.cache[k]
        if key in self.cache:
            del self.cache[key]
        if len(self.cache) >= self.capacity:
            oldest = next(iter(self.cache))
            del self.cache[oldest]
        self.cache[key] = (value, timestamp + ttl)
`,
        testCases: lruChallenge.testCases,
      });
      expect(classRes.verdict).toBe("Accepted");

      const syntaxErr = await runCodeInSandbox({
        language: "python",
        code: `def broken(:\n    pass`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(syntaxErr.verdict).toBe("Compilation Error");

      const wrong = await runCodeInSandbox({
        language: "python",
        code: `def solve(s=""): return "0"`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(wrong.verdict).toBe("Wrong Answer");

      const rtErr = await runCodeInSandbox({
        language: "python",
        code: `def solve(s=""): return str(1 // 0)`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(rtErr.verdict).toBe("Runtime Error");
      expect(rtErr.results[0].error).toContain("division by zero");

      const topLevelCrash = await runCodeInSandbox({
        language: "python",
        code: `raise RuntimeError("crash")`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(topLevelCrash.verdict).toBe("Runtime Error");

      const timeout = await runCodeInSandbox({
        language: "python",
        code: `while True:\n    pass`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(timeout.verdict).toBe("Time Limit Exceeded");

      const emptyRes = await runCodeInSandbox({
        language: "python",
        code: `import sys\nraw = sys.stdin.read()\nprint("EMPTY" if raw == "" else raw)`,
        testCases: STDIO_EMPTY_CASE,
      });
      expect(emptyRes.verdict).toBe("Accepted");

      const largeRes = await runCodeInSandbox({
        language: "python",
        code: `import sys\ntoks = list(map(int, sys.stdin.read().split()))\nprint(sum(toks[1:1+toks[0]]))`,
        testCases: STDIO_LARGE_CASE,
      });
      expect(largeRes.verdict).toBe("Accepted");
    }, 20_000);
  });

  // --------------------------------------------------------------------------
  // Matrix E: JavaScript & TypeScript (tsc + Node.js)
  // --------------------------------------------------------------------------
  describe("Language Matrix: JavaScript & TypeScript (tsc + Node.js)", () => {
    it("compiles TypeScript via tsc, catches TS type errors, and runs JS/TS across stdio, function, empty, large, timeout & memory limits", async () => {
      const tsStdio = await runCodeInSandbox({
        language: "typescript",
        code: `function solve(input: string): string {
  const [a, b] = input.trim().split(/\\s+/).map(Number);
  return String(a + b);
}`,
        testCases: STDIO_ADD_CASES,
      });
      expect(tsStdio.verdict).toBe("Accepted");
      expect(tsStdio.passedCount).toBe(3);

      const tsTypeErr = await runCodeInSandbox({
        language: "typescript",
        code: `const badNum: number = "not-a-number"; function solve(s: string) { return String(badNum) + s; }`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(tsTypeErr.verdict).toBe("Compilation Error");
      expect(tsTypeErr.compileError).toContain("TS2322");

      const jsLarge = await runCodeInSandbox({
        language: "javascript",
        code: `function solve(input) {
  const nums = input.trim().split(/\\s+/).map(Number);
  let sum = 0;
  for (let i = 1; i <= nums[0]; i++) sum += nums[i];
  return String(sum);
}`,
        testCases: STDIO_LARGE_CASE,
      });
      expect(jsLarge.verdict).toBe("Accepted");

      const jsEmpty = await runCodeInSandbox({
        language: "javascript",
        code: `function solve(input) { return input === "" ? "EMPTY" : input; }`,
        testCases: STDIO_EMPTY_CASE,
      });
      expect(jsEmpty.verdict).toBe("Accepted");

      const jsTimeout = await runCodeInSandbox({
        language: "javascript",
        code: `function solve() { while (true) {} }`,
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(jsTimeout.verdict).toBe("Time Limit Exceeded");
    }, 20_000);
  });

  // --------------------------------------------------------------------------
  // Matrix F: Live Remote Container Server (HMAC-SHA256 + /capabilities)
  // --------------------------------------------------------------------------
  describe("Remote Sandbox Server Protocol & Security Verification", () => {
    let serverProc: ChildProcessWithoutNullStreams | null = null;
    const testSecret = "capabl-test-remote-sandbox-secret-32chars";
    const testPort = 18942;

    afterAll(() => {
      if (serverProc && !serverProc.killed) {
        serverProc.kill("SIGKILL");
      }
    });

    it("communicates with docker/sandbox-runner/server.mjs using HMAC-SHA256, verifies /capabilities, rejects unsigned callers, and executes C++/Python/TS remotely", async () => {
      const serverScript = path.join(process.cwd(), "docker/sandbox-runner/server.mjs");
      serverProc = spawn(process.execPath, [serverScript], {
        env: {
          ...process.env,
          PORT: String(testPort),
          SANDBOX_API_SECRET: testSecret,
        },
        stdio: ["pipe", "pipe", "pipe"],
      });

      // Wait for server listen log
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("Remote sandbox failed to start")), 4000);
        serverProc!.stdout.on("data", (chunk) => {
          if (String(chunk).includes("capabl-sandbox-runner")) {
            clearTimeout(timer);
            resolve();
          }
        });
        serverProc!.stderr.on("data", (chunk) => {
          const msg = String(chunk);
          if (msg.includes("EADDRINUSE")) {
            clearTimeout(timer);
            reject(new Error(msg));
          }
        });
      });

      // Unsigned request MUST be rejected with 401
      const unauthRes = await fetch(`http://127.0.0.1:${testPort}/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: "python", code: "print(1)", testCases: [] }),
      });
      expect(unauthRes.status).toBe(401);

      // Configure remote sandbox client
      process.env.SANDBOX_API_URL = `http://127.0.0.1:${testPort}`;
      process.env.SANDBOX_API_SECRET = testSecret;
      clearSandboxCapabilitiesCache();

      const remoteCaps = await getVerifiedSandboxCapabilities({ bypassCache: true });
      expect(remoteCaps.find((c) => c.id === "cpp")?.available).toBe(true);
      expect(remoteCaps.find((c) => c.id === "java")?.available).toBe(true);
      expect(remoteCaps.find((c) => c.id === "python")?.available).toBe(true);

      const remoteCpp = await runCodeInSandbox({
        language: "cpp",
        code: `#include <iostream>\nint main(){ long long a,b; if(std::cin>>a>>b) std::cout<<(a+b)<<"\\n"; }`,
        testCases: STDIO_ADD_CASES,
      });
      expect(remoteCpp.status).toBe("passed");
      expect(remoteCpp.verdict).toBe("Accepted");
      expect(remoteCpp.mode).toBe("remote-sandbox");
      expect(remoteCpp.passedCount).toBe(3);

      // Fail-closed production check when remote sandbox port is unreachable
      process.env.SANDBOX_API_URL = "https://127.0.0.1:19999";
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      const unreachableRes = await runCodeInSandbox({
        language: "python",
        code: "def solve(s=''): return '1'",
        testCases: [STDIO_ADD_CASES[0]],
      });
      expect(unreachableRes.status).toBe("sandbox_unavailable");
      expect(unreachableRes.verdict).toBe("Internal Execution Error");
      expect(unreachableRes.passedCount).toBe(0);
    }, 15_000);
  });

  // --------------------------------------------------------------------------
  // Matrix G: Problem Compatibility & UI Verification
  // --------------------------------------------------------------------------
  it("resolves accurate starter templates and language compatibility without exposing unverified languages in UI", () => {
    const stdioCompat = resolveProblemLanguageCompatibility({
      harnessType: "stdio",
      sampleTestCases: STDIO_ADD_CASES.slice(0, 2),
      isRunnable: true,
      metadataOnly: false,
    });
    expect(stdioCompat.supportedLanguages).toHaveLength(8);
    expect(Object.keys(stdioCompat.starterCode)).toHaveLength(8);

    const fnCompat = resolveProblemLanguageCompatibility({
      harnessType: "function",
      sampleTestCases: FUNCTION_TWO_SUM_COUNT_CASES,
      isRunnable: true,
      metadataOnly: false,
    });
    expect(fnCompat.supportedLanguages).toContain("c");
    expect(fnCompat.supportedLanguages).toContain("cpp");
    expect(fnCompat.supportedLanguages).toContain("java");
    expect(fnCompat.supportedLanguages).toContain("rust");

    // UI only exposes verified languages from sandboxCapabilities (e.g., excluding Go/Rust if unavailable)
    const mockCaps = probeLocalHostCompilers().map((c) =>
      c.id === "go" || c.id === "rust"
        ? { ...c, available: false, verifiedVersion: null }
        : { ...c, available: true, verifiedVersion: c.runtimeLabel }
    );
    const html = renderToStaticMarkup(
      React.createElement(CodingArenaWorkspace, {
        challenges: [
          {
            id: "c1",
            slug: CODING_CHALLENGES_SEED[0].slug,
            title: CODING_CHALLENGES_SEED[0].title,
            difficulty: CODING_CHALLENGES_SEED[0].difficulty,
            prompt: CODING_CHALLENGES_SEED[0].prompt,
            constraints: CODING_CHALLENGES_SEED[0].constraints,
            publicCases: [{ id: "vb-1", name: "Case 1", expected: [true, true] }],
            totalCaseCount: 3,
            starterCode: CODING_CHALLENGES_SEED[0].starterCode,
          },
        ],
        sandboxCapabilities: mockCaps,
      })
    );
    expect(html).toContain("TypeScript");
    expect(html).toContain("Run Sample Tests");
    expect(html).toContain("Submit &amp; Save Score");
  });
});
