---
phase: "1"
slug: "foundation-and-design-system"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-05"
---

# Phase 1 — Validation Strategy

> Per-phase validation & Gravitas verification contract for Phase 1 execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `5.1.2` |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npx tsc --noEmit && npm run test` |
| **Full suite command** | `npx tsc --noEmit && npm run lint && npm run build && npm run test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx tsc --noEmit && npm run test`
- **After every plan wave:** Run `npx tsc --noEmit && npm run lint && npm run build && npm run test`
- **Before `/gsd-verify-work`:** Full suite must be green + Gravitas contract verdict `VERDICT: PASS`
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 1 | FND-01 | — | Strict TS + zero legacy naming | static + build | `npx tsc --noEmit && npm run lint` | ✅ | ✅ green |
| 01-01-02 | 01 | 1 | FND-02 | T-01-01 | No secrets committed in schema/env | schema + migrate | `npx prisma validate` | ✅ | ✅ green |
| 01-01-03 | 01 | 1 | FND-04 | — | Responsive AppShell builds cleanly | build | `npm run build` | ✅ | ✅ green |
| 01-02-01 | 02 | 2 | FND-03 | — | Landing renders Capabl & non-accreditation copy | http smoke + build | `npm run build` | ✅ | ✅ green |
| 01-02-02 | 02 | 2 | AUTH-01, AUTH-02 | T-01-02 | Password hashing, 307 redirect on unauth routes | unit + integration | `npm run test` | ✅ (`tests/auth.test.ts`) | ✅ green |
| 01-02-03 | 02 | 2 | AUTH-03 | T-01-03 | Row-level ownership + 401 on `PATCH /api/settings` | integration | `npm run test` | ✅ (`tests/settings.test.ts`) | ✅ green |

---

## Wave 0 Requirements

- [x] `vitest.config.ts` & Vitest setup installed
- [x] `tests/auth.test.ts` & `tests/settings.test.ts` passing (`8/8`)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Visual parity with revised Luxury Editorial Enterprise system (`Landing`, `Authentication`, `Settings`) | FND-03, FND-04 | Subjective visual review against `.planning/research/DESIGN.md` | Run `npm run dev`, inspect `http://localhost:3000`, `/auth`, and `/settings` (`#0B0B0B` / `#171717` / `#C6B99F` champagne, zero blue/neon glows), and reply `"approved"` |

---

## Validation Sign-Off

- [x] All tasks have automated verify or Wave 0 dependencies
- [x] Wave 0 covers all references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** automated checks passed 2026-12-05 (`VERDICT: PASS`); manual visual checkpoint pending user sign-off.
