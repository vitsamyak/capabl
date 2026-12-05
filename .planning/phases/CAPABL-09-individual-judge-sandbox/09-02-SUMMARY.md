# Phase 9 Wave 02 Summary — Cookie-Bound Auth, Empty Onboarding & Reset-to-Zero (`SANDBOX-AUTH-01`, `SANDBOX-FLOW-01`, `SANDBOX-UX-01`)

**Status:** Complete & Verified  
**Date:** 2026-12-05

## Implemented Changes

- **Cookie-Bound Auth.js Provisioning & Session Activity (`src/app/api/auth/judge-demo/route.ts`, `src/lib/auth.ts`):**
  - `POST /api/auth/judge-demo` enforces Origin/CSRF, IP rate limiting, and `JUDGE_DEMO_ENABLED === "true"`, then restores or provisions a dedicated server-side workspace via `capabl_judge_ws` (`HttpOnly`, `SameSite=Lax`, `Secure` in production, `Max-Age=14d`).
  - Mints a 30s single-use proof bound to `(tokenId, userId)` consumed atomically by Auth.js `Credentials({ id: "judge-demo" })` and routes new/incomplete workspaces to `/onboarding` or completed workspaces to `/dashboard`.
  - Refreshes `demoLastActiveAt` cleanly on active JWT checks without affecting normal user sessions.
- **Reset-to-Zero & Start-From-Zero Onboarding (`src/app/api/demo/reset/route.ts`, `src/app/api/onboarding/route.ts`, `src/app/api/settings/route.ts`):**
  - `POST /api/demo/reset` executes advisory-locked `resetJudgeWorkspace(user.id)` returning `redirectTo: "/onboarding"`.
  - Enables personal/sample profile entry, education, skill selection starting from empty `[]`, resume uploads, project/certificate management, and Twin synthesis inside the judge's isolated workspace while blocking password, 2FA, public-handle, real OAuth linking, and admin operations.
- **Persistent Private Sandbox UX (`src/components/layout/DemoModeBanner.tsx`, `src/components/layout/AppShell.tsx`, `src/app/(onboarding)/onboarding/page.tsx`, `src/components/onboarding/OnboardingWizard.tsx`, `src/components/auth/AuthView.tsx`, `src/components/settings/SettingsView.tsx`):**
  - Added `"JUDGE DEMO MODE"` — *"Your private demo workspace. Your progress is isolated from other judges."* across both onboarding and workspace layouts.
  - Added confirmation dialog (*"Reset your demo workspace?"* -> `Cancel` / `"Reset Everything"`) clearing progress and returning to `/onboarding`.

## Verification

- `npx tsc --noEmit` — passed (`0` errors).
- `npm run lint` — passed (`0` errors).
- `npm run build` — passed cleanly (`42/42` routes).
