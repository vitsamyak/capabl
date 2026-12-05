---
phase: "4"
slug: "coding-arena-workplace-task-simulations"
status: awaiting_human_verification
nyquist_compliant: false
wave_0_complete: true
created: "2026-12-05"
---

# Phase 4 — Validation Strategy

> Validation & Gravitas verification contract for Phase 4 (`ARENA-01`, `ARENA-02`, `ARENA-03`, `WORK-01`).

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `5.1.2` |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npx tsc --noEmit && npm run test` |
| **Full suite command** | `npx tsc --noEmit && npm run lint && npm run test && npm run build` |

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|--------|
| 04-01-01 | 01 | 1 | ARENA-02 | T-04-01 | Local Node `--permission` sandbox blocks `fs`, `child_process`, `eval`, `process.env` secret reads, and infinite loops via `2500ms` SIGKILL | unit + security | `npm run test` | ✅ passed |
| 04-01-02 | 01 | 1 | ARENA-02 | T-04-02 | Unsupported languages (`python`/`go` without `SANDBOX_API_URL`) return `sandbox_unavailable` instead of running unsandboxed shells or faking results | unit + live E2E | `npm run test` | ✅ passed |
| 04-01-03 | 01 | 1 | ARENA-01, WORK-01 | — | Idempotent challenge seeding populates realistic coding & workplace `AssessmentChallenge` rows in PostgreSQL | unit + live E2E | `npm run test` | ✅ passed |
| 04-02-01 | 02 | 2 | ARENA-03 | T-04-03 | `evaluateCodeSubmission` wraps candidate code in `<untrusted_candidate_submission>` delimiters and validates outputs via Zod | unit | `npm run test` | ✅ passed |
| 04-02-02 | 02 | 2 | ARENA-01, ARENA-02, ARENA-03 | T-04-04 | `POST /api/arena/run` & `/api/arena/submit` enforce `401`, validate language/code length, persist `Submission` + `TwinActivityEvent`, and update Twin scores | integration + live E2E | `npm run test` | ✅ passed |
| 04-02-03 | 02 | 2 | ARENA-01 | — | 3-pane Monaco `/arena` workspace builds cleanly with zero bright-blue or legacy tokens | build + audit | `npm run build` | ✅ passed |
| 04-03-01 | 03 | 3 | WORK-01 | T-04-05 | `POST /api/assessments/workplace` enforces `401`, sanitizes `<untrusted_candidate_submission>`, persists rubric-scored `Submission`, and logs `TwinActivityEvent` | integration + live E2E | `npm run test` | ✅ passed |
| 04-03-02 | 03 | 3 | WORK-01 | — | `/assessments` hub renders Coding Challenge links, interactive Workplace Simulations, and real submission history | build + live E2E | `npm run build` | ✅ passed |

---

## Validation Sign-Off

- [x] Sandbox security tests prove `fs`, `child_process`, `env`, `eval`, and timeout containment
- [x] Prompt-injection & Zod rubric validation verified for both Coding Arena and Workplace evaluators
- [x] All routes (`/arena`, `/assessments`, `/api/arena/*`, `/api/assessments/*`) pass TypeScript, ESLint, Vitest, Production Build, and live PostgreSQL E2E smoke tests
- [ ] `nyquist_compliant: true` recorded upon human visual verification approval

**Approval:** awaiting human visual verification (`04-03` checkpoint)
