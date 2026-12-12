# CAPABL Design System Specification

**Brand:** CAPABL
**Tagline:** Turn Potential Into Proof.
**Design Direction (Updated 2026-12-07 — Phase 1 Foundation):** **Editorial Intelligence & Precision Developer Craft**
**Structural & Audit Sources:** Google Stitch 10-page architecture (`design.zip`), Phase 0 Design Audit (`.planning/design-audit/*`).

> **Phase 1 Update Note (2026-12-07):** Refined the Luxury Editorial Enterprise palette with centralized semantic tokens (`src/lib/design/tokens.ts`), lifted muted text contrast from `#707070` (`3.40–3.97:1`) to WCAG 2.1 AA compliant `#8E8C86` (`5.01–5.85:1`), introduced layered charcoal depth + subtle radial champagne materiality (`.capabl-surface-*` + `@react-bits/SpotlightCard`), standardized Lucide (`strokeWidth=1.6`) + Simple Icons (`BrandIcons.tsx`), and mounted global `<MotionConfig reducedMotion="user">`.

---

## 1. Global Color System

| Role | CSS Token / TS Key | Hex / Value | WCAG Contrast vs `#171717` | Usage |
|---|---|---|---|---|
| **Canvas** | `--color-canvas` / `canvas` | `#0B0B0B` | — | Root app & marketing canvas |
| **Navigation Rail** | `--color-sidebar` / `sidebar` | `#111111` | — | Persistent sidebar & header rails |
| **Primary Surface** | `--card` / `surface` | `#171717` | — | Cards, KPI bento tiles, modals |
| **Elevated Surface** | `--color-surface-secondary` / `surfaceElevated` | `#1D1D1D` | — | Inputs, nested tiles, tooltips, active wells |
| **Interactive Surface** | `--color-surface-interactive` / `surfaceInteractive` | `#222222` | — | Hover states on secondary controls |
| **Subtle Border** | `--color-border-subtle` / `borderSubtle` | `#292929` | — | Hairline structural borders |
| **Strong Border** | `--color-border-strong` / `borderStrong` | `#383838` | — | Hover borders & elevated dialog outlines |
| **Primary Ink** | `--color-text-primary` / `textPrimary` | `#F5F3EE` | `16.17:1` (AAA) | Warm ivory headlines, active labels, KPIs |
| **Secondary Ink** | `--color-text-secondary` / `textSecondary` | `#999999` | `6.29:1` (AA) | Descriptions, table headers, inactive nav |
| **Muted Ink (WCAG AA)** | `--color-text-muted` / `textMuted` | `#8E8C86` | `5.33:1` (AA) | Captions, kickers, timestamps, placeholders |
| **Primary Accent** | `--color-champagne` / `champagne` | `#C6B99F` | `9.26:1` (AAA) | Primary CTAs, active rail, focus rings, key metrics |
| **Champagne Hover** | `--color-champagne-hover` / `champagneHover` | `#D5C9B2` | `10.85:1` (AAA) | Hover state on primary buttons |
| **Success** | `--color-success` / `success` | `#91A58C` | `6.80:1` (AA) | Verified evidence, passing suites |
| **Warning** | `--color-warning` / `warning` | `#C6A56B` | `7.68:1` (AA) | Caution states, weak-topic badges |
| **Danger** | `--color-danger` / `danger` | `#C77D75` | `5.65:1` (AA) | Destructive actions, failing checks |

**Color Discipline:** Zero saturated neon accents, zero heavy colored box-shadows, zero multi-hue dashboard gradients.

---

## 2. Typography Architecture (`src/components/ui/Typography.tsx`)

- **Display (`Manrope`, weights `500–800`):** Hero headlines (`DisplayTitle`), unified workspace page titles (`PageTitle`: `28px`, `-0.025em`), section titles (`SectionTitle`: `18px–20px`, `-0.015em`), and `MetricValue` (`tabular-nums`).
- **UI & Prose (`Inter`, weights `400–700`):** `BodyText` (`prose` `15px/1.67` for long statements, `ui` `14px/1.5`, `sm` `13px/1.45`) and `EyebrowLabel` (`11px` floor, `0.08em`, uppercase).
- **Technical & Code (`JetBrains Mono`, weights `400–600`):** `CodeText` (`12.5px` inline chips, `13px` preformatted blocks, `tabular-nums`).

---

## 3. UI Primitives, Backgrounds, Motion & Icons

- **UI Primitives (`src/components/ui/`):** `Card` (`default`, `elevated`, `featured`, `subtle`), `InteractiveCard` (ReactBits `SpotlightCard` tuned to `#C6B99F`), `Button` (`default`, `secondary`, `outline`, `champagne-outline`, `ghost`, `destructive`, `link`), `Badge` (`neutral`, `champagne`, `verified`, `warning`, `danger`, `code`), `SectionHeading`, `EmptyState`, `LoadingState` (`Skeleton`, `SkeletonCard`, `InlineLoading`, `CapablLoadingScreen`), accessible `@base-ui/react` `Dialog` and `Tooltip`, `ProgressBar`.
- **Background System (`src/components/backgrounds/`):** Server-safe `AmbientGradientBackground`, `SubtleMeshBackground` (`dots` / `grid`), and `SectionTransition` (`hairline` / `champagne` / `band`).
- **Motion System (`src/lib/motion/`, `MotionProvider`):** Global `<MotionConfig reducedMotion="user">` in root layout, `@media (prefers-reduced-motion: reduce)` in `globals.css`, standardized `[0.22, 1, 0.36, 1]` editorial easing, spring indicator configs, and reusable variants.
- **Brand & Iconography (`src/components/brand/`, `src/components/ui/Icon.tsx`):** Custom geometric `CapablLogo` (`primary`, `icon`, `monochrome`, `favicon`, `compact`), uniform `Lucide` `strokeWidth={1.6}` via `AppIcon`, and official `simple-icons` vector paths in `BrandIcon` (`github`, `google`, `typescript`, `python`, `go`, `postgresql`, `prisma`, `docker`, `nextjs`, `react`, `gemini`, `codeforces`).

---

## 4. Phase 2 Implemented Public Surfaces (Completed 2026-12-07)

1. **Landing Page (`/`):** 9 cinematic sections (`Hero`, `The Problem We're Solving`, `Introducing CAPABL` + `LogoLoop`, `How CAPABL Works`, `Professional Digital Twin`, `AI-Powered Intelligence`, `Workplace Skill Verification`, `Personalized Coding Arena`, `Career Intelligence & Roadmap`, `Final CTA`) with `<BlurText>`, `<ShinyText>`, `<InteractiveCard>`, and an interactive 3-tab Digital Twin hero preview.
2. **Project Overview (`/about-project`):** Sticky 2-column judge storytelling (`Before CAPABL vs Unified Digital Twin`), interactive 10-module showcase, `LogoLoop` verified stack strip, tablet-safe `xl` navigation header, honest active vs undeployed production infrastructure split, and direct links to all 6 workspace routes.
3. **Authentication (`/auth`, `/auth/reset`):** Split layout featuring official Google & GitHub `BrandIcon` marks, `layoutId` animated tab switcher, Judge Demo access card, animated `AnimatePresence` feedback states, and TOTP 2FA support.
4. **Onboarding (`/onboarding`):** Sticky setup bar, `layoutId` active step indicator across Steps `1–8`, `AnimatePresence` step transitions, drag-aware PDF/DOCX dropzone, and official GitHub `BrandIcon` integration.
5. **Public Digital Twin (`/twin/[handle]`):** `PublicTwinProfileView` featuring animated `CountUp` overall & readiness metrics, `layoutId` domain filter pills, evidence provenance badges, official `BrandIcon` repository cards, and explicit privacy/non-accreditation boundaries.

---

## 5. Phase 3 Core Intelligence Dashboards & Data Visualization System (Completed 2026-12-07)

- **Unified Chart Primitives (`src/components/charts/ChartPrimitives.tsx`):** Shared `CAPABL_CHART_THEME`, `ChartTooltip`, `ChartFrame` (hydration skeleton + honest empty states), `ReadinessRing` (`motion.circle` + graduated dial ticks), `SkillRadarChart` (`Radar` / `Growth Trend` `layoutId` switcher), `SkillGrowthChart`, `GrowthAreaChart`, `BenchmarkComparisonChart`, `DifficultyDonutChart`, `TopicPerformanceBars`, `DsaWeeklyCadenceChart`, `VerificationSplitBar`, and `EvidenceSourceBreakdown`.
- **Navigation Shell (`Sidebar.tsx`, `TopBar.tsx`):** Animated `layoutId="sidebar-active-pill"` route indicator, WCAG AA `#8E8C86` muted labels, and `AnimatePresence` / `Escape` dismissal for search and notifications popovers.
- **Redesigned Workspace Surfaces:** `/dashboard` (`DashboardOverview`), `/twin` (`DigitalTwinProfileView`), `/analytics` (`CareerAnalyticsView` with live Coding Arena & DSA telemetry), `/roadmap` (`CareerRoadmapView` migrated to `motion/react`), and `/arena` discovery summary strip (`CodingArenaDiscovery`).

---

## 6. Phase 4 Interactive Practice & AI Suites (Completed 2026-12-07)

- **Shared Interaction Components (`src/components/ui/WorkspaceInteractions.tsx`):** `ConfirmActionDialog` (wrapping `@base-ui/react` `Dialog`), honest `AiStatusBadge`, and `WorkspacePanelHeader`.
- **Coding Arena IDE (`CodingArenaWorkspace.tsx`):** Persistent Editor Settings popover (`fontSize`, `tabSize`, `wordWrap`, `showMinimap`), Keyboard Shortcuts popover + hotkeys (`Cmd/Ctrl + Enter`, `Cmd/Ctrl + Shift + Enter`, `Cmd/Ctrl + .`), mobile/tablet 3-pane switcher (`Problem` | `Editor` | `Test Output`), Reset code confirmation + `beforeunload` draft protection, and real `durationMs` readout while preserving self-hosted Monaco `/monaco/vs`, resizable desktop splits, Focus Mode, and sandbox/hidden-test isolation.
- **Skill Assessments (`AssessmentsHub.tsx`):** `InteractiveCard` KPI strip, `layoutId` filters, `3/3` scenario readiness tracker, Pre-Submit Review confirmation dialog, `ReadinessRing` + criteria progress bars + Strengths/Improvements scorecard, and expandable Past Submissions.
- **AI Interview Practice (`InterviewWorkspace.tsx`):** Calibrated setup controls, stepped `1..5` turn indicator, `Ctrl/⌘ + Enter` composer + Web Speech capture/equalizer, early-finish confirmation dialog, and 5-axis rubric scorecard.
- **Settings (`SettingsView.tsx`):** Organized `layoutId` sections (`Profile & Security`, `Connected Accounts`, `Privacy & Workspace`), dirty-state Profile `Cancel`/`Save`, TOTP 2FA QR/backup codes, official `BrandIcon` GitHub OAuth + confirmation disconnect, Resume uploader, Analytics export link, and Judge Demo Reset dialog.

---

## 7. Phase 5 Visual, Accessibility & Security Sign-Off (Completed 2026-12-07)

- **100% WCAG 2.2 AA Contrast Compliance (`#8E8C86`):** Zero remaining `#707070` low-contrast literals across `src/` (`tests/phase5-end-to-end-audit.test.ts` enforced).
- **Keyboard & Screen Reader Navigation:** Added Skip-to-main-content anchor (`#main-content`) in `AppShell.tsx`, global `#c6b99f` `:focus-visible` indicator in `globals.css`, and fallback code editor focus ring in `CodingArenaWorkspace.tsx`.
- **Verified Security & Bundle Footprint:** Verified HTTP `DENY`/`nosniff`/`CSP-Report-Only`/`Permissions-Policy` headers, `307`/`401` auth guards, `2.5 MB` built `.next/static/chunks`, and `47/47` passing Vitest suites (`220/220` tests).

---

## 8. Phase 6 Global Typography, Text Animation & Smooth Scrolling (Completed 2026-12-07)

- **Verified Typography, Density, Global Ambient Texture & Two-State Floating Public Header:** Upgraded to `Newsreader` editorial serif + `Manrope` + `Inter` + `JetBrains Mono` fluid scale, added `CAPABL_SPACING` (`8px–32px`), added `items-start` across uneven multi-column grids, shrank `ChartFrame` empty wells (`min-h-[124px]`), enabled dynamic topic bar sizing in `TopicPerformanceBars` (`WHITESPACE-SUMMARY.md`), mounted a single `fixed inset-0 z-0 pointer-events-none` `<GlobalBackground />` (`public/images/capabl-ambient-bg.jpg`, `93 KB`) in `RootLayout` with `bg-transparent` route shells and removed `<SubtleMeshBackground />` SVG dot/grid patterns from all routes (`GLOBAL-BACKGROUND-SUMMARY.md`), and unified public navigation into a two-state scroll-aware `<PublicHeader />` (`.capabl-public-header` in `globals.css`, `GLOBAL-HEADER-SUMMARY.md`) across `/`, `/about-project`, and `/twin/[handle]` — transparent at `scrollY <= 40` and transitioning via pure CSS over `450ms cubic-bezier(0.22, 1, 0.36, 1)` to soft charcoal glass (`rgba(17, 17, 17, 0.55)` + `blur(10px)` + `rgba(198, 185, 159, 0.10)` hairline border) with `40px`/`24px` scroll hysteresis, seamless hero `-mt-16 pt-16` bleed, and `scroll-mt-20` anchor offsets.
- **Coordinated ReactBits Text Motion:** Hardened `BlurText` (`motion/react`), `FoldText`, `TextType`, `ScrollReveal`, and `ScrollFloat` (GSAP + ScrollTrigger via `src/lib/motion/gsap.ts`) with zero-specificity `:where(...)` CSS resets, `.sr-only` accessibility wrappers, semantic `as` props, and strict `prefers-reduced-motion` fallbacks across all 14 routes while leaving Monaco Editor un-animated.
- **Native Smooth Scrolling:** `html { scroll-behavior: smooth; scroll-padding-top: 5rem; }` paired with `prefers-reduced-motion: reduce { scroll-behavior: auto; }`.
