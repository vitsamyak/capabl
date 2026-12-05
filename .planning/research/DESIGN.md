# CAPABL Design System & 10-Page Specification

**Brand:** CAPABL
**Tagline:** Turn Potential Into Proof.
**Visual Source of Truth:** Google Stitch design archive (`design.zip` + `designImage.jpg`)
**Aesthetic:** Corporate / Modern Dark Minimalism with Low-Contrast Outlines & Tonal Surface Stepping

> **Brand Translation Rule:** All visual tokens, layouts, typography, spacing, and interactions in the Google Stitch archive are preserved verbatim, while all brand titles, logos, emails, and public Twin URLs are rendered as **CAPABL** (`capabl.ai/twin/<handle>`) with tagline **"Turn Potential Into Proof."**

---

## 1. Color System

### Semantic & Material Tokens (from Stitch `DESIGN.md` & `tailwind.config`)

| Role | Token | Hex / Value | Usage |
|------|-------|-------------|-------|
| **Canvas (Lowest)** | `surface-container-lowest` | `#0e0e0e` (Brand guide base: `#080808`) | App `<body>` dark canvas |
| **Base Surface** | `surface` / `background` | `#131313` | Marketing/twin base background |
| **Sidebar / Low** | `surface-container-low` | `#1c1b1b` (Brand guide rail: `#111111`) | Persistent left sidebar, auth panel, card nests |
| **Primary Card** | `surface-container` | `#201f1f` (Brand guide card: `#151515`) | Dashboard KPIs, charts, feeds |
| **Elevated / Interactive** | `surface-container-high` | `#2a2a2a` (Brand guide: `#1B1B1B`) | Active nav pill, hover fills, segmented tracks, inputs |
| **Highest Surface** | `surface-container-highest` | `#353534` | Unchecked toggles, nested badges, muted tracks |
| **Primary Accent** | `primary-container` | `#4055ff` | Primary pill CTAs, active tabs, progress fills, focus borders |
| **Primary Hover** | `inverse-primary` | `#2f45f2` (Brand guide hover: `#7777ff` w/ `0 0 16px rgba(64,85,255,0.35)` glow) | Primary button hover & glow |
| **Primary Text / Tint** | `primary` / `surface-tint` | `#bcc2ff` | Active sidebar icons, secondary highlights, metric badges |
| **On-Primary-Container** | `on-primary-container` | `#edecff` / `#ffffff` | Text on cobalt primary buttons |
| **Secondary Accent** | `secondary` / `secondary-container` | `#c1c1ff` / `#3631bd` | Secondary data series, subtle rings |
| **Tertiary / Warning** | `tertiary` / `tertiary-container` | `#ffb59a` / `#be4200` | Skill gap indicators, DevOps/warning bars (`#F59E0B` semantic) |
| **Text Primary** | `on-surface` / `on-background` | `#e5e2e1` / `#ffffff` | Headings, KPI figures, active nav labels |
| **Text Secondary** | `on-surface-variant` / `outline` | `#c5c5d9` / `#8f8fa2` (`#929292`) | Subtitles, timestamps, inactive nav items, table headers |
| **Borders** | `outline-variant` | `#444656` / `rgba(255,255,255,0.08)` | 1px hairlines on cards, sidebar, inputs, row dividers (`0.06`–`0.08`) |
| **Semantic Status** | Success / Warning / Error | `#22C55E` / `#F59E0B` / `#EF4444` (`#ffb4ab` / `#93000a`) | Verified pills (10–12% tint bg), review/partial tags, destructive actions |

---

## 2. Typography

- **Font Pairing:**
  - **Display & Headings / KPIs:** `Manrope` (`600`, `700`, `800`)
  - **UI Body, Controls, Tables:** `Inter` (`400`, `500`, `600`, `700`)
  - **Code & Technical Constraints:** `JetBrains Mono` (`400`, `500`, `600`) — used in Coding Arena
  - **Iconography:** `Material Symbols Outlined` (`20px`/`24px`, `FILL` 0 inactive / `FILL` 1 active)
- **Type Scale:**
  - `headline-lg`: `36px / 44px` (`700`, `-0.02em`) — steps down to `headline-lg-mobile` (`28px / 36px`) `< 768px`
  - `headline-md`: `24px / 32px` (`700`, `-0.015em`)
  - `headline-sm`: `18px / 26px` (`600`, `-0.01em`)
  - `title-lg`: `16px / 24px` (`600`) | `title-sm`: `14px / 20px` (`600`)
  - `body-lg`: `15px / 22px` (`400`) | `body-md`: `14px / 20px` (`400`) | `body-sm`: `13px / 18px` (`400`)
  - `label-lg`: `12px / 16px` (`600`, `0.02em`) | `label-sm`: `11px / 14px` (`500`, `0.04em`, uppercase section headers)
- **Numeric Rule:** Apply `font-variant-numeric: tabular-nums` to all KPIs, percentages, timers, line numbers, and table columns.

---

## 3. Layout, Grid, Navigation & Component Hierarchy

- **Spacing Rhythm:** `4px` (`0.25rem`) base unit (`space-xs: 0.25rem`, `space-sm: 0.5rem`, `space-md: 1rem`, `space-lg: 1.5rem`, `space-xl: 2rem`, `gutter: 1rem`, `margin: 1.5rem`).
- **App Shell (Authenticated Workspace Pages):**
  - **Left Sidebar (`aside#sidebar`):** Fixed `w-60` (`240px`) expanded, `72px` collapsed on tablet (`768px–1199px`), slide-over drawer with `backdrop-blur-sm` (`-translate-x-full lg:translate-x-0`) on mobile (`< 768px`).
    - Top: **CAPABL** mark (`36x36px` rounded-lg `#4055ff` badge + `CAPABL` / `Digital Twin AI`) + primary pill CTA (`New Assessment` with `auto_awesome` icon).
    - Nav Groups:
      - `WORKSPACE`: `Overview`, `My Digital Twin`, `Skill Assessment`, `AI Interview`, `Coding Arena`
      - `INSIGHTS`: `Career Analytics`, `Learning Roadmap`, `Settings`
    - Bottom Footer: Compact status/profile card (`Twin Sync` / `Twin Calibration` / `Pro Twin` progress bar or user avatar card).
  - **Top Utility Bar (`header`):** `64px` height, full-width pill search input (`Search skills, assessments, or roles...`), dark-mode indicator, notifications button, settings shortcut, and user avatar.
  - **Main Grid:** 12-column fluid workspace (`max-w-[1440px]`, typically 8/4 split between primary analytics/feeds and right-rail readiness/status panels; Coding Arena uses 3-column IDE split).
- **Shapes & Elevation:**
  - Controls/inputs: `0.5rem` (`8px`) | Cards: `1rem` (`16px`) with `1px solid` hairline border and `1.5rem` (`24px`) padding | Promotional banners: `1.5rem` (`24px`) | Buttons, filters, status chips, segmented tracks: `9999px` (`full` pill).
  - Interactive KPI cards feature a top-right `north_east` arrow that translates `2px` diagonally on hover.
- **Animation Direction:**
  - Base micro-transitions: `150ms cubic-bezier(0.4, 0, 0.2, 1)` (hover borders, pill switches, button glow).
  - Staggered card entrance (`fadeSlideUp`: `10px–14px` Y-translate + opacity over `0.45s cubic-bezier(0.16, 1, 0.3, 1)` with `40ms` stagger increments).
  - Landing hero (`fadeUp`, `floatSlow`, `pulseRing`); Twin & Analytics SVG/gauge animations (`progressFill`, `ringDraw`, `drawPath`, `growBar`); AI Interview voice waveform (`wavePulse`); Career Roadmap CSS grid accordion (`grid-template-rows: 0fr -> 1fr`, `260ms`).
  - React Bits components (`@react-bits`) should reinforce this restrained obsidian/cobalt feel (e.g., subtle `BlurText` / spotlight border effects on Landing/Hero) without introducing noisy gradients or clutter.

---

## 4. All 10 Documented Pages (Google Stitch Reference Inventory)

| # | Page | Layout & Key Sections | Core Interactive Elements |
|---|------|-----------------------|---------------------------|
| 1 | **Landing Page** | Top navbar (`Product`, `How It Works`, `Features`, `For Students`, `Sign In`, `Get Started`); split Hero with **CAPABL** headline ("Turn Potential Into Proof." / "Meet Your Professional Digital Twin.") + live Digital Twin card (`91% Match`); 4-step Workflow grid (`01`–`04`); 5-card Capabilities bento; Live Verified Profile Preview card; 3-stat impact strip; Bottom CTA banner & 4-column footer. | Mobile drawer menu, smooth-scroll anchors, CTA routing to `/auth` & `/onboarding`. |
| 2 | **Authentication** | Split 50/50 viewport: Left column holds **CAPABL** logo, `"Enterprise Ready"` pill, `"Welcome back"`, segmented tab bar (`Sign In`, `Create Account`, `Forgot Password`), `"Continue with Google"` button, email/password form, `"Keep me signed in"`, primary pill submit; Right column showcases live Twin preview card (`98% Synced`, GitHub Verified, Resume Parsed, competency bars). | Auth mode tab switching, password visibility toggle, OAuth & credential submission. |
| 3 | **Onboarding** | Focused header (`CAPABL` + `Onboarding` badge + `Step X of 8` + `Save & Exit`); horizontal 8-step progress bar & clickable step pills (`1 Personal Info`, `2 Education`, `3 Target Role`, `4 Technical Skills`, `5 Resume Upload`, `6 GitHub Connection`, `7 Projects & Certificates`, `8 Generate Digital Twin`); 2-column step workspace (skill multi-select chips + PDF/DOCX dropzone up to 10MB + GitHub connection status card); sticky bottom `Back` / `Continue` controls. | 8-step state machine, skill chip selection, resume drag-and-drop, GitHub OAuth connect, Twin generation trigger. |
| 4 | **Main Dashboard (`Overview`)** | 8/4 grid inside standard App Shell: Left 8 cols = personalized greeting + `"Twin Synced"` badge, 4 KPI tiles (`Overall Skill Score`, `Verified Skills`, `Assessments Completed`, `Career Readiness`), `"Target Role"` alignment banner with `View Twin Profile` CTA, 2-col row (`Skill Distribution` bars + `Recommended Actions`), `Recent Assessment Results` filterable table (`All`, `Technical`, `Interview`); Right 4 cols = `Career Readiness` circular ring gauge, `Skill Growth` 6-week bar chart, `Recent Achievements`. | Assessment category filter pills, clickable KPI/action cards, responsive sidebar drawer. |
| 5 | **My Digital Twin** | App Shell workspace: Top profile banner (avatar, verified badge, role, skill/project/cert counts, `86/100` score ring); 2-col row (`Skill Radar & Competency Graph` with `Radar`/`Growth` toggle + `Technical Skill Categories` 6-domain bars); full-width `Evidence-Backed Skills` table (`Skill`, `Competency Level`, `Supporting Project`, `Assessment Evidence`, `Verification Status` + filter); bottom 2-col row (`Project Portfolio & Certifications` + `Digital Twin Activity` feed). | Radar vs. Growth chart toggle, evidence filter, clickable artifact cards, shareable public link. |
| 6 | **Coding Arena** | App Shell + 3-column IDE workspace (`overflow-hidden` desktop height): Left pane = Problem selector (`Problem 2 of 4`), difficulty chip, problem description, requirements, input/output example, constraints; Center pane = Language selector (`TypeScript` etc.), timer (`22:15`), JetBrains Mono code editor (Monaco Editor), auto-save indicator, `Run Code` & `Submit Solution` pills; Right pane = collapsible `4/4 Passed` test panel, `Code Quality Score`, `Time`/`Space` complexity cards, individual `Test Cases`, `AI Twin Feedback`. | Language switching, Monaco editing, sandboxed Run & Submit, collapsible output panel. |
| 7 | **AI Interview** | App Shell workspace: Top configuration bar (`Target Role`, `Difficulty`, `Duration`, `Category`, `Configure` button); Left 8 cols = Interviewer header (`Aria — AI Principal Architect`, `Live` pill, `Question X of Y`, timer, `End Interview` button), `Current Prompt` card, interactive voice mic & animated waveform (`wavePulse`) bar, `Live Transcription` log; Right 4 cols = `Evaluation Summary` (`88/100` score ring, `"Strong Hire Signal"`, `Technical Accuracy` / `Communication` / `Problem-Solving` bars, `Strengths`, `Areas of Improvement`, `Recommended Next Steps`). | Interview config modal, mic pause/resume toggle, text/voice response submission, live rubric updates. |
| 8 | **Skill Analytics** | App Shell workspace: Header (`Skill Analytics`, subtitle, `Export Report` button); Top 8/4 row (`Overall Skill Growth` SVG line/area chart with `Weekly`/`Monthly` toggle + `Assessment Performance` across `Coding Arena`, `AI Interview`, `Project Audits`); Middle 6/6 row (`Skill-wise Competency` horizontal bars + `Industry Benchmark Comparison` grouped bar chart `You` vs `Benchmark` P75); Bottom 6/6 (`Core Strengths` + `Growth Areas`); Footer 7/5 (`Historical Performance Log` + `AI Recommendations` with `Launch Recommended Drill` CTA). | Weekly/Monthly chart toggle, Export Report (CSV/PDF/JSON), drill launcher. |
| 9 | **Settings** | App Shell workspace: Header + segmented filter pills (`All`, `Profile & Account`, `Integrations`, `Preferences`); Masonry/2-col cards: `Personal Profile` (avatar upload/remove, Full Name, Target Role, Bio, `Save Profile`), `Account Settings` (Email, Password update, 2FA toggle), `Connected GitHub Account` (`Synced`, repo count, `Disconnect` / `Resync Now`), `Resume Management` (current PDF download & `Upload New`), `Notifications` switches, `Privacy Settings` (`Public Twin Profile` toggle + copyable `capabl.ai/twin/<handle>` link), `Appearance` (Obsidian Dark Mode + Accent selector). | Category filter tabs, form saves, interactive toggles, GitHub resync/disconnect, resume replacement, profile URL copy. |
| 10 | **Career Roadmap** | App Shell workspace: Top 8/4 row (`Career Roadmap` summary card with `Target Job Role` dropdown, `Estimated Timeline`, `Milestones`, `Weekly Pace` + `Readiness Score` ring card); Bottom 4/8 row: Left = `Skill Gap Analysis` (`All`, `Missing`, `Acquired` filter tabs + Current vs Target progress bars); Right = `Interactive Milestone Timeline` with `Overall Progress` bar and expandable week-by-week milestone accordions (`Completed`, `In Progress`, `Upcoming`) containing interactive task checkboxes and recommended workshop/lab chips. | Role selector recalculation, skill gap filter pills, accordion expand/collapse, persistent task checkboxes. |

---
*Documented: 2026-12-05 from Google Stitch `DESIGN.md`, `designImage.jpg`, and all 10 `code.html`/`screen.png` files.*
