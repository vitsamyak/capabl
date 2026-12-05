---
phase: "7"
slug: "production-hardening-launch-readiness"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-05"
---

# Phase 7 — Validation Strategy

> Security, reliability, and final closure verification matrix for Phase 7 (`HARD-01` .. `HARD-07`).

---

## Per-Plan Verification Map

| Plan | Wave | Requirements | Threat / Blocker Focus | Verification Type | Target Command / Gate | Status |
|---|---|---|---|---|---|---|
| `07-01` | 1 | `HARD-01` | Remote container sandbox auth, response Zod checks, prod local-runner kill-switch, local `node:net`/`http` block | unit + integration | `npm run test -- tests/sandbox-remote-security.test.ts` | ⬜ pending |
| `07-02` | 2 | `HARD-02` | Distributed IP + user rate limits (`429`, `Retry-After`) across auth, upload, arena, AI, interview | unit + integration | `npm run test -- tests/rate-limit.test.ts` | ⬜ pending |
| `07-03` | 3 | `HARD-03` | Security headers, Monaco-compatible CSP, origin/CSRF checks, AES-256-GCM OAuth token encryption | unit + build | `npm run test -- tests/security-hardening.test.ts && npm run build` | ⬜ pending |
| `07-04` | 4 | `HARD-04` | Expiring single-use password reset, enforced TOTP 2FA + recovery codes, no un-enforced DB flags | integration | `npm run test -- tests/auth-hardening.test.ts` | ⬜ pending |
| `07-05` | 5 | `HARD-05`, `HARD-06` | Safe `npm audit` patches, `src/proxy.ts` migration, startup env check, scrubbed logs, `.env.example`, runbooks | unit + build + audit | `npm run test -- tests/proxy-env.test.ts && npm run build && npm audit` | ⬜ pending |
| `07-06` | 6 | `HARD-07` | Full regression (`tsc`, `eslint`, `vitest`, `build`, E2E) + **Human Visual Verification of `04-03` (`/assessments`)** | full + checkpoint | `npx prisma validate && npx tsc --noEmit && npm run lint && npm run test && npm run build` | ⬜ pending |
