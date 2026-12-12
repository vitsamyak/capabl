# CAPABL Visual Design System Audit

**Phase:** 0 — Visual Redesign Audit & Planning
**Files Inspected:** [DESIGN.md](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/.planning/research/DESIGN.md), [globals.css](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/globals.css), [button.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/ui/button.tsx), [progress.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/ui/progress.tsx), [Sidebar.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/layout/Sidebar.tsx), [TopBar.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/layout/TopBar.tsx), [SkillRadarChart.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/charts/SkillRadarChart.tsx), [AnalyticsCharts.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/charts/AnalyticsCharts.tsx), [ReadinessRing.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/charts/ReadinessRing.tsx), and all feature views.

---

## 1. Why CAPABL Currently Feels Visually Flat & Repetitive

Despite rich backend functionality, `489` component occurrences repeat the exact same flat utility signature: `rounded-lg border border-[#292929] bg-[#171717]`. Almost every page shares identical box geometry, zero surface elevation, zero specular edge lighting, and identical static grids.

### Audit by Surface & Primitive

1. **Global Backgrounds & Elevation:**
   - `#0B0B0B` canvas, `#111111` sidebar, `#171717` cards, and `#1D1D1D` secondary wells lack subtle radial ambient depth, grid-line architectural framing, or top-border hairline sheen (`inset 0 1px 0 rgba(245,243,238,0.04)`). Everything feels like a 2D wireframe slab.
2. **Cards & Bento Containers:**
   - Zero shared `<Card>` component exists in `src/components/ui/`. Every KPI tile, chart card, list panel, and alert manually duplicates `rounded-lg border border-[#292929] bg-[#171717] p-5` (or `p-6`).
   - Primary focal cards (e.g., Target Role Readiness, Daily Challenge, AI Interviewer Aria panel, Hero Digital Twin card) do not stand apart visually from minor metadata tiles.
3. **Color Palette Discipline:**
   - The core charcoal + warm champagne (`#C6B99F`) identity is strong and distinctive, but muted text `#707070` fails contrast (`3.40:1–3.97:1`) and hover borders bounce inconsistently (`hover:border-[#C6B99F]/40`, `/50`, `/60`, `/80`, `hover:border-[#3D3D3D]`).
4. **Borders, Shadows & Gradients:**
   - Shadows are nearly unused (except `shadow-xl` on two `TopBar` popovers), and directional top-hairline highlights or subtle radial champagne spotlight gradients are absent on interactive surfaces.
5. **Buttons ([button.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/ui/button.tsx)):**
   - Good `@base-ui/react` foundation, but zero tactile press feedback (`active:scale-[0.98]`), static hover fill only, and many components (such as [CodingArenaDiscovery.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/arena/CodingArenaDiscovery.tsx#L707-L713)) bypass `<Button>` / `buttonVariants()` and hand-roll `<Link className="bg-[#C6B99F]...">`.
6. **Navigation ([Sidebar.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/layout/Sidebar.tsx) & [TopBar.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/layout/TopBar.tsx)):**
   - Sidebar active link uses static `border-[#292929] bg-[#1D1D1D]` without an animated champagne indicator bar or keyboard shortcut cues (`Cmd+K` for TopBar quick jump!).
   - TopBar search input is functional (`QUICK_DESTINATIONS`) yet visually resembles a plain `<input>` rather than a polished command launcher (`⌘K` badge, grouped results).
7. **Modals & Dialogs:**
   - Hand-rolled fixed overlays in [SettingsView.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/settings/SettingsView.tsx#L512) and [DemoModeBanner.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/layout/DemoModeBanner.tsx#L61) lack Esc/focus-trap polish, backdrop fade transitions, and a shared `<Dialog>` primitive.
8. **Tables:**
   - `DashboardOverview`, `DigitalTwinProfileView`, and `AssessmentsHub` render plain unstyled HTML `<table>` elements with raw borders, zero sticky header treatment, zero row hover indicator, and cramped mobile horizontal scrolling.
9. **Charts & Visualizations:**
   - `GrowthAreaChart` ([AnalyticsCharts.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/charts/AnalyticsCharts.tsx)) and `SkillRadarChart` ([SkillRadarChart.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/charts/SkillRadarChart.tsx)) work reliably, but axis ticks use low-contrast `#707070`, `ReadinessRing` lacks subtle radial track graduation ticks, and chart tooltips are bare browser-like floating boxes without formatted breakdown rows or `tabular-nums`.
10. **Empty, Loading, and Error States:**
    - Loading states vary wildly: full-screen [CapablLoadingScreen.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/brand/CapablLoadingScreen.tsx) on routes vs raw inline `<Loader2>` + text in `CodingArenaDiscovery.tsx`, static `div` boxes in charts before hydration (`!isClient`), and zero skeleton shimmer cards that match final layout geometry.
    - Empty states lack directional next-action framing and visual structure.

---

## 2. Branding & Icon System Audit

| Surface / Usage | Current Implementation | Audit Finding | Recommendation |
|---|---|---|---|
| **CAPABL Brand Mark** | [CapablLogo.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/brand/CapablLogo.tsx) | Newly unified across landing, `/about-project`, sidebar, auth, onboarding, `/twin/[handle]`, favicon, apple-icon, and OG image. | Keep `CapablLogo` as sole brand emblem; add subtle hover/spotlight treatment on marketing showcase. |
| **Google OAuth Icon** | [AuthView.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/auth/AuthView.tsx#L317) | Uses a fallback letter `<span ...>G</span>` instead of Google's official multi-color or monochrome SVG brand mark. | Use official Google "G" SVG path (`aria-hidden="true"`). |
| **GitHub / Platform Icons** | [SettingsView.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/settings/SettingsView.tsx), [AuthView.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/auth/AuthView.tsx), [CodingArenaDiscovery.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/arena/CodingArenaDiscovery.tsx) | GitHub integration cards use generic Lucide `<GitBranch>`; language/source chips (`TypeScript`, `Python`, `Go`, `Codeforces`, `Exercism`, `MBPP`) have no brand/language glyphs. | Introduce a centralized `BrandIcons.tsx` using **Simple Icons** official SVG paths (`GitHub`, `Google`, `TypeScript`, `Python`, `Go`, `PostgreSQL`, `Prisma`, `Docker`, `Next.js`) — strictly official brand paths only, zero fabricated logos. |
| **General UI Icons** | `lucide-react` (`^1.87.0`) | Mixed `strokeWidth` values observed across components: `1.5`, `1.6`, `1.75`, `1.8`, `2`, and omitted default (`2`). | Standardize all interface icons via one token: `16px` (`size-4`) or `20px` (`size-5`) with uniform `strokeWidth={1.6}`. |

---

## 3. Target Visual Upgrades (Preserving CAPABL Identity)

- Introduce a formal **Design Primitive Library** in `src/components/ui/`: `Card` (with `default`, `elevated`, `interactive`, and `featured` champagne-hairline variants), `Badge` (`verified`, `warning`, `danger`, `champagne`, `neutral`), `Tabs` (sliding indicator), `DataTable`, `Dialog`, `Skeleton`, and `EmptyState`.
- Introduce subtle **architectural surface layering**: `#0B0B0B` deep matte canvas + ultra-subtle `rgba(198,185,159,0.03)` radial spotlighting on hero & focal cards + `1px` crisp `#262626` borders with `rgba(245,243,238,0.05)` top specular rim.
- Keep **strictly semantic, restrained colors**: zero neon purples/cyans, preserving warm champagne `#C6B99F`, warm ivory `#F5F3EE`, sage `#91A58C`, amber `#C6A56B`, and terracotta `#C77D75`.
