---
phase: "4"
slug: "coding-arena-workplace-task-simulations"
status: draft
shadcn_initialized: true
preset: "capabl-editorial-enterprise"
created: "2026-12-05"
---

# Phase 4 — UI Design Contract

> Visual & interaction contract for `/arena` (3-pane Coding Arena) and `/assessments` (Skill Assessment & Workplace Task Simulations Hub) under `.planning/research/DESIGN.md`.

---

## Visual Tokens & Libraries

| Property | Value |
|----------|-------|
| Surfaces & Borders | `#0B0B0B` canvas, `#111111` sidebar/editor frame, `#171717` cards, `#1D1D1D` secondary controls, `#292929` borders |
| Text & Semantic Accents | `#F5F3EE` ivory, `#999999` secondary, `#707070` muted, `#C6B99F` champagne CTA/active, `#91A58C` test passes, `#C6A56B` warnings/partial, `#C77D75` failures |
| IDE & Motion | `@monaco-editor/react` (dark obsidian theme, `JetBrains Mono`), `motion/react` subtle transitions, `CountUp` numeric telemetry, `lucide-react` (`strokeWidth={1.6}`) |
| Strict Color Guardrail | **Zero** bright blue (`#4055FF`), neon glows, floating animations, or pill CTAs |

---

## Screen 1: Coding Arena (`/arena`) — Stitch 3-Pane IDE Layout

Mounted inside shared `AppShell` (`240px`/`72px` sidebar, `64px` top bar), preserving `stitch_skilltwin_digital_twin_platform/skilltwin_coding_arena/code.html` geometry:
1. **Left Pane (`lg:col-span-4`) — Problem Brief:**
   - Toolbar: `Problem X of Y`, difficulty pill (`Medium` `#C6A56B`, `Hard` `#C77D75`), previous/next navigation buttons, plus quick problem selector dropdown.
   - Scrollable body: Problem title (`Manrope`), narrative description, `Requirements` list (`JetBrains Mono` inline code), `Example` input/output block (`#0B0B0B` surface), `Constraints` chips.
2. **Center Pane (`lg:col-span-5`) — Monaco Code Editor:**
   - Toolbar: Language dropdown (`TypeScript`, `JavaScript`, `Python`, `Go`), session elapsed timer (`tabular-nums` in `#1D1D1D` border `#292929` chip).
   - Monaco Editor (`@monaco-editor/react`): dark `#0B0B0B` editor background, `JetBrains Mono` font, automatic local draft persistence indicator (`Auto-saved`).
   - Action Footer: `Reset Starter` tertiary button, `Run Code` (`Button variant="secondary"`), `Submit Solution` (`Button variant="default"` champagne `#C6B99F`).
3. **Right Pane (`lg:col-span-3`) — Execution & AI Review Output:**
   - Collapsible header: status dot (`#91A58C` all passed / `#C77D75` failed / `#C6B99F` running) + `X/Y Passed` readout.
   - `Code Quality Score` card (`0–100` `ProgressBar` + `Time` & `Space` complexity tiles in `JetBrains Mono`).
   - `Test Cases` list showing per-case name, expected vs actual / runtime ms on failure, and `CheckCircle2` (`#91A58C`) or `XCircle` (`#C77D75`).
   - `AI Twin Feedback` card displaying structured feedback, explicit evaluation mode (`Gemini` vs `Deterministic Heuristic` when key unset), and non-accreditation notice.

---

## Screen 2: Skill Assessment & Workplace Simulations (`/assessments`)

1. **Header & Performance Strip:** Title (`Skill Assessments`), subtitle, segmented tabs (`All`, `Coding Challenges`, `Workplace Simulations`, `History`), and 3 KPI tiles (`Completed Runs`, `Average Score`, `Verified Passes`) powered by `CountUp`.
2. **Coding Challenges Grid:** Cards showing title, difficulty, domain tag, last user attempt score/status, and `Open in Arena` CTA -> `/arena?challenge=<slug>`.
3. **Workplace Task Simulations Workspace:**
   - Scenario cards (`System Architecture`, `Production Debugging`, `Engineering RFC / Review`) + active split workspace when a scenario is selected.
   - Left column: Scenario context, system constraints, and grading rubric criteria (`Architecture Clarity`, `Trade-off Analysis`, `Reliability & Risk Mitigation`, `Execution Plan`).
   - Right column: Structured engineering response inputs (or multi-section memo textarea) + `Submit Simulation` primary button (`#C6B99F`), displaying persisted rubric breakdown + strengths/improvements upon grading.
4. **Assessment History Table:** Filterable past `Submission` records showing `Challenge`, `Type` (`Coding` / `Workplace`), `Result` (`passedCount/totalCount` or rubric score), `Status`, and expandable feedback modal/drawer.
