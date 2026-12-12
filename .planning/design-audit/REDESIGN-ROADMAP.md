# CAPABL Visual Redesign Roadmap & Unified Design Direction

**Phase:** 0 — Audit & Planning Complete (Awaiting Approval Before Implementation)
**Brand:** CAPABL — *Turn Potential Into Proof.*

---

## 1. Unified Design Direction: Editorial Intelligence & Precision Developer Craft

**Aesthetic Synthesis:** *Premium AI SaaS + Cinematic Editorial + Interactive Developer Experience.*

Rather than looking like a repetitive monochrome wireframe or a noisy neon AI template, the redesigned CAPABL balances three disciplined layers:

1. **Architectural Dark Materiality (Not Flat Boxes):**
   - Retain the signature Obsidian (`#0B0B0B`) + Charcoal (`#111111`, `#171717`, `#1D1D1D`) + Warm Ivory (`#F5F3EE`) + Champagne Gold (`#C6B99F`) identity.
   - Replace uniform 2D borders with subtle **surface hierarchy**: top specular edge highlights (`rgba(245,243,238,0.06)`), focused **Champagne `SpotlightCard` illumination** on interactive KPI/problem/recommendation tiles, crisp hairline grids, and subtle ambient depth on hero/auth canvases.
   - Lift muted ink from `#707070` (`3.40–3.97:1`) to **`#8E8C86` (`>= 4.75:1` WCAG AA)** across every card and table.
2. **Editorial & Technical Typographic Precision:**
   - **Display (`Manrope` 500–800):** Sharp editorial hierarchy (`clamp` marketing hero -> uniform `28px` workspace H1 -> `18px–20px` section titles).
   - **Prose (`Inter` 400–700):** `15px / 1.67` comfortable reading cadence for problem statements and AI evaluations; eliminate sub-`11px` labels.
   - **Technical (`JetBrains Mono` 400–500 + KaTeX/Markdown statement renderer):** Parse raw `$...$` LaTeX math, `\le`/`\sum`/`\times` commands, `# Instructions` Markdown, and strip `%lld`/`%I64d` C++ artifacts cleanly inside Coding Arena without altering database truth.
3. **Purposeful, Tactile Interaction (One Unified Motion Engine):**
   - Consolidate on `motion/react` (`^12.43.0`) under a root `<MotionConfig reducedMotion="user">` wrapper, removing unused `framer-motion` (`^15.0.1`) and single-use `gsap` (`^3.15.1` via `AnimatedContent.tsx`).
   - Add usable continuity: shared `layoutId` sidebar & tab pills, `<AnimatePresence>` accordions/modals/step transitions, interactive SVG rings & formatted chart tooltips, and `SpringCheck` task completion on Career Roadmap—while strictly shielding the Coding Arena Monaco editor from mouse-listener overhead.
4. **Authentic Brand & Ecosystem Iconography:**
   - Standardize `lucide-react` at uniform `strokeWidth={1.6}` across interface controls.
   - Add centralized official SVG paths (`BrandIcons.tsx` via Simple Icons / official brand marks) for Google, GitHub, TypeScript, Python, Go, PostgreSQL, Prisma, Docker, and Gemini alongside `CapablLogo`.

---

## 2. Recommended Phased Execution Order

### Phase 1 — Foundation: Tokens, Typography, Primitives, Motion & Icons
- **Scope:**
  - Clean `package.json`: remove unused `framer-motion` & replace GSAP `AnimatedContent` with `motion/react`; add `@base-ui/react` Dialog/Tabs polish + Markdown/KaTeX renderer (`react-markdown`, `remark-math`, `rehype-katex`, `katex`) for Coding Arena statements.
  - Update [layout.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/layout.tsx) font weights (`Manrope` 500–800, `Inter` 400–700) and route-level `metadata` titles (`%s — CAPABL`) across all workspace/auth/onboarding pages.
  - Update [globals.css](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/globals.css): raise muted text token to `#8E8C86`, add `@media (prefers-reduced-motion: reduce)` fallbacks, refine scrollbars & architectural hairline utilities.
  - Build core primitives in `src/components/ui/`: `Card` (default, elevated, interactive `SpotlightCard`, featured `BorderGlow`), `Badge`, `Tabs` (sliding `layoutId` pill), `Dialog` (focus-trapped `@base-ui/react` modal), `DataTable`, `Skeleton`, `EmptyState`, and `MotionProvider` (`<MotionConfig reducedMotion="user">`).
  - Create `src/lib/motion/tokens.ts`, `src/components/brand/BrandIcons.tsx` (official Simple Icons SVGs for Google, GitHub, TypeScript, Python, Go, etc.), and unify `lucide-react` `strokeWidth={1.6}`.
  - Upgrade [Sidebar.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/layout/Sidebar.tsx), [TopBar.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/layout/TopBar.tsx) (`Cmd+K` quick launcher + `Escape` dismissal), and [DemoModeBanner.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/layout/DemoModeBanner.tsx) modal.

### Phase 2 — Public Marketing, Overview & Entry Flows (`/`, `/about-project`, `/auth`, `/onboarding`, `/twin/[handle]`)
- **Scope:**
  - **Landing (`/`):** Subtle `CursorGrid` + `ShinyText` eyebrow + `SpotlightCard` problem/workflow/feature bento + subtle desktop hero Twin parallax (`useScroll`/`useTransform`) + animated sample evidence preview.
  - **Project Overview (`/about-project`):** Fix `md`/`xl` tablet nav consistency gap (`1024px–1279px`), split static sections into Server Components + compact client islands, add sticky dual-pane `"Before CAPABL vs Unified Digital Twin"` & `LogoLoop` ecosystem strip with Simple Icons.
  - **Auth (`/auth`, `/auth/reset`):** Replace `>G<` Google button letter with official Google SVG, refine right-rail Twin card with `DotGrid` + `SpotlightCard` polish.
  - **Onboarding (`/onboarding`):** Directional step slide transitions (`AnimatePresence`), refined skill chips (`SpringCheck`), polished resume dropzone and GitHub connect card.
  - **Public Shared Twin (`/twin/[handle]`):** Editorial header polish, verified skill cards, and cohesive print/share styling.

### Phase 3 — Core Intelligence Dashboards & Charts (`/dashboard`, `/twin`, `/analytics`)
- **Scope:**
  - Lazy-load Recharts wrappers (`SkillRadarChart`, `SkillGrowthChart`, `AnalyticsCharts`) via `next/dynamic` with layout-matched skeletons.
  - Upgrade chart tooltip components (formatted KPI cards, `tabular-nums`, accessible axis contrast `#8E8C86`), animate `ReadinessRing` SVG arc draw, stagger KPI bento tiles with subtle `SpotlightCard` edges, and upgrade evidence tables to responsive `DataTable`.

### Phase 4 — Interactive Practice & AI Suites (`/arena`, `/assessments`, `/interview`, `/roadmap`, `/settings`)
- **Scope:**
  - **Coding Arena Discovery (`/arena`):** Segmented `Tabs` (`layoutId`), `SpotlightCard` on Top Recommended Picks & Daily Challenge, `CountUp` progress metrics, language/platform Simple Icons (`Python`, `TypeScript`, `Go`).
  - **Coding Arena IDE (`/arena?problem=...`):** Build & integrate `ProblemStatementRenderer` (Markdown + KaTeX math + code blocks + `%lld`/`%I64d` cleanup + reference link resolution) while **splitting `CodingArenaWorkspace.tsx` into memoized sub-panes** and keeping zero heavy effects near Monaco Editor!
  - **Skill Assessments (`/assessments`) & AI Interview (`/interview`):** Refined scenario cards, Aria active-listening voice waveform motion, structured evaluation scorecards.
  - **Learning Plan (`/roadmap`) & Settings (`/settings`):** Replace GSAP `AnimatedContent` with `motion/react`, upgrade milestone accordions (`AnimatePresence`) + `SpringCheck` checkboxes, migrate Settings 2FA modal to accessible `Dialog` & add official GitHub/Google branding.

### Phase 5 — Verification, Visual QA & Accessibility Sign-Off
- **Scope:**
  - Verify `npx tsc --noEmit`, `npm run lint`, `npm run test` (expanded unit/render tests for new primitives, statement math/Markdown rendering, `reducedMotion` compliance), and `npm run build`.
  - Inspect rendered screenshots/DOM across `1440px`, `1024px`, `768px`, and `390px` viewports plus reduced-motion & Monaco typing responsiveness checks.

---

## 3. Dependencies, Risks & Mitigations

| Risk / Constraint | Impact | Mitigation |
|---|---|---|
| **Monaco Editor Latency in `/arena`** | Mouse listeners / heavy parent re-renders cause keystroke lag | Never apply `SpotlightCard`, backdrop blur, or scroll triggers inside `CodingArenaWorkspace` editor pane; split & memoize editor pane cleanly. |
| **ReactBits pulling GSAP / WebGL** | Bloated JS bundle or ScrollTrigger conflicts | Audit every `@react-bits` component before import; adapt to CSS or `motion/react` whenever possible; install zero 3D WebGL shaders in workspace routes. |
| **DB Problem Statement Math Parsing Errors** | Broken KaTeX on malformed LaTeX throws client error | Wrap KaTeX/Markdown rendering in graceful inline error boundary (`strict: false`, `throwOnError: false`) falling back cleanly to normalized text. |
| **WCAG Contrast Regression** | Dark editorial accents turning unreadable | Tokenize `--color-text-muted: #8E8C86` (`>= 4.75:1`) and enforce minimum `11px` font size across all primitives. |
| **Auth / API / Business Logic Preservation** | Visual edits accidentally changing forms, cookies, or DB writes | Keep ALL `src/app/api/**`, `src/lib/**` business logic, Prisma models, and auth/2FA flows strictly untouched; pass identical callbacks & props into redesigned UI shells. |

---

## 4. Audit Summary Reference Index

1. [ROUTE-INVENTORY.md](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/.planning/design-audit/ROUTE-INVENTORY.md) — All `14` UI pages, `33` component modules, and `36` API endpoints mapped.
2. [TYPOGRAPHY-AUDIT.md](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/.planning/design-audit/TYPOGRAPHY-AUDIT.md) — Font weights, heading mismatches, WCAG contrast ratios (`#707070` failure), and `%sa%` / `$...$` LaTeX / Markdown / `%lld` statement formatting findings.
3. [VISUAL-AUDIT.md](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/.planning/design-audit/VISUAL-AUDIT.md) — Repetitive flat card pattern (`489` occurrences), missing primitives, modals/tables/charts audit, and Simple Icons + Lucide standardization.
4. [REACTBITS-INVENTORY.md](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/.planning/design-audit/REACTBITS-INVENTORY.md) — `@react-bits` registry audit (`1,294` items) and strict page-by-page accept/reject mapping.
5. [MOTION-INVENTORY.md](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/.planning/design-audit/MOTION-INVENTORY.md) — `motion` vs unused `framer-motion` vs `gsap`, utility vs decorative breakdown, and unified motion tokens.
6. [PERFORMANCE-AUDIT.md](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/.planning/design-audit/PERFORMANCE-AUDIT.md) — Bundle bloat, monolithic `1,000–2,070` line client files, Recharts lazy-loading, CLS, reduced-motion gaps, and keyboard/responsive fixes.
