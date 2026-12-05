# CAPABL Design System & 10-Page Specification

**Brand:** CAPABL
**Tagline:** Turn Potential Into Proof.
**Visual Direction (Revised 2026-12-05):** Luxury Editorial Meets Professional Enterprise SaaS
**Structural Source of Truth:** Google Stitch 10-page layouts (`design.zip`), refined with monochromatic enterprise styling inspired by editorial SaaS & MotionSites research (`quantum-core`, `minimal-workflow-saas`, `peakline-redshift`, `editorial-eyewear`).

> **Design System Revision Note (2026-12-05):** Phase 1 initially adopted Google Stitch's `#4055FF` electric-cobalt + pill-CTA tokens. That palette was intentionally superseded before Phase 1 approval in favor of a mature, timeless, monochromatic dark charcoal + warm champagne (`#C6B99F`) system with restrained radii, zero neon glows, and editorial restraint. All 10 Google Stitch layouts, grids, navigation structures, and functional components remain intact.

---

## 1. Global Color System

| Role | Token | Hex | Usage |
|------|-------|-----|-------|
| **Background** | `--bg-canvas` | `#0B0B0B` | Main app & marketing canvas |
| **Sidebar** | `--bg-sidebar` | `#111111` | Persistent left navigation rail & utility header |
| **Primary Card** | `--bg-card` | `#171717` | Primary cards, KPI tiles, panels, modals |
| **Secondary Surface** | `--bg-surface-2` | `#1D1D1D` | Inputs, nested tiles, subtle hover states, tracks |
| **Borders** | `--border-subtle` | `#292929` | Crisp 1px structural borders & hairline dividers |
| **Primary Text** | `--text-primary` | `#F5F3EE` | Warm ivory headlines, active labels, metric values |
| **Secondary Text** | `--text-secondary` | `#999999` | Supporting descriptions, inactive nav, table headers |
| **Muted Text** | `--text-muted` | `#707070` | Timestamps, captions, disclaimers, placeholders |
| **Primary Accent** | `--accent-champagne` | `#C6B99F` | Used sparingly: primary CTA fill, active indicator, focused border, primary metric highlight |
| **Success** | `--status-success` | `#91A58C` | Verified evidence, positive deltas, healthy state |
| **Warning** | `--status-warning` | `#C6A56B` | Partial mastery, review needed, moderate caution |
| **Danger** | `--status-danger` | `#C77D75` | Destructive actions, errors, missing critical gaps |

**Color Discipline:** Strictly NO bright blue, cyan, purple, neon accents, drop-shadow glows, or flashy gradients.

---

## 2. Typography

- **Font Pairing:**
  - **Display & Headings / KPIs:** `Manrope` (`600`, `700`) — tight editorial tracking (`-0.02em` to `-0.025em`), generous vertical breathing room.
  - **UI Body, Controls, Tables:** `Inter` (`400`, `500`, `600`)
  - **Code & Technical Constraints:** `JetBrains Mono` (`400`, `500`) — Coding Arena & telemetry tags
  - **Iconography:** `Lucide` icons (`strokeWidth={1.5}` or `1.75` consistently; neutral `#999999` / `#F5F3EE` / `#C6B99F` — no colorful decorative icon boxes).
- **Type Scale:**
  - `headline-lg`: `36px–44px` (`700`, `-0.025em`) — `28px` on mobile
  - `headline-md`: `24px / 32px` (`600–700`, `-0.02em`)
  - `headline-sm`: `18px / 26px` (`600`, `-0.01em`)
  - `body-md`: `14px / 22px` (`400`) | `body-sm`: `13px / 18px` (`400`)
  - `label-sm`: `11px / 14px` (`500`, `0.08em`, uppercase editorial kickers in `#707070` / `#999999`)
- **Numeric Rule:** Apply `font-variant-numeric: tabular-nums` to all KPIs, percentages, timers, line numbers, and table columns.

---

## 3. Buttons, Cards, Progress Bars, Charts & Motion

### Button Hierarchy (Restrained Radii: `6px`–`8px` / `rounded-md`–`rounded-lg`, ZERO pill CTAs, ZERO neon glows)
- **Primary Button:** Warm ivory/champagne `#C6B99F` fill, `#0B0B0B` dark text, `font-medium` (`500`), `rounded-md` (`6px`–`8px`), subtle hover shift to `#D4C9B2` (`150ms ease`).
- **Secondary Button:** Transparent or `#1D1D1D` surface, `1px solid #292929` border, `#F5F3EE` text, subtle `#232323` hover fill and `#3A3A3A` border.
- **Tertiary Button:** Minimal text button (`#999999` → `#F5F3EE` on hover), no container or heavy border.
- **Destructive Action:** Subtle `#C77D75` text/border on `#1D1D1D` (or `rgba(199,125,117,0.12)` tint), never saturated red.

### Cards, Progress Bars & Charts
- **Cards:** `#171717` background, `1px solid #292929` border, restrained `rounded-lg` (`8px`–`12px`) corners, `1.5rem` (`24px`) generous padding, clean hierarchy without decorative gradients or heavy shadows.
- **Progress Bars & Rings:** Neutral `#292929` / `#1D1D1D` tracks with muted `#C6B99F` (champagne) or `#91A58C` (sage) fills.
- **Charts (Recharts / SVG):** Sophisticated muted palette (`#C6B99F` primary series, `#91A58C` benchmark/positive, `#707070` gridlines & baseline).
- **Inputs & Toggles:** `#111111` or `#1D1D1D` fill, `1px solid #292929` border, `rounded-md`, focus border `#C6B99F`. Toggles use `#292929` off / `#C6B99F` on with `#0B0B0B` knob.

### Motion Direction
- **Approved:** Smooth opacity fades, gentle `6px–10px` vertical slides (`Framer Motion` `cubic-bezier(0.22, 1, 0.36, 1)`), subtle staggered card entrances (`40ms` step), smooth progress width transitions, subtle border-color transitions (`150ms`).
- **Prohibited:** Neon/box-shadow glows, bouncing buttons, floating loops (`floatSlow` removed), pulsing rings (`pulseRing` removed), saturated gradients.
- **React Bits:** Used only when genuinely elevating restraint (e.g. subtle `BlurText` reveal on hero headline, no flashy effects).

---

## 4. All 10 Documented Pages (Consistent Visual Language)

All 10 pages preserve the Google Stitch layout geometry while applying the `#0B0B0B` / `#171717` / `#C6B99F` editorial enterprise system:

1. **Landing Page (`/`)** — Sticky `#0B0B0B` navbar, editorial split hero with `Manrope` headline (`BlurText`), champagne primary CTA (`Build Your Digital Twin`), secondary outlined CTA (`Explore Platform`), quiet `#171717` Digital Twin summary card, 4-step workflow grid (`01`–`04`), 5-card Platform Capabilities grid, Live Verified Profile Preview with explicit non-accreditation disclaimer, bottom CTA card, and 4-column footer.
2. **Authentication (`/auth`)** — Split 50/50 `#0B0B0B` / `#111111` layout; left column holds **CAPABL** mark, segmented `Sign In` / `Create Account` / `Forgot Password` switcher (`#171717` container, `#C6B99F` active tab with `#0B0B0B` text), Google OAuth button, and email/password inputs; right column showcases quiet `#171717` Twin verification card.
3. **Onboarding (`/onboarding`)** — Focused `#0B0B0B` wizard header (`Step X of 8`, `Save & Exit`), `#292929` progress track with `#C6B99F` bar, restrained skill selection chips, PDF/DOCX dropzone, GitHub sync card, and `Back` / `Continue` buttons.
4. **Main Dashboard (`/dashboard`)** — Shared `AppShell` (`#111111` 240px collapsible sidebar, `64px` top bar) with 8/4 grid of `#171717` KPI tiles, target role alignment bar, skill distribution, recommended actions, assessment table, and right-rail readiness ring (`#C6B99F`).
5. **My Digital Twin (`/twin`)** — Profile header + overall score ring, muted Recharts Skill Radar (`#C6B99F` vs `#707070` benchmark), 6 domain progress bars, Evidence-Backed Skills ledger (`#91A58C` verified pills), Portfolio & Activity feed.
6. **Coding Arena (`/arena`)** — 3-pane `#0B0B0B`/`#171717` IDE split with `JetBrains Mono` Monaco Editor, champagne `Submit Solution` CTA, neutral `Run Code` secondary button, and `#91A58C` test-case passes.
7. **AI Interview (`/interview`)** — Top config bar, `"Aria"` prompt panel, muted `#C6B99F` waveform bars, live transcription, and right-rail Evaluation Summary telemetry.
8. **Skill Analytics (`/analytics`)** — Weekly/Monthly Recharts growth curve (`#C6B99F`), Assessment Performance cards, P75 Industry Benchmark comparison (`#C6B99F` vs `#4A4A4A`), Strengths (`#91A58C`) / Growth Areas (`#C6A56B`), and Export Report button.
9. **Settings (`/settings`)** — Segmented category tabs (`All`, `Profile & Account`, `Integrations`, `Preferences`), `#171717` masonry cards (`Personal Profile`, `Account Settings`, `Connected GitHub Account`, `Resume Management`, `Notifications`, `Privacy Settings`, `Appearance`) with `#C6B99F` active toggles and `#292929` borders.
10. **Career Roadmap (`/roadmap`)** — Target role dropdown, timeline/pace KPIs, Readiness ring, Skill Gap Analysis (`All`/`Missing`/`Acquired`), and expandable milestone accordions with `#C6B99F` task checkboxes.

---
*Revised: 2026-12-05 — Luxury Editorial Meets Professional Enterprise SaaS.*
