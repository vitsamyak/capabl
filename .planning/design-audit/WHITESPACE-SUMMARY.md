# CAPABL Global Layout Density Optimization — Summary

**Date:** 2026-12-07  
**Audit Reference:** `.planning/design-audit/WHITESPACE-AUDIT.md`  
**Scope:** Shared UI/chart infrastructure + all workspace, onboarding, and public routes.

---

## 1. Systemic Fixes Implemented

1. **Grid Alignment (`items-start` across uneven multi-column rows):**
   - Added `items-start` to multi-column Bento/grid rows across `DashboardOverview`, `DigitalTwinProfileView` (skill provenance grid + bottom evidence/timeline row), `PublicTwinProfileView`, `CareerAnalyticsView` (progress/modality, DSA telemetry grid, individual skills/benchmarks, strengths/improvements, activity/recommendations), `CareerRoadmapView`, `AssessmentsHub` (workplace scenario + form grid), `InterviewWorkspace`, `SettingsView`, `CodingArenaDiscovery`, and `OnboardingWizard`.
   - Eliminates hundreds of pixels of forced vertical stretching when neighboring cards have uneven item counts (e.g., 4 recent evaluations beside a tall recommendation panel, 2 uploaded evidence entries beside a long timeline, or 1 empty-state line beside 6 improvement tiles).
2. **Chart & Empty-State Adaptivity (`ChartPrimitives.tsx`, `AnalyticsCharts.tsx`, `SkillRadarChart.tsx`, `EmptyState.tsx`):**
   - Added `emptyHeightClassName="min-h-[124px] py-5"` to `ChartFrame` so empty chart wells shrink cleanly instead of reserving full `h-64`/`h-72` canvases.
   - Made `TopicPerformanceBars` container height adaptive (`h-28` for `1–2` topics, `h-40` for `3–4`, `h-52` for `5–6`, `h-64` for `7+`) and added a concise contextual note when topics have runs without passed test cases yet.
   - Tightened `SkillRadarChart` (`p-5`, `h-60` radar, `outerRadius="78%"`, `7/5` split with `Area Details`, removed outer `justify-between`), `DifficultyDonutChart` (`h-36` ring), `DsaWeeklyCadenceChart` (`h-36`), and `EmptyState` (`py-5` / `py-8`).
3. **Dense Module Rhythm & Tokens (`tokens.ts`, `AssessmentsHub.tsx`, `CareerRoadmapView.tsx`):**
   - Added `CAPABL_SPACING` (`8px`–`32px` density tokens) to `src/lib/design/tokens.ts`.
   - Compacted `CareerRoadmapView` skill-gap cards (`px-3 py-2.5`, tighter progress/target alignment), `AssessmentsHub` Coding Challenges cards (`padding="sm"`, `gap-3`, tighter header/prompt/footer rhythm) and Workplace `Response Readiness` form (`px-3.5 py-2.5` header strip, `space-y-3`, connected submit footer), plus `DashboardOverview` / `CareerAnalyticsView` / `DigitalTwinProfileView` activity & evidence rows.

---

## 2. Verification Results

- `npx prisma validate`: Exit `0`
- `npx tsc --noEmit`: Exit `0` (`0` errors)
- `npm run lint`: Exit `0` (`0` errors; `1` pre-existing warning in `LogoLoop.tsx`)
- `npm run test`: **49 / 49 test files passed (231 / 231 tests passed)**, including new `tests/phase6-layout-density.test.ts`
- `npm run build`: **56 / 56 routes** built cleanly
- **Browser Visual Status:** Pending manual browser verification on `localhost:3000` where Chrome remote debugging `DevToolsActivePort` is not active on the host.
