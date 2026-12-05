---
phase: "3"
slug: "digital-twin-core-main-dashboard"
status: approved
shadcn_initialized: true
preset: "capabl-editorial-enterprise"
created: "2026-12-05"
---

# Phase 3 — UI Design Contract

> Visual & interaction contract for `/dashboard`, `/twin`, and `/twin/[handle]` under `.planning/research/DESIGN.md`.

---

## Design System & Libraries

| Property | Value |
|----------|-------|
| Framework & Primitives | Next.js 16 App Router, React 19, `shadcn/ui`, `AppShell` (`240px`/`72px` sidebar, `64px` top bar) |
| Visual Tokens | `#0B0B0B` canvas, `#111111` sidebar, `#171717` primary cards, `#1D1D1D` secondary tiles, `#292929` borders, `#F5F3EE` / `#999999` / `#707070` text, `#C6B99F` champagne, `#91A58C` sage, `#C6A56B` warning |
| Charts | `recharts` (`RadarChart`, `ResponsiveContainer`, `AreaChart`, `BarChart`) in `#C6B99F` + `#91A58C` + `#707070` |
| React Bits | `@react-bits/CountUp-TS-TW` for KPI numeric animations |
| Motion | `motion/react` `fadeSlideUp` (`6px` vertical slide, `0.25s`, `40ms` stagger) |
| Icons | `lucide-react` (`strokeWidth={1.6}`) |

---

## Screen 1: Main Dashboard (`/dashboard`) — Stitch 8/4 12-Column Grid

- **Left/Center Primary Column (`xl:col-span-8`):**
  1. **Header Row:** `Hello, {name}` (`Manrope` `32px`), subtitle, and `Twin Synced • {relativeTime}` / `v{version}` status pill (`#171717`, `#292929` border, `#91A58C` dot).
  2. **Top 4 KPI Tiles (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`):**
     - `Overall Skill Score` (`X / 100`, `CountUp`)
     - `Verified & Linked Skills` (count + linked badge)
     - `Assessments & Evidence` (total submissions + artifacts count)
     - `Career Readiness` (`Y%`, `CountUp`)
  3. **Digital Twin Overview & Target Role Alignment Banner:** `DIGITAL TWIN OVERVIEW` kicker, `Target Role: {targetRole}`, `Role Alignment Progress` bar (`#C6B99F`), and `View Twin Profile` button -> `/twin`.
  4. **Skill Distribution & Recommended Actions Bento (`lg:grid-cols-12`):**
     - Left 7 cols: `Skill Distribution` — 4–6 domain bars (`ProgressBar` `#C6B99F` / `#91A58C`) computed from real `TwinSkill` domain averages.
     - Right 5 cols: `Recommended Actions` — actionable links (`/assessments`, `/arena`, `/interview`, `/onboarding`) generated dynamically from missing/unverified skills and evidence state.
  5. **Recent Assessment & Evidence Activity Table:** Filter tabs (`All`, `Evidence`, `Assessments`, `Interviews`) with clean table columns (`Item`, `Category`, `Status`, `Score / Provenance`).
- **Right Rail (`xl:col-span-4`):**
  1. **Career Readiness Gauge Card:** SVG circular ring (`#292929` track, `#C6B99F` arc) showing `readinessScore%`, milestone readiness ratio, and `Update Roadmap` / `Recalculate Twin` action.
  2. **Skill Growth & Telemetry Card:** Recharts compact bar/area velocity visualization + delta indicator.
  3. **Strengths & Recent Achievements Card:** Top verified/inferred milestones from real DB artifacts (`Resume Linked`, `GitHub Telemetry`, etc.) — never fabricated claims.

---

## Screen 2: My Digital Twin (`/twin`) — Stitch Layout Fidelity

1. **Profile Header Card:** User initial/avatar, Name, `CAPABL Twin` status badge (`Verified` / `Inferred`), Target Role & Headline, summary counts (`N Skills • M Projects & Repos • K Certifications`), and right-side **Overall Competency Score Ring** (`0–100`). Includes `Recalculate Twin` secondary action and Share Public Link copy (if `isPublic`).
2. **Interactive Skill Radar & Competency Graph (`lg:col-span-7`) + Technical Skill Categories (`lg:col-span-5`):**
   - `Radar` / `Growth` segmented toggle (`#171717` track, `#C6B99F` active tab with `#0B0B0B` text).
   - **Radar view:** Recharts 6-axis `RadarChart` comparing User Twin (`#C6B99F`, subtle 0.2 fill) vs Target Role Benchmark (`#707070` dashed line), with interactive axis detail summary panel.
   - **Growth view:** Recharts `AreaChart` showing progression from baseline synthesis and activity events.
   - **6 Technical Skill Categories:** Domain bars across `Frontend`, `Backend`, `Systems`, `Cloud & DevOps`, `AI & Data`, `Architecture`.
3. **Evidence-Backed Skills Provenance Ledger:**
   - Filterable (`All`, `Verified`, `Inferred`, `Unverified`) + search filter input.
   - Table showing `Skill`, `Domain`, `Competency Level` (`tabular-nums`), `Supporting Artifacts` (clickable artifact pills), and `Verification Status` (`#91A58C` Verified / `#C6B99F` Inferred / `#707070` Unverified).
4. **Project Portfolio & Certifications (`lg:col-span-7`) + Digital Twin Activity (`lg:col-span-5`):**
   - Clean `#111111` cards for projects, GitHub repos, certificates, and chronological timeline of `TwinActivityEvent` records.
   - Explicit non-accreditation disclaimer footer.

---

## Screen 3: Public Shareable Twin (`/twin/[handle]`)

- Minimal standalone `#0B0B0B` header (`CAPABL • Public Digital Twin`, `Build Your Own Twin` CTA -> `/`).
- Displays ONLY public-opted-in (`isPublic === true`) handle owner's Name, Target Role, Overall Score, Skill Radar, verified/inferred Skills & Supporting Projects/Repos (NO email, NO location, NO raw resume text).
- Prominent non-accreditation notice: *"AI-assisted, evidence-backed Capabl Digital Twin evaluation — not a formally accredited certification."*
