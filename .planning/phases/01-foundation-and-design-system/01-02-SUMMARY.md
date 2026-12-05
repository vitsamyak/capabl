---
phase: 01-foundation-and-design-system
plan: 02
subsystem: auth-and-ui
tags: [landing, auth, next-auth, settings, middleware, vitest]
requires:
  - phase: 01-01
    provides: Next.js foundation, Capabl tokens, Prisma schema, AppShell
provides:
  - Capabl Landing Page (/) with BlurText hero, workflow, capabilities bento, and verified preview
  - Auth.js v5 Credentials + Google OAuth + registration API (/api/auth/register) + /auth split UI
  - Protected workspace middleware redirecting unauthenticated requests to /auth
  - Settings page (/settings) and GET/PATCH /api/settings persistence
affects: [phase-02, phase-03]
tech-stack:
  added: [next-auth@beta, "@auth/prisma-adapter", bcryptjs, vitest]
  patterns: [JWT Auth.js session with PrismaAdapter, Edge JWT middleware, Zod request validation]
key-files:
  created:
    - src/lib/validation.ts
    - src/lib/auth.ts
    - src/middleware.ts
    - src/components/marketing/LandingHero.tsx
    - src/app/(marketing)/page.tsx
    - src/app/(auth)/auth/page.tsx
    - src/app/(workspace)/layout.tsx
    - src/app/(workspace)/dashboard/page.tsx
    - src/app/(workspace)/settings/page.tsx
    - src/components/settings/SettingsView.tsx
    - src/app/api/auth/[...nextauth]/route.ts
    - src/app/api/auth/register/route.ts
    - src/app/api/settings/route.ts
    - tests/auth.test.ts
    - tests/settings.test.ts
  modified: [next.config.ts]
key-decisions:
  - "Removed experimental cacheComponents/partialPrefetching from next.config.ts so dynamic authenticated workspace routes build cleanly"
  - "Used getToken in src/middleware.ts to keep Edge middleware free of PrismaClient imports; /twin/[handle] remains public while /twin requires auth"
requirements-completed: [FND-03, AUTH-01, AUTH-02, AUTH-03]
duration: 8min
completed: 2026-12-05
status: complete
---

# Phase 1 Plan 02: Landing Page, Authentication & Settings Summary

**Implemented Capabl's Landing Page (`/`), Auth.js Credentials + Google OAuth flow (`/auth`), route protection middleware, and persisted `/settings` workspace.**

## Accomplishments
- Built `LandingHero.tsx` and `src/app/(marketing)/page.tsx` matching the Google Stitch layout with `@react-bits` `BlurText`, **CAPABL** (*Turn Potential Into Proof.*) branding, and explicit non-accreditation notice.
- Implemented `src/lib/auth.ts`, `POST /api/auth/register` (creating `User` + initial `DigitalTwin` atomically with `bcryptjs`), `src/middleware.ts`, and split-screen `src/app/(auth)/auth/page.tsx`.
- Built `src/app/(workspace)/layout.tsx`, `src/components/settings/SettingsView.tsx`, `src/app/(workspace)/settings/page.tsx`, `GET/PATCH /api/settings`, and a Phase 1 `/dashboard` landing bridge.
- Refined the entire visual system to **Luxury Editorial Meets Professional Enterprise SaaS** (`#0B0B0B`/`#111111`/`#171717`/`#1D1D1D`, `#292929` borders, `#F5F3EE`/`#999999`/`#707070` text, `#C6B99F` champagne accent, `#91A58C`/`#C6A56B`/`#C77D75` semantics, centralized `Button` & `ProgressBar`, subtle `motion/react` transitions, and zero neon/blue glows).
- Added Vitest coverage (`tests/auth.test.ts`, `tests/settings.test.ts`) and verified live `next start` HTTP responses.

## Verification
- `npx tsc --noEmit` — exited 0
- `npm run lint` — exited 0
- `npm run test` — 2 test files, 8/8 tests passed
- `npm run build` — exited 0 (`next build` succeeded; note Next.js 16 advisory to migrate `middleware.ts` to `proxy.ts` in a future refactor)
- Live HTTP smoke check (`next start -p 3010`): `GET /` (`200`), `GET /auth` (`200`), `GET /settings` (`307 -> /auth?callbackUrl=%2Fsettings`), `GET /api/settings` (`401`)
- **Human Gate Approved (2026-12-05):** User visually verified and approved `/`, `/auth`, and `/settings` under the Luxury Editorial Enterprise design system.
