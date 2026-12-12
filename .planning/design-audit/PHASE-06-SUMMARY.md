# CAPABL Visual Redesign — Phase 6 Summary

**Phase:** 6 — Global Typography, Text Animation & Smooth Scrolling Transformation  
**Direction:** Editorial Intelligence & Precision Developer Craft  
**Status:** Codebase, Typography System, ReactBits Motion, Tests & Production Build Verified (`Gravitas PARTIAL` — manual Chrome visual inspection pending because headless browser runtime is absent on host)  
**Date:** 2026-12-07

---

## 1. Typography System Architecture

1. **Google Font Stack (`src/app/layout.tsx`):**
   - `Manrope` (`--font-manrope`, weights `500, 600, 700, 800`) — display headings, navigation rails, tabs, and action controls.
   - `Newsreader` (`--font-newsreader`, weights `400, 500, 600`, styles `normal` & `italic`, variable `opsz`) — selective editorial serif emphasis (`EditorialText` / `.font-editorial`). Replaced condensed `Instrument_Serif` after browser review (`PHASE-06-TYPOGRAPHY-FIX-PLAN.md`) showed unnaturally tall/narrow proportions even in upright Regular; `Newsreader` provides balanced glyph proportions, natural ascenders/descenders, `font-weight: 500`, `font-optical-sizing: auto`, and `font-synthesis: none` at native `1em` scale alongside `Manrope`.
   - `Inter` (`--font-inter`, weights `400, 500, 600, 700`) — prose descriptions, form labels, and general UI copy.
   - `JetBrains Mono` (`--font-jetbrains-mono`, weights `400, 500, 600`) — technical badges, code outputs, timestamps, and `tabular-nums` data readouts.
   - Verified compiled `next/font` variable classes attached to `<html>` in `.next/server/app/index.html`.
2. **Fluid Scale & Utilities (`src/app/globals.css`, `src/lib/design/tokens.ts`):**
   - Added 14 responsive fluid custom properties (`--type-display-xl` through `--type-button`) inside `@layer components` in `globals.css` (`--type-display-xl: clamp(2.5rem, 4.6vw, 4.125rem)`, calibrated open tracking `-0.015em`..`0em` and breathable `1.14`–`1.66` line heights) so Tailwind `@layer utilities` compose cleanly.
   - Exposed corresponding utility classes (`.font-editorial`, `.type-display-xl`, `.type-display-lg`, `.type-h1`..`.type-h5`, `.type-body-lg`, `.type-body`, `.type-body-sm`, `.type-label`, `.type-caption`, `.type-tech`, `.type-button`) plus `CAPABL_TYPE_SCALE` & `CAPABL_TYPOGRAPHY`.
3. **Reusable Primitives (`src/components/ui/Typography.tsx`, `SectionHeading.tsx`, `button.tsx`, `Card.tsx`, `Dialog.tsx`, `EmptyState.tsx`):**
   - Exported `DisplayHeading` (preserving `DisplayTitle`), `PageHeading` (preserving `PageTitle`), `SectionTitle` (`level` 2/3/4), `EditorialText`, `BodyText` (`large` / `prose` / `ui` / `sm`), `Eyebrow` (preserving `EyebrowLabel`), `TechnicalText` (preserving `CodeText`), and `MetricValue`.
   - Upgraded `SectionHeading.tsx` with `animateTitle?: boolean` using `BlurText`.

---

## 2. ReactBits Text Motion & Scroll Architecture

- Installed official `@react-bits` TypeScript+CSS components (`FoldText`, `TextType`, `ScrollReveal`, `ScrollFloat`) alongside existing `BlurText`.
- Created unified GSAP registration and pathname refresh helper (`src/lib/motion/gsap.ts`), integrated `refreshScrollTriggers()` into `MotionProvider.tsx` alongside `<MotionConfig reducedMotion="user">`.
- Hardened all 5 components (`BlurText.tsx`, `FoldText.tsx`, `TextType.tsx`, `ScrollReveal.tsx`, `ScrollFloat.tsx` + `.css`) for:
  - Hardened all 5 components (`BlurText.tsx`, `FoldText.tsx`, `TextType.tsx`, `ScrollReveal.tsx`, and `ScrollFloat.tsx` + CSS files) with explicit `ScrollTrigger` runtime imports, `ensureGsapScrollTrigger()` inside layout effects, semantic `as` tags, zero-specificity `:where(...)` CSS defaults, reduced-motion fallbacks, and `stretch = 1` on `ScrollFloat` to avoid temporary `scaleY`/`scaleX` distortion during scroll.
- Standardized global scrolling exclusively on native CSS smooth scrolling (`html { scroll-behavior: smooth; scroll-padding-top: 5rem; }` + `scroll-behavior: auto` under `prefers-reduced-motion: reduce`), avoiding scroll-hijacking scripts that interfere with Monaco Editor, dialogs, or nested tables.

---

## 3. All 14 Routes Updated

- **Public (`5`):** `/` (`LandingHero`), `/about-project` (`ProjectOverviewPresentation`), `/auth` (`AuthView`), `/auth/reset` (`reset/page.tsx`), `/twin/[handle]` (`PublicTwinProfileView`).
- **Onboarding (`1`):** `/onboarding` (`OnboardingWizard` Steps `1–8`).
- **Main Workspace (`4`):** `/dashboard` (`DashboardOverview`), `/twin` (`DigitalTwinProfileView`), `/analytics` (`CareerAnalyticsView`), `/roadmap` (`CareerRoadmapView`).
- **Practice & AI Suites (`4`):** `/arena` (`CodingArenaDiscovery`, `CodingArenaWorkspace` headings only — Monaco editor left untouched, `arena/page.tsx`), `/assessments` (`AssessmentsHub`), `/interview` (`InterviewWorkspace`), `/settings` (`SettingsView`).
- **Shared Layout Chrome:** `Sidebar.tsx`, `TopBar.tsx`, `button.tsx`, `Card.tsx`, `Dialog.tsx`, `EmptyState.tsx`.

---

## 4. Verification Evidence

- **`npx prisma validate`:** Exit 0 (`schema.prisma` valid).
- **`npx tsc --noEmit`:** Exit 0 (0 TypeScript errors).
- **`npm run lint`:** Exit 0 (0 errors; 1 pre-existing `<img>` warning in `src/components/LogoLoop.tsx`).
- **`npm run test`:** Exit 0 — **48 / 48 test files passed (226 / 226 tests passed)**, including new `tests/phase6-typography-motion.test.ts`.
- **`npm run build`:** Exit 0 — Next.js 16.5.0 Turbopack built **56 / 56 routes** cleanly.
- **Live HTTP SSR Verification (`RATE_LIMIT_BACKEND=postgres next start`):**
  - Unauthenticated: `/`, `/about-project`, `/auth`, `/auth/reset` -> `200`; protected routes (`/dashboard`, `/twin`, `/analytics`, `/roadmap`, `/arena`, `/assessments`, `/interview`, `/settings`, `/onboarding`) -> `307`.
  - Authenticated via Judge Demo session: `/onboarding`, `/dashboard`, `/twin`, `/analytics`, `/roadmap`, `/arena`, `/assessments`, `/interview`, `/settings` -> all `200 OK` with zero application/SSR errors; HTML contains `font-editorial` and hero heading.
- **Visual/Manual Gap:** Playwright/headless Chrome screenshot capture is unavailable in this host environment; visual inspection aid written to artifact `capabl-phase6-preview.html` alongside live running route walkthrough recommendation.
