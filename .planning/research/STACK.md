# Stack Research

**Domain:** AI-Powered Professional Digital Twin & Technical Assessment SaaS
**Researched:** 2026-12-05
**Confidence:** HIGH (aligned with stated preferred stack; exact package versions to be pinned at Phase 1 initialization)

## Recommended Stack

> **Note:** No dependencies are installed yet. This document defines the planned technology stack and integration boundaries for Phase 1+ implementation.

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

---
*Researched: 2026-12-05 | Status: Planned stack — zero packages installed yet*
