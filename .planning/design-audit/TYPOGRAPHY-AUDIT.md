# CAPABL Typography, Readability & Text Artifact Audit

**Phase:** 0 — Visual Redesign Audit & Planning
**Files Inspected:** [layout.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/layout.tsx), [globals.css](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/globals.css), [button.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/ui/button.tsx), [CodingArenaWorkspace.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/arena/CodingArenaWorkspace.tsx), [CodingArenaDiscovery.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/arena/CodingArenaDiscovery.tsx), all `src/components/**/*.tsx`, and live PostgreSQL `Problem` (`1,460` rows) & `AssessmentChallenge` (`12` rows) tables.

---

## 1. Current Font Stack & Configuration

Configured in [layout.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/layout.tsx) and [globals.css](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/globals.css):
- **Body (`--font-sans`):** `Inter` — loaded weights `400`, `500`, `600`. Features `"cv02", "cv03", "cv04", "cv11"` applied on `body`.
- **Display (`--font-display`, `--font-heading`):** `Manrope` — loaded weights `500`, `600`, `700`.
- **Mono (`--font-mono`):** `JetBrains Mono` — loaded weights `400`, `500`.

### Gaps in Font Loading & Hierarchy
1. **Missing light/extrabold contrast range on Display:** `Manrope` stops at `700` and lacks `800` for high-impact marketing statements, while `Inter` stops at `600` (causing any `font-bold` / `700` Tailwind utility on `font-sans` to synthetically bold or fall back).
2. **Inconsistent Page Heading (`h1`) Scale:**
   - [DashboardOverview.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/dashboard/DashboardOverview.tsx#L113): `h1` uses `text-3xl` (`30px`).
   - [CodingArenaDiscovery.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/arena/CodingArenaDiscovery.tsx#L351): `h1` uses `text-3xl` (`30px`).
   - [DigitalTwinProfileView.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/twin/DigitalTwinProfileView.tsx#L142), [InterviewWorkspace.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/interview/InterviewWorkspace.tsx#L493), [CareerRoadmapView.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/roadmap/CareerRoadmapView.tsx#L256): `h1` drops to `text-2xl` (`24px`).
   - [CodingArenaWorkspace.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/arena/CodingArenaWorkspace.tsx#L1223): problem `h1` is `text-xl` (`20px`).
3. **Sub-minimum Micro-Typography (`10px`–`11px` Overuse):** Over **120+ occurrences** of `text-[10px]` and `text-[11px]` across cards, chips, onboarding tags, table headers, and metadata strips force users to read dense technical prose at sub-`12px` sizes.
4. **Inconsistent Line Heights & Tracking:** Many kickers mix `tracking-[0.06em]`, `tracking-[0.08em]`, and `tracking-[0.12em]`, while section headings often omit explicit `leading-*`, letting tight display tracking collide across 2-line titles on mobile.

---

## 2. Contrast & Readability Audit (Measured WCAG 2.1 Ratios)

Computed exact contrast ratios across CAPABL's four background tokens:

| Foreground Token | `#0B0B0B` (Canvas) | `#111111` (Sidebar) | `#171717` (Card) | `#1D1D1D` (Surface 2) | WCAG AA Status (`>= 4.5:1`) |
|---|---|---|---|---|---|
| `#F5F3EE` (Primary) | `17.75:1` | `17.03:1` | `16.17:1` | `15.20:1` | Pass (AAA) |
| `#C6B99F` (Champagne) | `10.16:1` | `9.75:1` | `9.26:1` | `8.70:1` | Pass (AAA) |
| `#999999` (Secondary) | `6.91:1` | `6.63:1` | `6.29:1` | `5.92:1` | Pass (AA) |
| `#91A58C` (Success) | `7.47:1` | `7.16:1` | `6.80:1` | `6.39:1` | Pass (AA) |
| `#C6A56B` (Warning) | `8.43:1` | `8.09:1` | `7.68:1` | `7.22:1` | Pass (AA) |
| `#C77D75` (Danger) | `6.20:1` | `5.95:1` | `5.65:1` | `5.31:1` | Pass (AA) |
| **`#707070` (Muted)** | **`3.97:1`** | **`3.81:1`** | **`3.62:1`** | **`3.40:1`** | **FAILS AA everywhere** |

**Critical Finding:** `--color-text-muted` (`#707070`) is frequently paired with tiny `10px–12px` labels, timestamps, placeholders, form hints, and table headers on `#171717` (`3.62:1`) and `#1D1D1D` (`3.40:1`). Lifting muted text to `#8E8C86` (`~5.1:1` on `#171717`, `~4.75:1` on `#1D1D1D`) immediately resolves dozens of WCAG AA failures without altering the monochrome aesthetic.

---

## 3. Coding Arena Formatting & Suspicious Token Investigation (`%sa%` & Raw Markup)

A full scan across `src/`, `scripts/`, `prisma/`, and all `1,460` live PostgreSQL `Problem` records plus `12` `AssessmentChallenge` records was executed:

1. **Literal `%sa%` check:** Zero literal `%sa%` strings exist in source files or in current `Problem` / `AssessmentChallenge` database rows (`pctSa: 0`). However, the **exact formatting class causing gibberish tokens** (`%...%`, `$...$`, LaTeX commands, and raw Markdown) is widespread across ingested statements because [CodingArenaWorkspace.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/arena/CodingArenaWorkspace.tsx#L1231-L1308) renders `{dsaProblem.description}`, `{dsaProblem.inputFormat}`, `{dsaProblem.outputFormat}`, and `{dsaProblem.constraintsText}` as **unparsed plain strings** inside `whitespace-pre-wrap`.
2. **Observed Statement Artifacts in PostgreSQL (`1,460` Problems):**
   - **`231` problems (`$...$` raw LaTeX delimiters)** and **`227` problems (raw LaTeX commands like `\le`, `\ge`, `\times`, `\sum`, `\limits`)**: e.g., `cf-1492-b-card-deck` prints literal `$\sum\limits_{i = 1}^{n}{...}$`; `cf-1184-c1-heidi-and-the-turing-test-easy` prints literal `$n$ ($2 \le n \le 10$)`; `cf-1626-b-minor-reduction` prints `$1 \le t \le 10^4$`.
   - **`10` legacy Codeforces problems (`%lld` / `%I64d` printf specifiers)** + **`1` MBPP problem (`ncr%p`)**: e.g., `cf-318-b-strings-of-power` through `cf-339-b-xenia-and-ringroad` print raw C++ stdin boilerplate (`%lld specifier ... %I64d specifier`).
   - **`49` Exercism problems (raw Markdown syntax)**: e.g., `exercism-acronym`, `exercism-alphametics` render literal `# Instructions`, `**complex number**`, and reference-style links `[Alphametics][alphametics]` without resolving link definitions or formatting headings/code blocks.
   - **Untranslated non-ASCII AtCoder metadata titles**: e.g., `meta-atcoder-abc001-3` (`C. 風力観測`), `meta-atcoder-abc002-1` (`A. 正直者`).
3. **Root UX Cause:** Lack of a shared `ProblemStatementRenderer` (Markdown + inline KaTeX math normalization + C++ `%lld`/`%I64d` note cleanup + reference-link resolution) paired with readable `15px / 1.7` prose line-height and distinct `font-mono` constraint chips.

---

## 4. Recommended Typography System

| Role | Font Family | Size / Line-Height | Weight & Tracking | Usage |
|---|---|---|---|---|
| **Marketing Hero Display** | `Manrope` | `clamp(2.25rem, 4vw, 3.75rem)` / `1.06` | `700`, `-0.03em` | `/` & `/about-project` H1 only |
| **Workspace Page H1** | `Manrope` | `28px` (`1.75rem`) / `34px` (`1.2`) | `600`, `-0.025em` | Standardized across ALL 8 workspace routes |
| **Section / Card Title (H2)** | `Manrope` | `18px–20px` / `26px` | `600`, `-0.015em` | Card headers & split-view titles |
| **Subsection / Item Title (H3)** | `Manrope` | `15px–16px` / `22px` | `600`, `-0.01em` | Problem rows, milestone headers, cards |
| **Body Prose (Statements & AI)** | `Inter` | `15px` / `25px` (`1.67`) | `400`, `0` | Problem statements, interview turns, roadmaps |
| **UI Body & Controls** | `Inter` | `14px` / `20px` | `400–500` | Inputs, descriptions, tables, buttons |
| **Micro Kicker (Floor = `11px`)** | `Inter` / `JetBrains Mono` | `11px` / `16px` (strictly retire `10px`) | `500–600`, `0.08em`, uppercase | Overlines & eyebrow badges |
| **Code & Numeric Data** | `JetBrains Mono` | `13px` / `20px` | `400–500`, `tabular-nums` | Editor, complexity chips, test I/O, KPIs |

**Actionable Fix Summary:**
1. Add `400–800` weights for `Manrope` and `400–700` for `Inter` in `layout.tsx`.
2. Replace `#707070` with WCAG-compliant `#8E8C86` (`>= 4.75:1` across all dark surfaces).
3. Enforce a `11px` floor (eliminate `text-[10px]`) and unify workspace `h1` sizes.
4. Build a dedicated Markdown + KaTeX math statement renderer for Coding Arena so `$...$`, `\le`, `%lld` artifacts, and `# Instructions` render as crisp editorial typography.
