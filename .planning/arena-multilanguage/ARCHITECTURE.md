# CAPABL Coding Arena — Multi-Language Execution Architecture (Wave 2)

**Date:** 2026-12-09  
**Goal:** Deliver a production-ready, security-isolated, multi-language Coding Arena supporting C, C++, Java, Python, JavaScript, TypeScript, Go, and Rust across all CAPABL problem formats (`stdio`, `function`, and class/expression challenges) while preserving all existing features, security boundaries, and Digital Twin integrity rules.

---

## 1. Execution Infrastructure Evaluation & Provider Selection

### Evaluated Options

| Option | Strengths | Trade-offs | Verdict |
|---|---|---|---|
| **A. CAPABL Isolated Container Sandbox (`docker/sandbox-runner`)** | Zero extra database/Redis ops; full parity for `stdio`, MBPP/Exercism typed `function`, and class-based challenges; native HMAC-SHA256 + Bearer auth; single-compile multi-testcase execution; `/capabilities` probe; `/usr/bin/time` peak RSS measurement | Requires deploying the hardened Docker container behind HTTPS (`SANDBOX_API_URL`) | **Primary Production Runner** |
| **B. Judge0 CE** | Battle-tested Isolate cgroup sandboxing, 60+ languages, built-in CPU time & memory telemetry | Requires separate PostgreSQL + Redis + privileged cgroups host; `stdio`-centric (function/class challenges require per-submission wrapper generation on app server) | **Supported Optional Provider (`SANDBOX_PROVIDER=judge0`)** |
| **C. Dev-Only Local Isolated Subprocess (`local-dev`)** | Instant local feedback for installed host toolchains (`ALLOW_LOCAL_SANDBOX=true`) | Not container-isolated; Go/Rust may be absent on dev machines | **Strictly Dev-Only (`NODE_ENV !== "production"`)** |

### Selected Architecture
We implement a **pluggable, server-controlled Sandbox Provider Layer**:
1. **Production (`NODE_ENV === "production"`):**
   - Strictly **fails closed** (`HTTP 503`, `sandbox_unavailable`) unless a remote sandbox is configured (`SANDBOX_API_URL` + `SANDBOX_API_SECRET`, or `SANDBOX_PROVIDER=judge0` + `JUDGE0_API_URL`).
   - `ALLOW_LOCAL_SANDBOX=true` is **never** honored in production.
2. **Development (`NODE_ENV !== "production"`):**
   - Uses remote sandbox if `SANDBOX_API_URL` / `JUDGE0_API_URL` is configured.
   - Otherwise, if `ALLOW_LOCAL_SANDBOX === "true"`, runs only languages whose compilers/runtimes are **verified present** on the host, inside ephemeral `mkdtemp` directories with stripped `env` (zero app secrets), `shell: false`, strict timeouts, and `finally` cleanup.
3. **Capability Gate (No Fake Language Exposure):**
   - `getVerifiedSandboxCapabilities()` probes active sandbox capabilities (querying remote `/capabilities` or `/languages` with short cache, or probing local compilers in dev-only mode).
   - Languages whose runtime/compiler is missing or unverified in the active sandbox are **not exposed** as runnable options in the UI.

---

## 2. Server-Side Language Registry (`src/lib/sandbox/languages.ts`)

All compiler commands, flags, versions, file extensions, and limits are defined strictly server-side. Client requests only pass a validated `language` enum key.

| Key | Display Name | Compiler / Runtime Target | Compile Step | Execution Step | Monaco ID |
|---|---|---|---|---|---|
| `c` | C | GCC C17 | `gcc -std=c17 -O2 -Wall -pipe main.c -lm -o sol` | `./sol` | `c` |
| `cpp` | C++ | GCC C++20 | `g++ -std=c++20 -O2 -Wall -pipe main.cpp -o sol` | `./sol` | `cpp` |
| `java` | Java | OpenJDK 21 | `javac --release 21 Main.java` | `java -Xmx128m -XX:+ExitOnOutOfMemoryError Main` | `java` |
| `python` | Python | CPython 3.12+ | — | `python3 -I -B runner.py` | `python` |
| `javascript` | JavaScript | Node.js 22+ | — | `node --permission --disallow-code-generation-from-strings --max-old-space-size=64 runner.js` | `javascript` |
| `typescript` | TypeScript | `tsc` + Node.js | `tsc --target ES2022 --module CommonJS --skipLibCheck --noResolve ...` | `node --permission --disallow-code-generation-from-strings --max-old-space-size=64 runner.js` | `typescript` |
| `go` | Go | Go 1.23+ | `go build -o sol solution.go runner.go` (`GOPROXY=off`, `CGO_ENABLED=0`) | `./sol` | `go` |
| `rust` | Rust | Rust Stable | `rustc --edition 2021 -O main.rs -o sol` | `./sol` | `rust` |

---

## 3. Canonical Verdict & Result Schema

Every execution returns backward-compatible `status` (`passed | failed | timeout | error | sandbox_unavailable`) **plus** canonical competitive-programming fields:

```ts
export type SandboxVerdict =
  | "Accepted"
  | "Wrong Answer"
  | "Compilation Error"
  | "Runtime Error"
  | "Time Limit Exceeded"
  | "Memory Limit Exceeded"
  | "Internal Execution Error";
```

Response contract:
- `verdict`: Canonical `SandboxVerdict`
- `status`: `"passed" | "failed" | "timeout" | "error" | "sandbox_unavailable"`
- `mode`: `"remote-sandbox" | "judge0-sandbox" | "local-dev-sandbox" | "node-permission-sandbox" | "unavailable"`
- `language`: `ArenaLanguage`
- `runtimeVersion`: Verified runtime string (e.g., `"OpenJDK 24.0.1 (--release 21)"`)
- `passedCount`, `totalCount`, `results[]`
- `stdout`, `stderr`, `compileError?`, `runtimeError?`
- `durationMs` (execution time), `memoryKb?` (peak memory in KB when supported)

**Verification Gate Rules:**
- `Accepted` is returned **only** when compilation succeeded (if applicable), all test cases executed cleanly, `totalCount > 0`, and `passedCount === totalCount`.
- Sandbox unavailability (`503`), `Compilation Error`, `Runtime Error`, `Time Limit Exceeded`, `Memory Limit Exceeded`, and `Internal Execution Error` **never** mark a submission `Accepted` and **never** update `TwinSkill` scores or `UserProblemProgress` solved counts.

---

## 4. Multi-Language Problem Compatibility & Test Harnesses

### 4.1 Problem Types Supported Without Altering Problem Bank Data

1. **`stdio` Problems (456 Codeforces / TACO-verified MIT problems)**
   - Supported across **all 8 languages**.
   - Compiled languages compile once, then execute once per test case with exact `stdin` piped to the binary.
   - JS/TS/Python support both `solve(input)` starter templates and direct `stdin`/`input()` scripts.
2. **Uniform Typed `function` Problems (903 MBPP + Exercism problems)**
   - Deterministic `inferFunctionSignature(fnName, testCases)` inspects JSON argument & return types (`int`, `double`, `bool`, `string`, 1D/2D/3D homogeneous arrays).
   - **Python / JS / TS:** Dynamic runner calling `fnName` or `camelCase(fnName)`.
   - **C++20 / Java 21 / Go / Rust:** Native typed test harness generated around the candidate's function (or `Solution` class), serializing return values and comparing against expected JSON outputs.
   - **C17:** Supported natively for scalar/string/1D-array input functions returning scalar/bool/string values; complex nested-array/object problems exclude `c` cleanly via `resolveProblemSupportedLanguages()`.
3. **Heterogeneous / Object / Callback `function` Problems (~61 Exercism/MBPP items)**
   - Scoped accurately to `["python", "javascript", "typescript"]` where untyped dicts/tuples/callbacks are native, avoiding broken static stubs.
4. **Legacy `AssessmentChallenge` (`kind: "coding"`, 5 problems)**
   - Supports **all 8 languages** via structured `operations` / typed harness specs for both function-based (`valid-config-brackets`, `dependency-cycle-detector`) and class/struct-based (`sliding-window-log-counter`, `lru-cache-ttl`, `rate-limiter-bucket`) problems.

---

## 5. Security Isolation Controls

1. **No In-Process / Shell Execution:** Always `spawnSync` with `shell: false`, explicit argument arrays, `cwd: ephemeralWorkDir`, and stripped `env` (zero `DATABASE_URL`, `AUTH_SECRET`, `GEMINI_API_KEY`, `ENCRYPTION_KEY`, `SANDBOX_API_SECRET`).
2. **Ephemeral Cleanup:** Every job workspace (`mkdtemp`) is removed in `finally`.
3. **Network Isolation:**
   - Container runs with `--network=none`, `--read-only`, `--cap-drop=ALL`, `--security-opt=no-new-privileges:true`, `--user 10001:10001`, `--pids-limit=32`, `--memory=256m`, `--cpus=0.5`, `--tmpfs /tmp:rw,nosuid,nodev,size=128m` (no `noexec` on `/tmp` when executing compiled binaries inside `/tmp`, while keeping `nosuid,nodev`!).
   - Node `--permission --disallow-code-generation-from-strings` + blocked `net`/`http`/`https`/`tls`/`dns`/`dgram`; Python `-I -B` + blocked `socket`/`http`/`urllib`/`subprocess`; Go `GOPROXY=off`.
4. **Auth & Anti-Abuse:**
   - HMAC-SHA256 + Bearer authentication (`X-Capabl-Timestamp` 60s replay window + `X-Capabl-Signature`) between Next.js and `capabl-runner`.
   - Server-enforced code size limit (`32,000` chars), timeout limits, output truncation (`64 KB`), concurrency cap (`MAX_CONCURRENT_REMOTE_RUNS = 8`), and distributed rate limiting (`arenaExec`: 20 req / 300s).
   - Hidden test cases (`hidden: true`) are masked by `maskHiddenTestResults()` before returning to browsers and never sent to `/api/problems/run` or `GET /api/problems/[id]`.
