# Architecture Research

**Domain:** AI-Powered Professional Digital Twin Platform (**CAPABL**)
**Researched:** 2026-12-05
**Confidence:** HIGH (planned architecture grounded in stated preferred stack and 10 reference screens)

## Standard Architecture

### System Overview

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        Client Layer (Next.js App Router)                   │
├────────────────────────────────────────────────────────────────────────────┤
│  Public Routes               │  Authenticated Workspace (Collapsible Rail)   │
│  - / (Landing Page)          │  - /dashboard        - /arena               │
│  - /auth (Sign In/Up/Reset)  │  - /twin             - /interview           │
│  - /twin/[handle] (Public)   │  - /analytics        - /roadmap             │
│  - /onboarding (8-step)      │  - /assessments      - /settings            │
│  [Tailwind CSS + shadcn/ui + React Bits + Framer Motion + Recharts + Monaco]│
├──────────────────────────────┴─────────────────────────────────────────────┤
│                     Application & API Layer (Node.js / Next.js)            │
├────────────────────────────────────────────────────────────────────────────┤
│  - Auth & Session Middleware (RBAC, CSRF, Rate Limiting)                   │
│  - Evidence Ingestion Service (Resume PDF/DOCX parser, GitHub OAuth/Sync)  │
│  - Twin Synthesis Engine (Skill normalization, provenance linking, scoring)│
│  - Assessment Orchestrator (Coding Arena runner client, Workplace tasks)    │
│  - AI Interview Engine (Gemini streaming/turn state + rubric evaluator)     │
│  - Roadmap & Gap Engine (Target role benchmark diff -> milestone planner)  │
├──────────────────────────────────┬─────────────────────────────────────────┤
│     Data & Storage Layer         │          External Integrations          │
│  - PostgreSQL (Primary DB)       │  - Google Gemini API (Structured JSON)  │
│  - Prisma ORM (Typed Models)     │  - GitHub API (OAuth + Repo Telemetry)  │
│  - Object Storage (Resumes/PDF)  │  - Isolated Code Sandbox (Execution)    │
└──────────────────────────────────┴─────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Planned Implementation |
|-----------|----------------|------------------------|
| **Web UI & App Shell** | Render 10 Capabl screens with responsive 240px/72px/drawer sidebar and 64px top bar | Next.js App Router, Tailwind CSS, shadcn/ui, Framer Motion, React Bits |
| **Auth & Privacy Guard** | Session management, OAuth (Google, GitHub), 2FA, public Twin visibility toggle | Auth.js / NextAuth + Prisma Adapter + signed HTTP-only cookies |
| **Evidence Ingestion Pipeline** | Extract structured text/metadata from PDF/DOCX resumes, GitHub repos, and certs | Server-side upload validation + parser + Octokit + Gemini extraction |
| **Digital Twin Engine** | Compute skill scores, radar axes, readiness %, and immutable Twin snapshots | Deterministic score aggregation + provenance records in PostgreSQL |
| **Coding & Workplace Sandbox** | Execute untrusted user code against test suites and return timing/pass metrics | Remote sandboxed runner (Judge0/container/WASM) with strict CPU/mem/timeout caps |
| **AI Interview Engine** | Conduct adaptive multi-turn interviews, track transcript, output rubric scores | Gemini API with persisted `InterviewSession` state + Zod-validated JSON rubrics |
| **Analytics & Roadmap Engine** | Compute weekly/monthly velocity, benchmark percentiles, and interactive milestones | PostgreSQL aggregations + Recharts + Gemini-assisted milestone generation |

## Planned Domain Data Model (Prisma / PostgreSQL)

Key entities required across phases:

1. **`User` & `Account` / `Session`** — Credentials, OAuth links (Google, GitHub), 2FA state, notification & privacy preferences, public Twin slug.
2. **`DigitalTwin`** — Versioned twin state (`v1.0`, `v2.4`), `targetRole`, `overallScore`, `readinessScore`, `lastSyncedAt`, `isPublic`.
3. **`Skill` & `TwinSkill`** — Normalized skill taxonomy (`Programming`, `Frontend`, `Backend`, `Database`, `Problem Solving`, `Communication`, plus granular technologies), current score (`0-100`), target benchmark score, status (`Verified`, `Partial`, `Missing`).
4. **`EvidenceArtifact`** — Resume files, GitHub repositories (stars, languages, commits), live projects, certificates, and verification links tied via join table to `TwinSkill`.
5. **`AssessmentChallenge` & `Submission`** — Coding Arena problems & Workplace Task simulations, test cases, submitted code, runtime/memory metrics, pass counts, and AI code-quality feedback.
6. **`InterviewSession` & `InterviewTurn`** — Role/difficulty/category config, live Q&A transcript, strengths, improvement areas, and rubric scores (`technicalAccuracy`, `communication`, `problemSolving`).
7. **`CareerRoadmap` & `RoadmapMilestone` & `MilestoneTask`** — Target role, estimated timeline, weekly pace, expandable milestones (`Completed`, `In Progress`, `Upcoming`), checkable tasks, and curated resources.
8. **`TwinActivityEvent`** — Audit/activity feed recording every score delta, completed challenge, interview, and GitHub sync.

## Recommended Project Structure (Future Phase 1 Scaffold)

```
src/
├── app/
│   ├── (marketing)/page.tsx          # Landing Page
│   ├── (auth)/auth/page.tsx          # Sign In / Create Account / Forgot Password
│   ├── (onboarding)/onboarding/      # 8-step Digital Twin setup wizard
│   ├── (workspace)/                  # Shared 240px sidebar + 64px utility bar layout
│   │   ├── dashboard/page.tsx        # Main Dashboard (Overview)
│   │   ├── twin/page.tsx             # My Digital Twin
│   │   ├── assessments/page.tsx      # Skill Assessment / Workplace Tasks hub
│   │   ├── arena/page.tsx            # Coding Arena (Monaco + Test Runner)
│   │   ├── interview/page.tsx        # AI Interview Simulation
│   │   ├── analytics/page.tsx        # Career Analytics (Recharts)
│   │   ├── roadmap/page.tsx          # Career Roadmap
│   │   └── settings/page.tsx         # Profile, Integrations, Privacy, Appearance
│   ├── twin/[handle]/page.tsx        # Public shareable Digital Twin view
│   └── api/                          # Route handlers (auth, twin, github, resume, arena, interview, roadmap)
├── components/
│   ├── ui/                           # shadcn/ui primitives
│   ├── react-bits/                   # @react-bits animated components
│   ├── layout/                       # Sidebar, TopBar, MobileDrawer
│   ├── charts/                       # Radar, Area, Benchmark Bar, Arc Gauge
│   └── [feature]/                    # Domain-specific feature components
├── lib/
│   ├── db.ts                         # Prisma client singleton
│   ├── ai/                           # Gemini client, Zod schemas, prompt templates
│   ├── twin/                         # Deterministic scoring & gap calculation engine
│   ├── sandbox/                      # Code execution adapter
│   └── github/                       # GitHub OAuth & repo ingestion helpers
└── prisma/
    └── schema.prisma                 # PostgreSQL schema & migrations
```

## Security Considerations & Integration Risks

1. **Untrusted Code Execution (Critical):** Never execute user Coding Arena submissions in the Node.js server process. Enforce isolated sandboxed execution with strict time (`<= 5s`), memory, and network-disabled constraints.
2. **Prompt Injection via Resumes & Repos (High):** Uploaded resumes and GitHub READMEs are untrusted text. Wrap untrusted content in delimited XML/JSON blocks inside Gemini prompts, enforce strict Zod output validation, and never let parsed content override rubric weights.
3. **OAuth Token & PII Protection (High):** Store GitHub/Google tokens encrypted at rest; validate PDF/DOCX MIME types and max size (`10MB`); enforce row-level ownership checks (`userId === session.user.id`) on every API route and server action.
4. **Public Twin Privacy Leakage (Medium):** Public `/twin/[handle]` routes must explicitly check `isPublic === true` and strip private emails, raw resume files, and account metadata.
5. **AI Scoring Determinism & Cost Control (Medium):** Combine deterministic metrics (test case pass rate, commit count, rubric weights) with bounded Gemini calls; rate-limit AI endpoints per user and cache repository analyses.
6. **Non-Accreditation Integrity:** UI badges and exported reports must explicitly state that scores reflect Capabl AI-assisted, evidence-backed evaluations—never accredited certifications.

---
*Researched: 2026-12-05 | Status: Architectural blueprint — not yet implemented*
