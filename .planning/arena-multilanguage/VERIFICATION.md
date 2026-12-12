# CAPABL Multi-Language Coding Arena — Verification Report

**Date:** 2026-12-09  
**Gravitas Verdict:** `PARTIAL` (Codebase, 6 host-verified runtimes, remote HMAC container server protocol, build, lint, and 52/52 Vitest suites PASS; **Production remote deployment + live Go & Rust execution remain BLOCKED** on external infra / missing local `go`, `rustc`, and `docker` binaries).

---

## 1. Verified Language & Runtime Availability (Local Host vs Remote Container Spec)

| Language | Server Key | Local Host Binary (Verified 2026-12-09) | Exposed in Local UI? | Container (`docker/sandbox-runner`) |
|---|---|---|---|---|
| C | `c` | Apple clang 21.0.0 (`/usr/bin/gcc -std=c17`) | **Yes** | `gcc` (Bookworm) configured |
| C++ | `cpp` | Apple clang 21.0.0 (`/usr/bin/g++ -std=c++20`) | **Yes** | `g++` (Bookworm) configured |
| Java | `java` | OpenJDK 24.0.1 (`javac --release 21`) | **Yes** | `openjdk-21-jdk-headless` configured |
| Python | `python` | CPython 3.14.3 (`python3 -I -B`) | **Yes** | `python3` configured |
| JavaScript | `javascript` | Node.js v26.12.1 (`--permission`) | **Yes** | `node:22-bookworm-slim` configured |
| TypeScript | `typescript` | `tsc` 5.9.3 + Node.js v26.12.1 | **Yes** | `typescript@5` + Node 22 configured |
| Go | `go` | **Not installed** (`go not found`) | **No (Blocked/Hidden until verified)** | `golang-go` configured |
| Rust | `rust` | **Not installed** (`rustc not found`) | **No (Blocked/Hidden until verified)** | `rustc` configured |

---

## 2. Test Matrix Results (Real Execution)

All tests executed via `tests/arena-multilanguage-matrix.test.ts`:
- **C (`gcc -std=c17`):** Valid compilation, stdio multi-case + hidden masking, function-based execution, Wrong Answer, Compilation Error, Runtime Error (`abort()`), Infinite Loop Timeout (`Time Limit Exceeded`), Empty Input, Large Input (4,000 ints). **PASS**
- **C++ (`g++ -std=c++20`):** Valid compilation, stdio, function-based, class/fn challenge (`dependency-cycle-detector`), Wrong Answer, Compilation Error, Runtime Error (`std::runtime_error`), Infinite Loop Timeout, Empty Input, Large Input (4,000 ints). **PASS**
- **Java (`javac --release 21` + `java -Xmx128m`):** Valid compilation, stdio, function-based, Wrong Answer, Compilation Error, Runtime Error (`RuntimeException`), Infinite Loop Timeout, Empty Input, Large Input (4,000 ints). **PASS**
- **Python (`python3 -I -B`):** Stdio (`solve()` & `sys.stdin`), function-based, class-based (`LRUCacheWithTTL`), Syntax/Compilation Error, Wrong Answer, Runtime Error (`ZeroDivisionError` & top-level `RuntimeError`), Infinite Loop Timeout, Empty Input, Large Input (4,000 ints). **PASS**
- **JavaScript & TypeScript (`tsc` + `node --permission`):** Real `tsc` compilation (`TS2322` type error caught as `Compilation Error`), stdio, Empty Input, Large Input, Infinite Loop Timeout, module/network isolation (`node:net`, `node:http`, `fs`, `child_process`, `eval`, `process.env` blocked). **PASS**
- **Remote Container Protocol (`docker/sandbox-runner/server.mjs`):** Live localhost HTTP process tested end-to-end with Bearer + HMAC-SHA256 (`X-Capabl-Timestamp`, `X-Capabl-Signature`), `/capabilities` verification, `401` rejection of unsigned callers, real remote C++ execution, and fail-closed `503` / `sandbox_unavailable` in `NODE_ENV=production` when unreachable. **PASS**
- **Go & Rust:** Dynamic capability probing verified (`available: false` when binaries are missing locally; not exposed as runnable in UI; `runCodeInSandbox` returns `sandbox_unavailable`). **Live compilation/execution NOT run locally due to missing `go`, `rustc`, and `docker` on host.**

---

## 3. Remaining Blockers Before Production Sign-Off

1. **Remote Sandbox Deployment:** `SANDBOX_API_URL` and `SANDBOX_API_SECRET` are unset locally; `docker` is not installed on this host, so the `docker/sandbox-runner` image has not yet been built or deployed to a live production container host.
2. **Live Go & Rust Execution Verification:** Must be verified once `docker/sandbox-runner` is built/deployed or `go` + `rustc` are installed in the target environment.
3. **Production Environment Secrets:** `ENCRYPTION_KEY`, `UPSTASH_REDIS_REST_URL`/`TOKEN`, `RESEND_API_KEY`, and `CSP_ENFORCE` remain pre-launch deployment tasks.
