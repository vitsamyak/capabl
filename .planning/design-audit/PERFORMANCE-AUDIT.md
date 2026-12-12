# CAPABL Performance, Bundle & Accessibility Audit

**Phase:** 0 — Visual Redesign Audit & Planning
**Files Inspected:** [package.json](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/package.json), [globals.css](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/globals.css), [layout.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/layout.tsx), [CodingArenaWorkspace.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/arena/CodingArenaWorkspace.tsx), [OnboardingWizard.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/onboarding/OnboardingWizard.tsx), [SettingsView.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/settings/SettingsView.tsx), [SkillRadarChart.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/charts/SkillRadarChart.tsx), [AnalyticsCharts.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/charts/AnalyticsCharts.tsx).

---

## 1. Animation & Bundle Dependency Bloat

1. **Duplicate Animation Libraries in `package.json`:**
   - `framer-motion` (`^15.0.1`) is installed alongside `motion` (`^12.43.0`) with **zero imports** across `src/`. Removing it shrinks `node_modules` and prevents accidental dual-runtime bundling if any component imports `framer-motion`.
   - `gsap` (`^3.15.1`) + `ScrollTrigger` is pulled into the client bundle strictly because [CareerRoadmapView.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/roadmap/CareerRoadmapView.tsx#L238) imports [AnimatedContent.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/AnimatedContent.tsx). Replacing that single wrapper with `motion/react` eliminates the entire GSAP + ScrollTrigger client payload from `/roadmap` cleanly.
2. **Synchronous Recharts Imports:**
   - [SkillRadarChart.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/charts/SkillRadarChart.tsx), [SkillGrowthChart.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/charts/SkillGrowthChart.tsx), and [AnalyticsCharts.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/charts/AnalyticsCharts.tsx) import `recharts` statically (`useSyncExternalStore` renders a placeholder `div` until mount anyway). Wrapping chart components with `next/dynamic(..., { ssr: false })` + clean skeleton loaders keeps initial JS lighter while eliminating dead pre-hydration boxes.
3. **Coding Arena Monaco Protection (Preservation Priority):**
   - [CodingArenaWorkspace.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/arena/CodingArenaWorkspace.tsx#L75-L85) cleanly lazy-loads `@monaco-editor/react` only when the IDE mounts, includes local `public/monaco/vs` worker pathing + automatic fallback textarea, and disables CSS transitions during drag resize (`!draggingHandle`).
   - **Rule:** Redesigning `/arena` must NEVER add backdrop blur filters (`backdrop-blur-*`), WebGL canvases, mousemove spotlight listeners, or heavy React state updates on parent wrappers of `MonacoEditor` (mousemove re-renders would degrade typing smoothness and scroll FPS).

---

## 2. Monolithic Client Components & Re-Render Surface

Top oversized client components identified by line count:
- `CodingArenaWorkspace.tsx`: **`2,070` lines** — manages problem display, language state, Monaco instance, drag splitter, run/submit execution, AI code review, and submission history in a single state tree. Typing or panel resizing can trigger broad sibling re-renders unless sub-panes (`ProblemStatementPane`, `EditorPane`, `TestResultPane`) are separated and memoized.
- `OnboardingWizard.tsx`: **`1,930` lines** — all 8 steps + file dropzone + forms live inside one client component.
- `ProjectOverviewPresentation.tsx`: **`1,481` lines** — 13 static editorial sections marked `"use client"` strictly for a `mobileMenuOpen` toggle and `whileInView` divs, forcing full static marketing copy into the client JS bundle.
- `SettingsView.tsx`: **`1,420` lines** — all 4 tabs, 2FA modal, GitHub sync, and resume management live in one component.
- `InterviewWorkspace.tsx`: **`1,063` lines** & `CodingArenaDiscovery.tsx`: **`1,038` lines**.

**Recommendation:** During redesign phases, extract interactive leaf islands (header, modals, statement formatter, step sub-views) so marketing sections remain lightweight and editor typing triggers zero unrelated card re-renders.

---

## 3. Layout Shift (CLS) & Hydration Audit

1. **Chart Pre-Hydration Boxes:** Before `isClient` resolves `true`, `SkillRadarChart` renders `h-72`, `GrowthAreaChart` renders `h-64`, and `ReadinessRing` animates `CountUp`. Using fixed-height matching shimmer skeletons (`h-72`, `h-64`) prevents CLS while making loading intentional.
2. **`BlurText` on Server Render:** `BlurText` splits words into inline `motion.span` elements — verify `aria-label` on parent heading (`sr-only` or single semantic heading text) so screen readers don't announce split words individually!
3. **TopBar Search & Notification Popovers:** Absolute positioning (`top-11 z-40`) avoids vertical layout shift, though click-outside / `Escape` key dismissal is missing on `notificationsOpen`.

---

## 4. Accessibility & Reduced-Motion Audit

1. **Missing Global `prefers-reduced-motion` Support:**
   - Only `BlurText.tsx` (`<MotionConfig reducedMotion="user">`), `CountUp.tsx`, and `AnimatedContent.tsx` respect reduced motion.
   - The `11` components using `motion/react` directly (`LandingHero`, `ProjectOverviewPresentation`, `DashboardOverview`, `DigitalTwinProfileView`, `AssessmentsHub`, `InterviewWorkspace`, `CareerRoadmapView`, `CareerAnalyticsView`, `OnboardingWizard`, `IntegrationSyncBanner`, `JobStatusBanner`) ignore user `prefers-reduced-motion` preferences because `MotionConfig` is not mounted at app root.
   - [globals.css](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/globals.css#L99-L112) defines `.animate-fade-slide-up` without an `@media (prefers-reduced-motion: reduce)` override!
2. **Color Contrast (Detailed in `TYPOGRAPHY-AUDIT.md`):**
   - `--color-text-muted` (`#707070`) fails WCAG 2.1 AA (`3.40:1–3.97:1`) on all dark surfaces (`#0B0B0B`–`#1D1D1D`). Must be raised to `>= #8E8C86`.
3. **Keyboard Navigation & Modal Focus:**
   - Modals in [SettingsView.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/settings/SettingsView.tsx#L512) and [DemoModeBanner.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/layout/DemoModeBanner.tsx#L61) use plain `div role="dialog"` without focus trapping, `Escape` closing, or return-focus restoration (switching to `@base-ui/react` Dialog resolves this cleanly).
   - [TopBar.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/layout/TopBar.tsx#L141) notification popover lacks `Escape` close and `aria-controls`.
   - `CodingArenaWorkspace.tsx` drag splitters already implement full keyboard arrow stepping (`role="separator"`, `tabIndex={0}`, `aria-valuenow`, `onKeyDown`) — preserve this strength!
4. **Mobile Responsiveness (`390px` & `768px`):**
   - `LandingHero` header was recently fixed (`lg:flex` / `lg:hidden`), whereas [ProjectOverviewPresentation.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/marketing/ProjectOverviewPresentation.tsx#L508-L560) still shows desktop CTAs at `md:` while hiding `<nav>` until `xl:flex` (`1280px`), leaving `1024px–1279px` viewports with no section nav links visible in either top bar or drawer!
   - Wide HTML `<table>` blocks in `DashboardOverview`, `DigitalTwinProfileView`, and `AssessmentsHub` need card-stack mobile layouts or cleaner horizontal scroll containment with `GradualBlur`/scroll cue.
