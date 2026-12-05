# Phase 8 Wave 02 Summary — One-Click Judge Auth, Safety Locks & Demo UX (`DEMO-03`–`DEMO-06`)

**Status:** Complete & Verified  
**Date:** 2026-12-05

## Implemented Changes

- **Server-Only Auth.js Judge Demo Channel (`src/lib/demo/judge-auth.ts`, `src/lib/auth.ts`, `src/app/api/auth/judge-demo/route.ts`, `src/lib/security/rate-limit.ts`):**
  - Added `judgeDemo` and `demoReset` rate-limit policies.
  - Added `Credentials({ id: "judge-demo" })` backed by `authorizeJudgeDemoProof()` requiring `JUDGE_DEMO_ENABLED === "true"`, atomically consuming a single-use 30-second SHA-256 `VerificationToken`, and authenticating strictly `user.isDemo && user.role === "judge_demo"`.
  - Refused OAuth linking onto any `isDemo` user inside Auth.js `callbacks.signIn`, and propagated `session.user.isDemo` and `session.user.role` cleanly from PostgreSQL without altering non-demo user sessions.
- **Transactional Demo Reset & Data Safety Locks (`src/app/api/demo/reset/route.ts`, API routes):**
  - Implemented `POST /api/demo/reset` strictly for authenticated `isDemo` users using advisory-locked `resetJudgeDemoData`.
  - Blocked (`403 DEMO_ACCOUNT_RESTRICTED`) demo mutation of `integrations/github`, `settings` identity/security fields (`name`, `bio`, `publicHandle`, `isPublic`, passwords, `twoFactorEnabled`), `settings/2fa/*`, `onboarding` name, password reset links, and `DELETE /api/evidence` on `seededDemo: true` artifacts while preserving legitimate workflow exploration.
- **Luxury Editorial Demo UX (`src/components/auth/AuthView.tsx`, `src/app/(auth)/auth/page.tsx`, `src/components/layout/AppShell.tsx`, `src/components/settings/SettingsView.tsx`):**
  - Converted `/auth` to a dynamic Server Component gating `"Explore as Judge →"` + shared-workspace notice behind `isJudgeDemoEnabled()` with zero client credentials, accurate `Configuration` error handling, and 2FA challenge reset on email/password change.
  - Added persistent `"JUDGE DEMO MODE"` bar across workspace pages + Settings warning banner and explicit confirmation dialog prior to demo reset.

## Verification

- `npx tsc --noEmit` — passed (`0` errors).
- `npm run lint` — passed (`0` errors).
- `npm run build` — passed cleanly (`42/42` routes including `/api/auth/judge-demo`, `/api/demo/reset`, and dynamic `/auth`).
