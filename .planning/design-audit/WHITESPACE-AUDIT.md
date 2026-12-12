# CAPABL Global Layout Density & Whitespace Audit

**Date:** 2026-12-07  
**Trigger:** Visual audit of 10 application screenshots revealing oversized vertical voids, grid-stretched sibling cards, static-height empty chart regions, and uneven vertical density across workspace routes.

---

## 1. Systemic Technical Root Causes Audited Across `src/`

1. **Unconstrained CSS Grid Row Stretching (`align-items: stretch` default on `grid-cols-1 lg:grid-cols-12` / `md:grid-cols-2`):**
   - Multi-column bento rows across `DashboardOverview.tsx` (lines 335, 521), `DigitalTwinProfileView.tsx` (lines 501, 586), `PublicTwinProfileView.tsx` (line 187), `CareerAnalyticsView.tsx` (lines 238, 412, 452, 550, 643), `CareerRoadmapView.tsx` (line 258), `AssessmentsHub.tsx` (line 547), `InterviewWorkspace.tsx` (line 642), `SettingsView.tsx` (lines 603, 1021), and `CodingArenaDiscovery.tsx` (line 705) omitted `items-start`. Whenever one column contained taller content (e.g., 6 improvement tiles next to 1 empty-state sentence, or an activity timeline next to 2 evidence items), the shorter sibling stretched vertically with hundreds of pixels of empty canvas.
2. **Oversized Static Heights on Empty & Sparse Charts (`ChartPrimitives.tsx`, `AnalyticsCharts.tsx`, `SkillRadarChart.tsx`):**
   - `ChartFrame` applied the full chart `heightClassName` (`h-64` / `h-72`, `256px–288px`) even when `isEmpty` was `true`.
   - `TopicPerformanceBars` rendered a rigid `h-64` (`256px`) bar chart even when only `1` or `2` topics had attempts (causing one lonely row inside a large blank grid).
   - `SkillRadarChart` used `justify-between` + `h-72` radar wing proportions (`md:col-span-8` / `md:col-span-4`), creating dead air above and below the radar.
3. **Excessive Internal Card & Stack Spacing in Dense Data Modules (`CareerRoadmapView.tsx`, `AssessmentsHub.tsx`, `DigitalTwinProfileView.tsx`, `CodingArenaDiscovery.tsx`):**
   - Repeated stacked list items (6 gap cards on `/roadmap`, 3 stacked textareas + rubric brief on `/assessments`, skill provenance cards on `/twin`) accumulated unnecessary vertical height from loose `p-5`/`space-y-6`/`py-4` defaults.

---

## 2. Screenshot-by-Screenshot Remediation Map

| Screenshot | Route & Component | Observed Cause | Planned Fix |
|---|---|---|---|
| **A. Recent Evidence & Evaluations** | `/dashboard` (`DashboardOverview.tsx`) | `lg:grid-cols-12` row lacks `items-start`; stretched to match right stack | Add `items-start`, compact row spacing (`py-2.5`), `gap-5` grid |
| **B. Your Skills Overview** | `/twin`, `/dashboard` (`SkillRadarChart.tsx`) | `justify-between`, oversized `h-72` frame, `8/4` split air | Remove `justify-between`, `h-60` radar (`outerRadius="78%"`), `7/5` balanced split |
| **C. Technical Communication / Skill Cards** | `/twin` (`DigitalTwinProfileView.tsx`) | `md:grid-cols-2` stretches short skill cards to match multi-chip neighbors | Add `items-start`, compact card padding (`p-3.5`) & inner gaps |
| **D. Uploaded Evidence** | `/twin` (`DigitalTwinProfileView.tsx`) | `lg:grid-cols-12` stretches 2-entry Evidence card to match Timeline height | Add `items-start`, compact `p-3` rows (`space-y-2`) |
| **E. Coding Challenges / Arena Cards** | `/assessments` (`AssessmentsHub.tsx`), `/arena` (`CodingArenaDiscovery.tsx`) | Loose card spacing (`space-y-3`/`p-5`) across variable prompt lengths | Add `items-start`, tighter `padding="md"` / `p-4`, compact `pt-2.5` footer |
| **F. Response Readiness Form** | `/assessments` (`AssessmentsHub.tsx`) | Unaligned `lg:grid-cols-12` stretch + airy form gaps | Add `items-start`, compact `Response Readiness` header, `space-y-3`, connected footer |
| **G. Coding Arena & DSA Telemetry** | `/analytics` (`CareerAnalyticsView.tsx`, `AnalyticsCharts.tsx`) | Rigid `h-64` `TopicPerformanceBars` on 1 topic + `h-64` empty chart wells | Adaptive topic bar height (`1`–`2` -> `h-32`, `3`–`4` -> `h-44`, etc.) + `ChartFrame` compact empty state |
| **H. Strongest Skills / Skills to Improve** | `/analytics` (`CareerAnalyticsView.tsx`) | Equal-height `lg:grid-cols-12` stretches 1-line empty card to 6-tile height | Add `items-start`, compact empty guidance banner (`py-1.5`), dense `p-2.5` skill tiles |
| **I. Activity History / Next Recommended Steps** | `/analytics` (`CareerAnalyticsView.tsx`) | Equal-height `lg:grid-cols-12` stretches 5-row log to right methodology card | Add `items-start`, compact `py-2` activity rows, concise right stack |
| **J. Skills Progress / Skill Gaps** | `/roadmap` (`CareerRoadmapView.tsx`) | 6 stacked gap cards use `p-3.5` + `mt-2.5` + `mt-2` creating oversized column | Compact gap card (`p-2.5 px-3`, `mt-1.5` bar/labels), `items-start` top bento row |

---

## 3. Shared Spacing Scale Tokens (`src/lib/design/tokens.ts`)

Introduced `CAPABL_SPACING` (`tight: 8px`, `related: 12px`, `standard: 16px`, `cardPadding: 20px–24px`, `sectionGap: 20px–24px`, `pageGap: 24px–32px`) alongside compact empty chart sizing (`ChartFrame` `emptyHeightClassName="min-h-[124px] py-5"`) and `EmptyState` compact proportions.
