---
phase: "7"
slug: "production-hardening-launch-readiness"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-05"
---

# Phase 7 — Validation Strategy (Revised)

> Security, reliability, and explicit verification boundaries for Phase 7 (`HARD-01` .. `HARD-07`).

---

## Per-Plan Verification Map

| Plan | Wave | Requirements | Threat / Blocker Focus | Verification Type | Target Command / Gate | Verification Distinction |
|---|---|---|---|---|---|---|
| `07-01` | 1 | `HARD-01` | Fail-closed prod sandbox (`503`/`422`), `ALLOW_LOCAL_SANDBOX="true"` dev opt-in, HMAC/Bearer auth, Zod remote parsing, `node:net`/`http` block, ephemeral Docker runner blueprint | unit + integration | `npm run test -- tests/sandbox-remote-security.test.ts` | Client + Docker spec verified locally; live hosted sandbox remains `UNVERIFIED_IN_PROD` until remote container service is deployed |
| `07-02` | 2 | `HARD-02` | Upstash Redis prod backend + concurrency-safe atomic PostgreSQL `RateLimitBucket` fallback (`429`, `Retry-After`) + env backend validation | unit + integration | `npm run test -- tests/rate-limit.test.ts` | Atomic SQL & Redis paths verified via tests + local Postgres |
| `07-03` | 3 | `HARD-03` | Self-hosted `/public/monaco/vs` worker loading, `Content-Security-Policy-Report-Only` validation before enforcement, Origin/CSRF check, AES-256-GCM OAuth token encryption | unit + build + browser check | `npm run test -- tests/security-hardening.test.ts && npm run build` | Monaco `/public/monaco/vs` workers, Auth, & SpeechRecognition verified under Report-Only CSP |
| `07-04` | 4 | `HARD-04` | Single-use hashed 30m reset token, session invalidation (`passwordUpdatedAt`), dev-only mail preview (`NODE_ENV === "development"`), anti-replay TOTP (`twoFactorLastUsedStep`), hashed backup codes, verified 2FA gate | unit + integration | `npm run test -- tests/auth-hardening.test.ts` | Auth flows verified locally; live email delivery requires production `RESEND_API_KEY` |
| `07-05` | 5 | `HARD-05`, `HARD-06` | Non-breaking `npm audit` patches (`dompurify`, `monaco-editor`), Prisma 6 CLI advisory note + `.planning/PRISMA-V7-MIGRATION-NOTE.md`, `src/proxy.ts` migration, env validator, secret-safe logger, runbooks | unit + build + audit | `npm run test -- tests/proxy-env.test.ts && npm run build && npm audit` | Prisma 7 explicitly deferred; proxy build deprecation eliminated |
| `07-06` | 6 | `HARD-07`, `ARENA-01`–`03`, `WORK-01` | Full regression + live E2E + **Human Visual Verification of `04-03` (`/assessments`)** + live CSP verification & honest external infra status log | full + checkpoint | `npx prisma validate && npx tsc --noEmit && npm run lint && npm run test && npm run build` | Hosted sandbox, live Resend, live Gemini, and Google/GitHub OAuth tracked honestly per env |
