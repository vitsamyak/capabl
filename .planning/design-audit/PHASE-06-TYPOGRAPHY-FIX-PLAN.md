# Phase 6 Global Typography Root-Cause Audit & Proportion Fix

**Date:** 2026-12-07  
**Trigger:** Visual review of `"Digital Twin."` in Safari showing vertically elongated, horizontally compressed glyph geometry in both italic (`media_1796625519317_4b23a67e.png`) and upright (`media_1796625801235_c16b25ba.png`) states.

---

## 1. Exact Root Cause Analysis (Verified via Source & Font Metadata Inspection)

1. **Inherent Condensed Font Geometry (`Instrument_Serif`):**
   - Verified across `src/` that zero static CSS `transform: scaleY()`, `font-stretch`, `font-size-adjust`, or fixed clipping containers existed on `EditorialText`.
   - Inspecting `node_modules/next/dist/compiled/@next/font/dist/google/font-data.json` confirmed `Instrument Serif` is a fixed `weight: ["400"]` ultra-condensed display poster serif with no `wght` or `opsz` axes and narrow, vertically elongated glyph proportions. Compounded by `text-[1.06em]` inline scaling on `EditorialText` alongside wide geometric `Manrope`, `"Digital Twin."` appeared unnaturally tall and thin.
2. **Temporary GSAP `scaleY`/`scaleX` Motion Squeeze (`ScrollFloat.tsx`):**
   - `ScrollFloat` defaulted to `stretch = 2.3`, computing `scaleY: 2.3, scaleX: ~0.7` during scroll scrubbing (`gsap.timeline({ scrollTrigger })`). Defaulting `stretch = 1` removes mid-scroll glyph stretching across all `ScrollFloat` headings.
3. **Tailwind v4 Unlayered Cascade & Tight Spacing (`globals.css`, `tokens.ts`, `FoldText.css`):**
   - `.font-editorial` and `.type-*` utilities were moved inside `@layer components`, paired with `font-synthesis: none`, `font-optical-sizing: auto`, and calibrated letter-spacing/line-heights (`Display XL: -0.015em / 1.14`, `H1: -0.012em / 1.22`, `Metrics: -0.012em / 1.15`).

---

## 2. Serif Font Upgrade: `Newsreader`

Replaced `Instrument_Serif` with **`Newsreader`** (`weights: ["400", "500", "600"]`, `styles: ["normal", "italic"]`, `opsz: 6..72`, `font-optical-sizing: auto`):
- Balanced round glyph bowls (`D`, `g`, `a`, `o`, `T`, `w`, `n`), natural height-to-width ratio, crisp stem weight (`500` Medium default in `.font-editorial` / `EditorialText`), and native `1em` inline scale harmonized with `Manrope`.

---

## 3. Global Scope Audited & Updated

- Root & Tokens: `src/app/layout.tsx`, `src/app/globals.css`, `src/lib/design/tokens.ts`, `src/components/ui/Typography.tsx`
- Motion & Charts: `src/components/ScrollFloat.tsx`, `src/components/FoldText.css`, `src/components/charts/ReadinessRing.tsx`, `src/components/charts/SkillRadarChart.tsx`
- Shared UI: `button.tsx`, `Card.tsx`, `Dialog.tsx`, `EmptyState.tsx`, `SectionHeading.tsx`
- All 14 Routes: `/` (`LandingHero`), `/about-project` (`ProjectOverviewPresentation`), `/auth` (`AuthView`), `/auth/reset`, `/twin/[handle]` (`PublicTwinProfileView`), `/onboarding` (`OnboardingWizard`), `/dashboard` (`DashboardOverview`), `/twin` (`DigitalTwinProfileView`), `/analytics` (`CareerAnalyticsView`), `/roadmap` (`CareerRoadmapView`), `/arena` (`CodingArenaDiscovery`, `CodingArenaWorkspace`), `/assessments` (`AssessmentsHub`), `/interview` (`InterviewWorkspace`), `/settings` (`SettingsView`)
- Tests: `tests/phase6-typography-motion.test.ts`
