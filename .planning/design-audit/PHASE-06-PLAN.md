# CAPABL – Phase 6 Implementation Plan: Global Typography, Text Animation & Smooth Scrolling

**Identity:** Editorial Intelligence & Precision Developer Craft  
**Date:** 2026-12-07  
**Status:** Executing (Gravitas contract: `.gravitas/sessions/redesign-phase-06/contract.json`)

---

## 1. Typography System Architecture

### Font Pairings (`src/app/layout.tsx` + `src/app/globals.css`)
- **Display & Navigation/Controls:** `Manrope` (`--font-manrope`, weights `500, 600, 700, 800`)
- **Editorial Serif Accent:** `Instrument Serif` (`--font-instrument-serif`, weight `400`, styles `["normal", "italic"]`)
  - **Discipline:** Used selectively for highlighted key words, italic editorial phrases, storytelling callouts, and hero accents. Never applied across full paragraphs, form inputs, tables, or analytics/IDE controls.
- **Body & UI Prose:** `Inter` (`--font-inter`, weights `400, 500, 600, 700`)
- **Technical / Metrics / Monospace:** `JetBrains Mono` (`--font-jetbrains-mono`, weights `400, 500, 600`) with `tabular-nums`

### Fluid Responsive Type Scale (`clamp()` CSS vars + `@theme inline` + utilities)
| Token | Fluid Scale (`clamp`) | Line Height | Tracking | Font Role |
|---|---|---|---|---|
| `--type-display-xl` | `clamp(2.5rem, 4.8vw, 4.25rem)` | `1.04` | `-0.032em` | `Manrope` (`700`) |
| `--type-display-lg` | `clamp(2rem, 3.6vw, 3.25rem)` | `1.08` | `-0.028em` | `Manrope` (`700`) |
| `--type-h1` | `clamp(1.625rem, 2.3vw, 2.25rem)` | `1.16` | `-0.025em` | `Manrope` (`600`) |
| `--type-h2` | `clamp(1.3125rem, 1.8vw, 1.75rem)` | `1.22` | `-0.02em` | `Manrope` (`600`) |
| `--type-h3` | `clamp(1.0625rem, 1.25vw, 1.25rem)` | `1.32` | `-0.015em` | `Manrope` (`600`) |
| `--type-h4` | `clamp(0.9375rem, 1.05vw, 1.0625rem)` | `1.38` | `-0.01em` | `Manrope` (`600`) |
| `--type-h5` | `0.875rem` | `1.4` | `-0.005em` | `Manrope` (`600`) |
| `--type-body-lg` | `clamp(1rem, 1.1vw, 1.125rem)` | `1.65` | `0` | `Inter` (`400`) |
| `--type-body` | `0.9375rem` | `1.62` | `0` | `Inter` (`400`) |
| `--type-body-sm` | `0.8125rem` | `1.5` | `0` | `Inter` (`400`) |
| `--type-label` | `0.75rem` | `1.35` | `0.06em` | `Manrope` (`600`) |
| `--type-caption` | `0.6875rem` | `1.4` | `0.07em` | `JetBrains Mono` / `Inter` |
| `--type-tech` | `0.78125rem` | `1.5` | `0.01em` | `JetBrains Mono` (`400–500`) |
| `--type-button` | `0.875rem` | `1.2` | `-0.005em` | `Manrope` (`600`) |

### Reusable Primitives (`src/components/ui/Typography.tsx` & `SectionHeading.tsx`)
Preserve all existing exports (`DisplayTitle`, `PageTitle`, `SectionTitle`, `BodyText`, `EyebrowLabel`, `MetricValue`, `CodeText`) while exposing and documenting:
- `DisplayHeading` (alias of `DisplayTitle` with optional `size="xl" | "lg"` & `editorial` accent word support)
- `PageHeading` (alias of `PageTitle`, unified fluid `--type-h1`)
- `SectionHeading` (`src/components/ui/SectionHeading.tsx`: supports optional `animateTitle?: boolean` via `<BlurText>` and `editorialPhrase` accent)
- `EditorialText` (`font-editorial` `Instrument Serif` italic/regular inline accent with champagne/ivory tones)
- `BodyText` (`large` / `prose` / `ui` / `sm`)
- `Eyebrow` / `EyebrowLabel` (`champagne` / `muted`)
- `TechnicalText` (`CodeText` alias + `tabular-nums`, inline pill or label variant)

---

## 2. ReactBits Text Animation & Unified Motion Coordination

| Component | File | Engine | Usage Scope | Accessibility & Reduced Motion |
|---|---|---|---|---|
| `BlurText` | `src/components/BlurText.tsx` | `motion/react` | Hero headlines, page/spotlight headings, auth left-panel headline | `<MotionConfig reducedMotion="user">`, `.sr-only` text, optional `as` tag (`h1`/`h2`/`p`/`div`) |
| `FoldText` | `src/components/FoldText.tsx` | GSAP + ScrollTrigger | Selective high-impact marketing & project presentation headlines | `fold-text-sr-only` text, `:where(...)` CSS reset, `prefers-reduced-motion` zero-tilt fallback |
| `TextType` | `src/components/TextType.tsx` | GSAP | Hero rotating value proposition strip only | `text-type__sr`, `min-h` layout reservation, static full first line under `prefers-reduced-motion` |
| `ScrollReveal` | `src/components/ScrollReveal.tsx` | GSAP + ScrollTrigger | Editorial prose statements, problem/solution explanations, Digital Twin summaries | Optional `as` prop (`h2`/`p`/`div`), `gsap.matchMedia()`, `:where(...)` base CSS |
| `ScrollFloat` | `src/components/ScrollFloat.tsx` | GSAP + ScrollTrigger | Cinematic marketing & judge overview section titles | Optional `as` prop (`h1`/`h2`/`div`), `gsap.matchMedia()`, `:where(...)` base CSS |

### Conflict Prevention & Clean Scrolling
- Centralized `src/lib/motion/gsap.ts` registers `ScrollTrigger` once safely on the client and provides a pathname-aware `useGsapScrollRefresh(key)` hook (and triggers clean `ScrollTrigger.refresh()` after Next.js route changes).
- Smooth Scrolling: **Native CSS smooth scrolling only** (`scroll-behavior: smooth; scroll-padding-top: 5rem;` on `html`, overridden to `scroll-behavior: auto` under `prefers-reduced-motion: reduce`). No JS scroll hijacking (Lenis not installed), ensuring Monaco Editor, internal scroll panels, dialogs, and anchor navigation remain rock-solid.
- Never apply text splitting/GSAP animations to Monaco Editor content, dynamic tables, numeric counters, or form controls.

---

## 3. Route-by-Route Transformation Inventory (All 14 Routes + Shared Chrome)

1. **Shared Chrome & UI (`Sidebar.tsx`, `TopBar.tsx`, `Button.tsx`, `Badge.tsx`, `Card.tsx`, `EmptyState.tsx`, `WorkspaceInteractions.tsx`):** Unified `Manrope` navigation/button weights, `TechnicalText` metadata/timestamps, fluid title hierarchy.
2. **Public Routes (`5`):**
   - `/` (`LandingHero.tsx`): `BlurText` hero headline + `Instrument Serif` `EditorialText` accent phrase, `TextType` rotating capability statements, selective `FoldText` & `ScrollFloat` major section titles, `ScrollReveal` section narrative leads.
   - `/about-project` (`ProjectOverviewPresentation.tsx`): `BlurText`/`ScrollFloat` section titles, selective `EditorialText` italic serif phrases, `ScrollReveal` judge narratives, unified header navigation font.
   - `/auth` & `/auth/reset` (`AuthView.tsx`, `reset/page.tsx`): Editorial `Instrument Serif` accent on split panel + `BlurText` left statement + crisp `Manrope`/`Inter` form controls.
   - `/twin/[handle]` (`PublicTwinProfileView.tsx`): Fluid `PageHeading` + selective `EditorialText` accent + `ScrollReveal` summary narrative + `TechnicalText` verification tags.
3. **Onboarding (`1`):** `/onboarding` (`OnboardingWizard.tsx`) — unified `PageHeading`/`SectionHeading`, `EditorialText` completion summary accent, crisp `Manrope` step pills & `TechnicalText` step telemetry.
4. **Main Workspace (`4`):** `/dashboard` (`DashboardOverview.tsx`), `/twin` (`DigitalTwinProfileView.tsx`), `/analytics` (`CareerAnalyticsView.tsx`), `/roadmap` (`CareerRoadmapView.tsx`) — adopt unified fluid `PageHeading`/`SectionHeading` (optional subtle `BlurText` page header / empty-state title), selective `EditorialText` tagline/insight highlights, crisp `MetricValue` + `TechnicalText`.
5. **Practice & AI Suites (`4`):** `/arena` (`CodingArenaDiscovery.tsx`, `CodingArenaWorkspace.tsx`, `arena/page.tsx`), `/assessments` (`AssessmentsHub.tsx`), `/interview` (`InterviewWorkspace.tsx`), `/settings` (`SettingsView.tsx`) — fluid page titles/panels, `Manrope` workspace tabs/actions, `TechnicalText` specs/timings, strictly keeping Monaco editor canvas un-animated.
