---
phase: "1"
slug: "foundation-and-design-system"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-05"
---

# Phase 1 — Validation Strategy

> Per-phase validation & Gravitas verification contract for Phase 1 execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest + Playwright (to be installed in Wave 0 of Plan 01-01) |
| **Config file** | none — Wave 0 installs (`vitest.config.ts`, `playwright.config.ts`) |
| **Quick run command** | `npx tsc --noEmit && npm run test` |
| **Full suite command** | `npx tsc --noEmit && npm run lint && npm run build && npm run test` |
| **Estimated runtime** | ~25 seconds |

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
| 01-01-01 | 01 | 1 | FND-01 | — | Strict TS + zero legacy naming | static + build | `npx tsc --noEmit && npm run lint` | ❌ W0 | ⬜ pending |
| 01-01-02 | 01 | 1 | FND-02 | T-01-01 | No secrets committed in schema/env | schema + unit | `npx prisma validate` | ❌ W0 | ⬜ pending |
| 01-01-03 | 01 | 1 | FND-04 | — | Responsive AppShell renders cleanly | component + build | `npm run build` | ❌ W0 | ⬜ pending |
| 01-02-01 | 02 | 2 | FND-03 | — | Landing renders Capabl & non-accreditation copy | e2e / unit | `npm run test` | ❌ W0 | ⬜ pending |
| 01-02-02 | 02 | 2 | AUTH-01, AUTH-02 | T-01-02 | Password hashing, 401/redirect on unauth routes | integration | `npm run test` | ❌ W0 | ⬜ pending |
| 01-02-03 | 02 | 2 | AUTH-03 | T-01-03 | Row-level ownership on `PATCH /api/settings` | integration | `npm run test` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest.config.ts` & test helper setup (seeded during Plan 01-01)
- [ ] `tests/auth.test.ts` & `tests/settings.test.ts` — stubs covering registration, middleware redirect, and ownership enforcement

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Visual parity with Google Stitch screenshots (`Landing`, `Authentication`, `Settings`) | FND-03, FND-04 | Subjective pixel/layout alignment against `design.zip` screenshots | Compare rendered `/`, `/auth`, `/settings` at 1440px, 1024px, and 390px against Stitch `screen.png` files |

---

## Validation Sign-Off

- [ ] All tasks have automated verify or Wave 0 dependencies
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] `nyquist_compliant: true` set after Phase 1 validation execution

**Approval:** pending (Phase 1 pre-execution draft)
