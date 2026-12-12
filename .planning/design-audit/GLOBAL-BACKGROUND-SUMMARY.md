# CAPABL Global Ambient Background — Summary

**Date:** 2026-12-07  
**Asset:** `public/images/capabl-ambient-bg.jpg` (`1024x577`, optimized to `93 KB`)  
**Scope:** Global root layout + all public, auth, onboarding, and workspace routes (`14` routes).

---

## 1. Architecture & Implementation

1. **Global Asset (`public/images/capabl-ambient-bg.jpg`):**
   - Stored an optimized `93 KB` JPEG derived from the warm charcoal & top champagne-gold textured background reference (zero blue/cyan/neon hues).
2. **Global Non-Blocking Backdrop (`src/components/backgrounds/GlobalBackground.tsx`):**
   - Rendered once in `src/app/layout.tsx` (`<GlobalBackground />` + `<div className="relative z-10 min-h-screen">`).
   - Uses `fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#0B0B0B]` with `bg-cover bg-top bg-no-repeat` (avoiding iOS `background-attachment: fixed` jitter while keeping the top champagne illumination present across long scrollable pages) and a calibrated warm charcoal/champagne atmospheric gradient glaze (`rgba(198, 185, 159, 0.11)` fading to obsidian `#0B0B0B`).
3. **Conflicting Opaque Page Wrappers Removed (`bg-transparent`):**
   - Replaced full-screen `bg-[#0B0B0B]` wrappers with `bg-transparent` across `AppShell.tsx` (all 8 workspace routes), `LandingHero.tsx` (`/`), `ProjectOverviewPresentation.tsx` (`/about-project`), `AuthView.tsx` (`/auth`), `reset/page.tsx` (`/auth/reset`), `OnboardingWizard.tsx` (`/onboarding`), `PublicTwinProfileView.tsx` (`/twin/[handle]`), and `CapablLoadingScreen.tsx`.
   - Refined sticky chrome (`TopBar`, `Sidebar`, public headers/footers, and `AuthView` right showcase panel) with subtle translucency (`backdrop-blur-md` / `/65–/88`) while keeping `.capabl-surface-card` (`#171717`), dialogs, and Monaco Editor legible and opaque.
4. **Native Smooth Scrolling & Dot/Grid Pattern Removal:**
   - Preserved `scroll-behavior: smooth; scroll-padding-top: 5rem;` with `@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }` and zero JS scroll-hijacking.
   - Completely removed `<SubtleMeshBackground />` (SVG `<pattern>` dot & grid overlays) from all mounted routes (`LandingHero`, `ProjectOverviewPresentation`, `AuthView`, `reset/page`, `OnboardingWizard`, `PublicTwinProfileView`), leaving only the clean leather-textured charcoal & top champagne ambient background (`GlobalBackground` + smooth `AmbientGradientBackground`) with zero regularly spaced dot/grid artifacts across all routes.
