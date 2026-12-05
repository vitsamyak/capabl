<!-- GSD:project-start source:PROJECT.md -->

## Project

**CAPABL**

**Capabl** is an AI-powered Professional Digital Twin platform that constructs an evidence-backed, continuously updated representation of a user's professional capabilities. Rather than relying on self-reported resume bullet points, Capabl synthesizes real engineering artifacts—resumes, GitHub repositories, project portfolios, certificates, practical coding assessments, workplace task simulations, and AI-led technical interviews—into a unified, verifiable Digital Twin profile with role-readiness scoring, skill gap analysis, and a personalized learning roadmap.

**Core Value:** Transform unverified potential into measurable, artifact-linked proof of engineering and professional capability.

### Constraints

- **Tech Stack:** Next.js (App Router), React, TypeScript, Tailwind CSS, Framer Motion, shadcn/ui, React Bits, Node.js, PostgreSQL, Prisma, Gemini API, Recharts, Monaco Editor.
- **Visual Fidelity:** Preserve the Google Stitch 10-page layouts, typography (`Manrope`, `Inter`, `JetBrains Mono`), 12-column grid, and 240px collapsible sidebar while enforcing the revised Luxury Editorial Enterprise system (`.planning/research/DESIGN.md`: `#0B0B0B`/`#171717`/`#292929` charcoal surfaces + `#C6B99F` warm champagne accent).
- **Security & Privacy:** OAuth tokens and resume PII must be encrypted/protected; AI evaluation prompts must sanitize untrusted resume/repo input against prompt injection; coding execution must be strictly sandboxed.
- **Truthfulness:** Distinguish verified implemented behavior from planned mocks at every phase; never claim AI-generated scores are formal accreditations.

<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->

## Technology Stack

## Recommended Stack

### Core Technologies

| Technology | Planned Version | Purpose | Why Recommended |
|------------|-----------------|---------|-----------------|
| Next.js (App Router) | 15.x / latest LTS | Full-stack React framework, routing, Server Actions & API routes | Unified SSR/CSR for SEO landing page + authenticated interactive app shell |
| React | 19.x | Component UI runtime | Paired with Next.js App Router and modern concurrent transitions |
| TypeScript | 5.x (strict) | End-to-end type safety | Shared schemas across Prisma models, API payloads, Gemini JSON outputs, and UI |
| Tailwind CSS | 3.4+ / 4.x | Utility-first styling matching Google Stitch design tokens | Stitch HTML designs are authored in Tailwind with custom semantic surface/accent tokens |
| Node.js | `v26.12.1` (verified locally) | Server runtime & CLI tooling | Verified present (`v26.12.1`, npm `11.20.0`) |
| PostgreSQL | 16.x | Primary relational database (with optional `pgvector` for semantic matching) | Strong relational integrity for users, skills, evidence links, attempts, and roadmap milestones |
| Prisma ORM | 6.x | Type-safe schema, migrations, and query client | Clean modeling of Digital Twin versions, skill edges, and audit logs |
| Gemini API (`@google/genai`) | Latest official SDK | Skill extraction, resume parsing synthesis, interview simulation, code/task rubric grading, roadmap generation | Native structured JSON outputs, multimodal document parsing, and low-latency streaming |

### UI, Visualization & Assessment Libraries

| Library | Purpose | When to Use |
|---------|---------|-------------|
| `shadcn/ui` (Radix + Tailwind) | Accessible headless primitives (Dialog, Tabs, Switch, Select, Tooltip, Sheet) | Core app shell, Settings toggles, Onboarding steps, modals |
| React Bits (`@react-bits`) | Animated text, interactive cards, subtle backgrounds | Landing hero accents, metric animations, spotlight cards (used sparingly per guide) |
| Framer Motion (`motion`) | Declarative micro-interactions, staggered card entrances, layout transitions | Staggered dashboard cards (`fadeSlideUp`), milestone accordion reveals, step transitions |
| Recharts | Responsive SVG charts (RadarChart, AreaChart, BarChart) | My Digital Twin Skill Radar, Skill Analytics Growth Trend & Industry Benchmark comparison |
| Monaco Editor (`@monaco-editor/react`) | In-browser VS Code-grade code editor | Coding Arena multi-language editor (`TypeScript`, `Python`, `Go`, etc.) |
| `lucide-react` / Material Symbols | Iconography | Stitch designs use Material Symbols Outlined (`20px`/`24px`) or mapped crisp Lucide equivalents |

### Supporting & Integration Libraries (Planned)

| Library / Service | Purpose | Phase |
|-------------------|---------|-------|
| NextAuth / Auth.js (v5) or Supabase Auth | Email/password + Google OAuth + GitHub OAuth session management | Phase 1 |
| `zod` | Runtime schema validation for API inputs & Gemini structured outputs | Phase 1 |
| `pdf-parse` / `mammoth` or Gemini multimodal | Resume PDF/DOCX text extraction | Phase 2 |
| GitHub REST/GraphQL API (`@octokit/rest`) | Authenticated repository, language, and commit telemetry sync | Phase 2 |
| Sandboxed Code Runner (Judge0 / Piston / isolated container / WebAssembly worker) | Safe execution of untrusted candidate submissions against test suites | Phase 4 |
| Vitest + Playwright | Unit/integration tests and end-to-end UI verification | Phase 1+ |

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Prisma + PostgreSQL | Drizzle ORM | If raw SQL edge-runtime bundle size becomes a bottleneck |
| Judge0 / Isolated Container Runner | Client-side Pyodide / WebContainer | Use client-side WASM for zero-backend JS/TS/Python prototyping; require server/container isolation for multi-language grading integrity |
| Auth.js (NextAuth) with Prisma adapter | Clerk / Supabase Auth | Use Supabase Auth if leveraging existing Supabase project MCP; keep Prisma `User` ownership clean |

## What NOT to Use

- **No `eval()` / `vm.runInNewContext()` in Next.js API routes** for user-submitted Coding Arena solutions (severe RCE vulnerability).
- **No unvalidated LLM prose parsing** — always enforce Zod + Gemini structured JSON schemas for skill extraction and grading rubrics.
- **No excessive competing animation libraries** — standardize on Framer Motion + targeted React Bits components; avoid heavy 3D WebGL bundles on analytical dashboard pages.

<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.agents/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-fast` for a trivial task inline, with no subagents and no PLAN.md
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->

<!-- CAPABL:governance-start -->

## CAPABL Governance: Tooling Roles, Maintenance, Session Recovery & Gravitas

### Brand & Truthfulness Rules
- **Product Name:** **CAPABL** | **Tagline:** *Turn Potential Into Proof.*
- Never reintroduce legacy archive naming in new code, UI, or docs.
- Never modify or delete `design.zip` or `designImage.jpg`.
- Never claim AI-generated assessments, Twin scores, or badges are formally accredited certifications.
- Always distinguish verified implemented functionality from planned or mocked behavior.

### Tooling Roles
- **GSD (`.planning/`):** Primary source of truth for project memory, requirements, roadmap, phase plans, research, and progress tracking.
- **Gravitas:** Per-task execution contracts (`.gravitas/sessions/<task-id>/contract.json`), `allowed_write_scope`, critical acceptance criteria, build/test verification (`VERDICT: PASS` / `FAIL`). Never maintain a second competing roadmap or backlog in Gravitas; sync all outcomes back to GSD.
- **Google Stitch (`.planning/research/DESIGN.md` & `design.zip`):** Primary visual source of truth across all 10 pages.
- **React Bits (`@react-bits` via `shadcn` MCP):** Reusable animated UI components (registered per-project in `components.json`).
- **MotionSites (MCP):** Supplementary UI/motion inspiration aligned with the Stitch dark obsidian system.
- **Antigravity:** Main implementation environment.

### Continuous GSD Maintenance (Mandatory After Every Meaningful Session)
1. Update `.planning/STATE.md` (position, metrics, recent decisions, blockers, next recommended action).
2. Record completed and pending tasks (`PLAN.md` / `SUMMARY.md`).
3. Update `.planning/ROADMAP.md` when phase status or scope changes.
4. Update `.planning/REQUIREMENTS.md` traceability & checkboxes when requirements change or complete.
5. Record architectural decisions in `.planning/PROJECT.md` (never overwrite history silently).
6. Record dependencies, configuration changes, bugs, unresolved issues, and actual verification results.

### Session Recovery Protocol (Mandatory Start of Every Session)
1. Read `GEMINI.md`.
2. Read `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, and `.planning/STATE.md`.
3. Review the active phase's `PLAN.md` and `VALIDATION.md`.
4. Inspect the actual codebase on disk to verify documented progress—never assume prior completion without checking.
5. Resume strictly from the documented next action in `STATE.md`.

<!-- CAPABL:governance-end -->
