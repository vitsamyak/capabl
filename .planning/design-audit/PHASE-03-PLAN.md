# CAPABL Complete Visual Redesign — Phase 3 Implementation Plan

**Phase:** Phase 3 — Core Intelligence Dashboards & Charts  
**Design System:** Editorial Intelligence & Precision Developer Craft (`DESIGN.md`, `DESIGN-TOKENS.md`, `src/lib/design/tokens.ts`, `src/lib/motion/*`)  
**Prerequisite State:** Phase 0 Audit, Phase 1 Design Foundation, and Phase 2 Public Experience completed and verified.

---

## 1. Existing Data Audit & Honesty Guarantees

Every Phase 3 chart and KPI renders exclusively from live server-computed snapshots — no sample numbers, fabricated trajectories, or fake trends are permitted.

| Route | Server Data Provider | Real Metrics Available | Honest Empty / Unavailable States |
|-------|----------------------|------------------------|-----------------------------------|
| `/dashboard` | `buildTwinDashboardData` (`src/lib/twin/engine.ts`) | `twin.overallScore`, `twin.readinessScore`, `twin.scoreBreakdown`, `counts`, `domains` (6 canonical areas), `skills` (`Verified` / `Inferred` / `Unverified`), `artifacts`, `growthSeries`, `recommendedActions`, `recentEvaluations`, `strengths`, `weaknesses` | `growthSeries = []` shows action-oriented `ChartEmptyState`; un-onboarded state (`skillsCount === 0`) prompts `/onboarding`; unverified vs tested gap clearly distinguished |
| `/twin` | `buildTwinDashboardData` (`src/lib/twin/engine.ts`) | Profile completeness & readiness rings, 6-domain Radar vs Benchmark, Skills + evidence artifact provenance links (`evidenceLinks`), artifact breakdown (`resume`, `github_repo`, `project`, `certificate`), verified vs pending status, `activityFeed` | Pending review (`verified: false`) explicitly marked; search/filter empty state renders reusable `<EmptyState>`; public profile toggle & link respect `user.isPublic` |
| `/analytics` | `buildCareerAnalytics` (`src/lib/analytics/engine.ts`) + `getUserDsaProgress` (`src/lib/dsa/progress.ts`) | `summary`, `weeklyGrowth` / `monthlyGrowth`, `assessmentModes` (`coding`, `workplace`, `interview`, `evidence` with `hasData`), `domainBenchmarks`, `skillCompetencies`, `coreStrengths`, `growthAreas`, `historicalLog`, `recommendations`, `methodologyNotes`, plus real DSA stats (`easySolved`/`mediumSolved`, `weeklyActivity`, `topicBreakdown`, `weakestTopics`, `strongestTopics`, `submissionSuccessRate`) | `hasData: false` shows `0` / no-runs badge cleanly; missing trajectory or DSA attempts display clear guidance to run Coding Arena problems; GitHub activity is never conflated with DSA proof |
| `/roadmap` | `getOrCreateCareerRoadmap` (`src/lib/roadmap/engine.ts`) | Target role & pace calibration, `readinessScore`, `skillGapAnalysis` (`All` / `Missing` / `Acquired`), milestone timeline (`completed` / `in_progress` / `upcoming`), persistent task checklists (`PATCH /api/roadmap/tasks`), curated resources | Confirmation guard when replacing plans with completed tasks preserved cleanly |
| `/arena` (Discovery strip only) | `CodingArenaDiscovery.tsx` (`initialStats`, `initialTopics`) | Problem solved donut / Easy & Medium coverage & streak telemetry card refined using Phase 3 chart primitives | Strictly no edits to `CodingArenaWorkspace.tsx` (Monaco IDE belongs to Phase 4) |

---

## 2. Shared Visualization Layer (`src/components/charts/`)

Create unified, reusable Recharts + SVG chart primitives so all analytical views share one luxury dark-editorial aesthetic:

1. **`src/components/charts/ChartPrimitives.tsx`**
   - `CAPABL_CHART_THEME`: Centralized Recharts styling constants (`grid: #262626`, `axisText: #8E8C86` WCAG AA, `tooltipBg: #171717`, `tooltipBorder: #343434`, palette `#C6B99F` champagne, `#91A58C` sage, `#C6A56B` warning amber, `#C77D75` rose).
   - `ChartFrame`: Shared card/container handling hydration (`useSyncExternalStore`), skeleton loading (`Skeleton`), honest empty state (`EmptyState`), optional header/actions, and consistent min-height stability.
   - `ChartTooltip`: Editorial dark tooltip with tabular numeric formatting and domain-appropriate units.
2. **`src/components/charts/ReadinessRing.tsx`** (Upgraded)
   - Precision animated `motion.circle` progress arc (`useReducedMotion()` aware), subtle graduated SVG tick marks along outer rim, centered `tabular-nums` display metric, WCAG `#8E8C86` sublabel.
3. **`src/components/charts/AnalyticsCharts.tsx`** (Upgraded + Expanded)
   - `GrowthAreaChart`: Area trajectory with subtle champagne gradient fill, crisp `#8E8C86` axes, custom `ChartTooltip`, and `ChartFrame`.
   - `BenchmarkComparisonChart`: Side-by-side User vs Role Target horizontal/vertical bars with crisp legend & `ChartFrame`.
   - `DifficultyDonutChart`: Real-data Easy/Medium solved vs available progress donut (`PieChart`) with centered total solved count & legend.
   - `TopicPerformanceBars`: Horizontal proficiency/pass-rate bars per DSA topic highlighting strong vs weak topics (`>= 2` runs threshold explained honestly).
   - `VerificationSplitBar`: Clean segmented visual showing Verified (tested/checked) vs Inferred (work-linked) vs Unverified (self-reported) skill counts.
   - `EvidenceSourceBreakdown`: Compact horizontal composition of uploaded proof sources (`GitHub Repos`, `Projects`, `Resume`, `Certificates`).
   - `DsaWeeklyCadenceChart`: 7-day UTC Coding Arena activity (`submissions` vs `solved`).
4. **`src/components/charts/SkillRadarChart.tsx`** & **`src/components/charts/SkillGrowthChart.tsx`** (Upgraded)
   - Adopt `ChartFrame`, `ChartTooltip`, `#8E8C86` tick contrast, animated mode switch pill (`layoutId`), and crisp domain inspection side panel.

---

## 3. Navigation Shell & Workspace Route Upgrades

1. **`src/components/layout/Sidebar.tsx` & `src/components/layout/TopBar.tsx`**
   - Add subtle Framer Motion `layoutId="sidebar-active-pill"` indicator on active route while keeping collapsed icon-rail support and mobile drawer smooth.
   - Improve keyboard `Escape` handling & contrast (`#8E8C86` muted labels) in `TopBar.tsx`.
2. **Route Metadata (`src/app/(workspace)/{dashboard,twin,analytics,roadmap}/page.tsx`)**
   - Export clean route `metadata` titles (`Overview | CAPABL`, `My Digital Twin | CAPABL`, `Progress & Analytics | CAPABL`, `Learning Plan | CAPABL`).
3. **`src/components/dashboard/DashboardOverview.tsx`**
   - Top editorial header with personalized welcome, target role badge, public twin quick status, and independent sync CTA (`useIntegrationSync("digital_twin")`).
   - 4-card KPI bento (`InteractiveCard` + `CountUp`): Overall Skill Score, Job Readiness, Tested Skills, Verified Proof Items.
   - Main 12-col layout: Target Role Alignment + 6-domain summary & `VerificationSplitBar` (left 8 cols); Readiness Gauge + `SkillGrowthChart` + collapsible score formula card (right 4 cols).
   - Recent Evaluations & Activity table with Motion `layoutId` filter tabs (`All`, `Evidence`, `Technical`, `Interview`), Next Recommended Actions, and Connected Work (`BrandIcon` GitHub/Resume) + Core Strengths / Focus Areas.
4. **`src/components/twin/DigitalTwinProfileView.tsx`**
   - Central Intelligence Header with Profile Completeness / Overall Score & Readiness dual gauges, public share toggle/copy action, and sync CTA (`useIntegrationSync("digital_twin")`).
   - Radar + Growth visualization (`SkillRadarChart`), 6 Engineering Domain cards with target vs actual bars & verification ratios.
   - Skills & Competencies Provenance Explorer: `VerificationSplitBar`, search + status filter (`All` / `Verified` / `Inferred` / `Unverified`), showing linked artifact pills (`BrandIcon`) and separating Tested proof from Inferred work signals honestly.
   - Evidence & Verification Source Breakdown (`EvidenceSourceBreakdown`), verified vs pending items, Portfolio/GitHub cards, and chronological Activity Timeline.
5. **`src/components/analytics/CareerAnalyticsView.tsx`**
   - Receives optional `dsaProgress?: UserDsaProgressSummary | null` (wired in `src/app/(workspace)/analytics/page.tsx`) alongside `initialData`.
   - Top header with Export JSON report button + 4 KPI cards (`InteractiveCard` + `CountUp`).
   - Row 1: Growth Trajectory (`Weekly`/`Monthly` Motion `layoutId` switcher + `GrowthAreaChart`) + Score by Activity Type cards (`coding`, `workplace`, `interview`, `evidence`).
   - Row 2: **Coding Arena & DSA Intelligence** section powered by real `dsaProgress` (`DifficultyDonutChart`, `DsaWeeklyCadenceChart`, `TopicPerformanceBars`, streak/accuracy counters, and honest link to `/arena`).
   - Row 3: Individual Skill Scores vs Target Benchmark + `BenchmarkComparisonChart`.
   - Row 4: Strongest Skills vs Priority Focus Areas.
   - Row 5: Activity History table + Next Recommended Steps + transparent Score Calculation Formulas & disclaimer.
6. **`src/components/roadmap/CareerRoadmapView.tsx`**
   - Replace GSAP `AnimatedContent` wrapper with unified `motion/react` `fadeSlideUp` / `InteractiveCard`.
   - Animated `ReadinessRing`, Role Calibration + Pace controls (preserving confirmation guard when clearing checked tasks), `VerificationSplitBar` / Skill Gap filter (`layoutId` tabs: `All` / `Missing` / `Acquired`), smooth `AnimatePresence` milestone accordions with spring task checkboxes (`PATCH /api/roadmap/tasks`).
7. **`src/components/arena/CodingArenaDiscovery.tsx`** (Minimal Scope Alignment)
   - Upgrade the Discovery header stats strip to incorporate `DifficultyDonutChart` (compact variant) + consistent `#8E8C86` / `InteractiveCard` hierarchy without altering `CodingArenaWorkspace.tsx` Monaco IDE.

---

## 4. Verification & Acceptance Criteria

- Zero `gsap` dependency introduced or relied upon inside Phase 3 components (`CareerRoadmapView` migrated to `motion/react`).
- All charts handle zero/empty values cleanly without fabricated sample numbers.
- Copy adheres strictly to `tests/plain-english-copy.test.ts`.
- `npx prisma validate`, `npx tsc --noEmit`, `npm run lint`, `npm run test` (including new `tests/phase3-dashboards-charts.test.ts`), and `npm run build` all pass with zero errors.
- Live route HTTP/SSR checks + visual preview showcase verified, then **STOP** for human visual approval before Phase 4.
