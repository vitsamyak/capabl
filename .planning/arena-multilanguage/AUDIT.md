# CAPABL Coding Arena — Multi-Language Audit (Wave 1)

**Date:** 2026-12-09  
**Scope:** Full inspection of the existing Coding Arena UI, API routes, sandbox runner, problem schemas, test harnesses, submission persistence, Digital Twin / Analytics integration, and host/production execution environments.

---

## 1. Existing Coding Arena Architecture

CAPABL's Coding Arena operates in two integrated modes under `/arena` (`src/app/(workspace)/arena/page.tsx`):

1. **Discovery Hub (`/arena`)** — `src/components/arena/CodingArenaDiscovery.tsx`
   - Backed by `/api/problems`, `/api/problems/topics`, `/api/problems/stats`, `/api/problems/recommendations`, and `/api/problems/recommendations/refresh`.
   - Supports Recommended For You, All Problems, Topic Explorer (25 canonical topics), Daily Challenge, Recently Added, Random Problem, difficulty (`Easy`, `Medium`), status (`solved`, `attempted`, `unsolved`), source filter, search, and pagination.
2. **IDE Workspace (`/arena?problem=<slug>` & legacy `/arena?challenge=<slug>`)** — `src/components/arena/CodingArenaWorkspace.tsx`
   - 3-pane resizable split layout (`30% / 40% / 30%` persisted via `src/lib/arena/layout.ts` in `localStorage`) with Focus Mode, keyboard shortcuts (`Cmd/Ctrl+Enter`, `Cmd/Ctrl+Shift+Enter`, `Cmd/Ctrl+.`, `Esc`), Editor Settings popover, session timer, self-hosted Monaco Editor (`/public/monaco/vs`), fallback textarea editor, Console Output (`stdout`/`stderr`), Test Cases list, AI Code Review card, Submission History tab, and Next Picks drawer.
   - Local code drafts are stored per `${activeSlug}:${language}` in `localStorage` (`capabl_arena_${draftKey}`), plus server-persisted `UserProblemProgress.lastCode` / `lastLanguage`.

---

## 2. Current Language Configuration & Gaps

- **Current `SUPPORTED_ARENA_LANGUAGES` (`src/lib/validation.ts`):**
  `["typescript", "javascript", "python", "go"]` — only 4 languages; **missing `c`, `cpp`, `java`, `rust`**.
- **UI Language Selector (`CodingArenaWorkspace.tsx`):**
  Plain `<select>` with labels `"TypeScript"`, `"JavaScript"`, `"Python (Remote Sandbox)"`, `"Go (Remote Sandbox)"`. No icons, no compiler/runtime version display, no per-language execution config or availability probing.
- **Monaco Assets (`public/monaco/vs/basic-languages/monaco.contribution.js`):**
  Self-hosted `monaco-editor@0.58.0` already bundles tokenizers for all 8 target languages: `c`, `cpp`, `java`, `python`, `javascript`, `typescript`, `go`, and `rust`.
- **Database `Problem.supportedLanguages`:**
  Currently defaults to `["typescript", "javascript", "python", "go"]` across `mbpp.ts`, `taco.ts`, `exercism.ts`, and `prisma/schema.prisma`.

---

## 3. Existing Sandbox Infrastructure & Security Audit

### 3.1 Application Sandbox Adapter (`src/lib/sandbox/runner.ts`)
- **Production fail-closed guard:** `resolveSandboxExecutionMode()` requires `SANDBOX_API_URL` (`https:` in production) and `SANDBOX_API_SECRET`. Even if `ALLOW_LOCAL_SANDBOX="true"` is set in `NODE_ENV === "production"`, it returns `{ kind: "unavailable" }` -> HTTP `503`.
- **Remote protocol:** Signs payloads with `Authorization: Bearer <secret>`, `X-Capabl-Timestamp`, and `X-Capabl-Signature: sha256=<hmac>`, capped at `REMOTE_TIMEOUT_MS = 5000`, `MAX_CONCURRENT_REMOTE_RUNS = 8`, `MAX_OUTPUT_BYTES = 65536`.
- **Local Dev Mode (`ALLOW_LOCAL_SANDBOX="true"`, `NODE_ENV !== "production"`):**
  - Currently executes **only** `typescript` and `javascript` via Node.js `--permission --disallow-code-generation-from-strings --max-old-space-size=64` with `--input-type=commonjs-typescript` (type-stripping only, **not** `tsc` compilation — misses TS type errors).
  - Hardcoded rejection for `python` and `go` locally (`sandbox_unavailable`).
  - No support at all for `c`, `cpp`, `java`, `rust`.
  - No structured verdict enum (`Accepted`, `Wrong Answer`, `Compilation Error`, `Runtime Error`, `Time Limit Exceeded`, `Memory Limit Exceeded`, `Internal Execution Error`), no compilation-phase separation, and no memory usage reporting.

### 3.2 Reference Container Worker (`docker/sandbox-runner/`)
- **`Dockerfile`:** `FROM node:22-alpine` with `apk add --no-cache python3 go`, running as unprivileged `10001:10001`.
  - **Missing toolchains:** `gcc` (C17), `g++` (C++20), `openjdk21` (Java 21), `typescript` (`tsc`), and `rust`/`cargo` (Rust stable).
- **`server.mjs`:**
  - JavaScript / TypeScript: Runs via Node `--permission` (no `tsc` type-checking).
  - Python: Runs via `python3 -I -B` (blocks `socket`, `http`, `urllib`, `subprocess`), supports `stdio`, `function`, and `expression` modes. **Bug/Gap:** Python `stdio` runs all test cases in a single interpreter session with `exec`/`eval` semantics and does not isolate global state between test cases or measure memory; `expression` uses JS expressions in catalog challenges rather than Python expressions.
  - Go: **Stub only!** Compiles/runs `main.go` and unconditionally returns `status: "failed"` with `"Go runtime harness compiled; structured Go test vectors require problem harness parity."`
  - C, C++, Java, Rust: **Not implemented** (`Unsupported runner language`).
  - No `/capabilities` endpoint for runtime verification by the Next.js server.

---

## 4. Problem Schema & Format Compatibility Audit

Live PostgreSQL `Problem` table inspection (verified 2026-12-09):

| Source Platform | Harness Type | Total Rows | Runnable | Sample / Test Structure |
|---|---|---:|---:|---|
| Google Research MBPP | `function` | 917 | 917 | `{ kind: "function", fnName, args: [...], expected }` |
| Codeforces (TACO-verified MIT) | `stdio` | 456 | 456 | `{ kind: "stdio", stdin, expectedStdout }` |
| Exercism | `function` | 47 | 47 | `{ kind: "function", fnName, args: [...], expected }` |
| AtCoder Metadata (kenkoooo MIT) | `none` | 40 | 0 | Metadata-only (not runnable) |
| **Total** | — | **1,460** | **1,420** | **1,420 runnable** |

Additional Legacy `AssessmentChallenge` (`kind: "coding"`, `src/lib/assessments/catalog.ts`):
- 5 challenges (`valid-config-brackets`, `sliding-window-log-counter`, `lru-cache-ttl`, `rate-limiter-bucket`, `dependency-cycle-detector`).
- Currently all 5 use JS-only `expression` strings inside `testCases` and only provide starter code for `typescript`, `javascript`, `python`, `go` (with class-based problems `RollingEventCounter`, `LRUCacheWithTTL`, `TokenBucketLimiter`).

Deep type inspection of the 964 `function` problems (`Problem` table):
- **903** have uniform, statically representable JSON parameter & return types (`int`/`long`, `float`, `bool`, `string`, 1D/2D/3D homogeneous arrays).
- **61–68** (mostly Exercism and some MBPP tuples) have heterogeneous arrays (`[int, string]`), `null` values, callback string literals (e.g. `exercism-accumulate`), or structured JSON objects (`{ a: 5, b: 7 }`).
- **Implication:** `stdio` (456 problems) works natively across all 8 languages. Uniform `function` problems (903) can be cleanly harnessed in C++, Java, Go, Rust (and scalar/1D-array subset in C), while heterogeneous/object/lambda `function` problems must accurately scope `supportedLanguages` to dynamic languages (`python`, `javascript`, `typescript`) rather than generating broken typed stubs.

---

## 5. API Handlers, Persistence & Digital Twin Integration

- **DSA Routes:**
  - `POST /api/problems/run`: Origin check, auth, rate limit (`arenaExec`: 20 req / 300s), runs `sampleTestCases` only (`hidden: false`), masks output, returns `503` on `sandbox_unavailable`, **does not** persist submissions or modify Twin scores.
  - `POST /api/problems/submit`: Origin check, auth, rate limit, 15s duplicate guard, runs `sampleTestCases` + `hiddenTestCases`, masks hidden test inputs/expected/actual outputs via `maskHiddenTestResults()`, persists `ProblemSubmission` + `UserProblemProgress`, triggers AI review (`evaluateCodeSubmission`) **after** sandbox execution, and updates `TwinSkill` + `TwinActivityEvent` + `recalculateDigitalTwin()` **strictly only when `isVerifiedPass === true`** (all tests passed).
  - `GET /api/problems/[id]`: Strictly omits raw `hiddenTestCases`, returns `hiddenCaseCount` only.
- **Legacy Arena Routes (`/api/arena`, `/api/arena/run`, `/api/arena/submit`):**
  - Note gap in `/api/arena/submit`: currently awards partial `TwinSkill` score (`Math.max(30, ...)`, `verificationStatus: "Inferred"`) even on failed tests — must ensure failed/error/unavailable sandbox responses never award accepted status or verified Twin scores.
  - Note gap in `ProblemSubmission` & `Submission`: schema has `status`, `durationMs`, `sandboxMode`, but does not yet store canonical `verdict` or `memoryKb` (can store structured execution metrics cleanly or via additive schema/metadata without breaking existing columns).
- **Analytics & Progress:**
  - `src/lib/dsa/progress.ts` (`getUserDsaProgress`) and `src/lib/analytics/engine.ts` (`buildCareerAnalytics`) compute metrics from `ProblemSubmission`, `UserProblemProgress`, and `Submission`, treating `status === "passed"` as solved. Preserving `"passed"` as the DB `status` for `Accepted` preserves 100% compatibility!

---

## 6. Local Host Toolchain & Production Blockers

Verified directly on this host (`Darwin arm64`, 2026-12-09):

| Language | Requested Target | Local Host Binary | Production Container (`docker/sandbox-runner`) | Status |
|---|---|---|---|---|
| C | GCC C17 | `/usr/bin/gcc` (Apple clang 21.0.0, `-std=c17` verified) | Missing in current Dockerfile | Local runnable; Docker upgrade needed |
| C++ | GCC C++20 | `/usr/bin/g++` (Apple clang 21.0.0, `-std=c++20` verified) | Missing in current Dockerfile | Local runnable; Docker upgrade needed |
| Java | OpenJDK 21 | `/usr/bin/javac` & `java` 24.0.1 (`--release 21` verified) | Missing in current Dockerfile | Local runnable; Docker upgrade needed |
| Python | CPython 3.12 | `/Library/Frameworks/Python.framework/Versions/3.14/bin/python3` (3.14.3) | `python3` in Alpine | Local runnable; Docker ready |
| JavaScript | Node.js 22 | `/opt/homebrew/bin/node` (v26.12.1) | `node:22-alpine` | Local & Docker runnable |
| TypeScript | `tsc` + Node.js | `./node_modules/.bin/tsc` (5.9.3) + `node` v26.12.1 | Missing `tsc` in current Dockerfile | Local runnable; Docker upgrade needed |
| Go | Go 1.23+ | **Not installed** (`go not found`) | `go` in Alpine (stubbed harness) | **Blocked locally**; requires Go toolchain or remote sandbox |
| Rust | Rust Stable | **Not installed** (`rustc not found`) | Missing in current Dockerfile | **Blocked locally**; requires Rust toolchain or remote sandbox |
| Docker | Container daemon | **Not installed** (`docker not found`) | N/A | **Blocked locally** for local container tests |

**Production Deployment Blockers (from `.env` inspection):**
- `SANDBOX_API_URL` is unset.
- `SANDBOX_API_SECRET` is unset.
- `ENCRYPTION_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RESEND_API_KEY` are unset locally.
- Remote sandbox container is not yet deployed to production HTTPS infrastructure.

---

## 7. Summary of Required Upgrades

1. **Multi-Language Registry & Capability Discovery:** Server-side registry for all 8 languages (`c`, `cpp`, `java`, `python`, `javascript`, `typescript`, `go`, `rust`) with live capability verification (`probeSandboxCapabilities()`) so the UI **never** exposes a language whose execution runtime is unavailable/unverified.
2. **Real Compilation, Execution, Verdicts & Resource Limits:** Full compile + execute pipeline returning canonical verdicts (`Accepted`, `Wrong Answer`, `Compilation Error`, `Runtime Error`, `Time Limit Exceeded`, `Memory Limit Exceeded`, `Internal Execution Error`), compile/runtime stderr, stdout, execution time, and memory usage.
3. **Problem Compatibility:** Full multi-language `stdio`, typed `function` (MBPP/Exercism), and class/operation (`AssessmentChallenge`) harnesses plus starter templates without altering existing statements or expected outputs.
4. **Hardened Container Sandbox + Judge0 Adapter:** Upgrade `docker/sandbox-runner/` to support all 8 languages with `/capabilities`, `/usr/bin/time` memory/time telemetry, strict isolation, and an optional Judge0 CE provider adapter, keeping production strictly fail-closed.
5. **Coding Arena UI:** Upgraded language dropdown with official `simple-icons` language icons, verified runtime badge/versions, independent per-language saved drafts, unsaved indicator, Monaco syntax highlighting (`c`, `cpp`, `java`, `python`, `javascript`, `typescript`, `go`, `rust`), Reset confirmation, clear compile/runtime error panels, and verdict badges.
