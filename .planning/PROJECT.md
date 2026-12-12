# CAPABL

**Tagline:** Turn Potential Into Proof.

## What This Is

**Capabl** is an AI-powered Professional Digital Twin platform that constructs an evidence-backed, continuously updated representation of a user's professional capabilities. Rather than relying on self-reported resume bullet points, Capabl synthesizes real engineering artifacts—resumes, GitHub repositories, project portfolios, certificates, practical coding assessments, workplace task simulations, and AI-led technical interviews—into a unified, verifiable Digital Twin profile with role-readiness scoring, skill gap analysis, and a personalized learning roadmap.

## Core Value

Transform unverified potential into measurable, artifact-linked proof of engineering and professional capability.

## Core Capabilities (Planned Scope)

1. **Resume Analysis** — Parse PDF/DOCX resumes to extract structured experience, education, roles, and baseline skill claims.
2. **GitHub Integration** — Connect developer accounts via OAuth to index repositories, languages, commit patterns, and technical artifacts.
3. **Project & Certificate Evidence** — Link live projects, repositories, and external credentials as traceable evidence items backing claimed skills.
4. **AI-Powered Skill Extraction** — Infer and normalize granular technical competencies across domains using structured AI analysis over evidence artifacts.
5. **Professional Digital Twin** — Maintain a live, versioned skill profile (radar graph, domain breakdown, verified evidence ledger, shareable public profile).
6. **Technical Interview Simulation** — Run adaptive, multi-turn AI technical & system-design interviews (voice/text transcription + rubric evaluation).
7. **Practical Coding Assessments** — Execute timed algorithmic and engineering challenges in an interactive IDE arena with test-case verification and code-quality feedback.
8. **Workplace Task Simulations** — Evaluate applied problem-solving through realistic scenario-based tasks (architecture trade-offs, debugging, PR/system review).
9. **Skill Gap Analysis** — Compare the user's current Digital Twin against target role benchmarks to surface missing or partial competencies.
10. **Career Readiness Evaluation** — Compute transparent, benchmark-calibrated readiness scores and milestone completion percentages for target roles.
11. **Personalized Learning Roadmap** — Generate an interactive, week-by-week milestone timeline with tasks and curated learning resources tied directly to closing identified skill gaps.
12. **Continuous Skill Profile Updates** — Automatically recalculate Digital Twin scores, activity feeds, and readiness metrics whenever new assessments, interviews, or repository syncs complete.

## Current Reality vs. Planned Functionality

- **Verified / Existing Today:**
  - Full-stack Next.js 16.5.0 + React 19.3.1 + TypeScript 5 + Tailwind CSS v4 + PostgreSQL 17 / Prisma 6.19.3 implementation across all **6 Phases** (`/` Landing, `/auth`, `/onboarding`, `/dashboard`, `/twin`, `/twin/[handle]`, `/arena`, `/assessments`, `/interview`, `/analytics`, `/roadmap`, `/settings`).
  - Phases **1, 3, 5, and 6** have passed automated tests, builds, live E2E, and human visual approval; **Phase 2** passed automated + live functional verification; **Phase 4** passed all automated/E2E checks and human approval for `04-04` (`/arena` Focus Mode + Resizable Panels), with `04-03` (`/assessments` Workplace Task Simulations Hub) remaining pending human visual inspection.
- **External Credentials & Hardening Remaining Before Production:**
  - External APIs (`GEMINI_API_KEY`, `GITHUB_CLIENT_ID`/`SECRET`, `GOOGLE_CLIENT_ID`/`SECRET`, `SANDBOX_API_URL`) remain unset in local `.env` (running verified deterministic fallbacks).
  - Forgot Password email-token delivery, login-time 2FA enforcement, API rate limiting, security HTTP headers, and remote isolated container sandbox (`SANDBOX_API_URL` + network-blocking hardening) are documented as pre-production requirements in `.planning/FINAL-PROJECT-AUDIT.md`, `.planning/PRODUCTION-CHECKLIST.md`, and `.planning/REMAINING-WORK.md`.
- **Compliance & Assessment Boundary:**
  - All Capabl scores, readiness percentages, and Twin Verification badges represent **AI-assisted, evidence-backed platform evaluations** and **never** constitute formally accredited academic degrees or third-party industry certifications.

## Requirements

### Validated

- ✓ Foundation (`FND-01`, `FND-02`, `FND-04`): Next.js 16 + React 19 + TypeScript strict + Tailwind v4 + `shadcn/ui` (`@react-bits`) + PostgreSQL 17 Prisma schema (`20261205051221_init`, `20261205052535_update_accent_default`) + responsive `AppShell` — Phase 1 (Plan 01-01)
- ✓ Landing, Auth & Settings (`FND-03`, `AUTH-01`, `AUTH-02`, `AUTH-03`): Capabl Luxury Editorial Landing (`/`), Auth.js Credentials + Google OAuth (`/auth`), protected middleware, and persisted `/settings` — Phase 1 (Plan 01-02, human visual verification approved 2026-12-05)
- ✓ Onboarding & Evidence Ingestion (`ONBD-01`, `EVID-01`–`EVID-04`): 8-step `/onboarding` persistence, magic-byte PDF/DOCX parsing (`/api/evidence/resume`), conditional GitHub OAuth + Octokit telemetry (`/api/integrations/github`), project/certificate CRUD (`/api/evidence`), and `<untrusted_artifact_data>`-hardened skill extraction (`/api/twin/synthesize`) — Phase 2 (Plans 02-01..03; automated & live Postgres checks verified 2026-12-05; Chrome visual & external OAuth/Gemini API keys noted pending live env)
- ✓ Digital Twin Core & Main Dashboard (`TWIN-01`–`TWIN-04`): Deterministic 6-domain Twin engine (`src/lib/twin/engine.ts`), `/api/twin` & `/api/twin/recalculate`, 12-column Main Dashboard (`/dashboard`) with Recharts + React Bits `CountUp`, My Digital Twin (`/twin`) Recharts Radar/Growth & Evidence ledger, and privacy-respecting `/twin/[handle]` — Phase 3 (Plans 03-01..03; human visual verification approved 2026-12-05)
- ✓ AI Interview Simulation & Career Analytics (`INTV-01`, `INTV-02`, `ANLY-01`): Prompt-injection-hardened adaptive Aria engine (`src/lib/ai/interview-engine.ts`), `/api/interview/*` routes with `TwinSkill` sync, interactive `/interview` workspace with optional browser voice capture, deterministic longitudinal telemetry (`src/lib/analytics/engine.ts`), `/api/analytics`, and 12-column `/analytics` Recharts suite with JSON Report Export — Phase 5 (Plans 05-01..03; human visual verification approved 2026-12-05)
- ✓ Career Roadmap, Continuous Loop & Verification Hardening (`ROAD-01`, `ROAD-02`, `SYNC-01`): Role-calibrated Skill Gap Analysis (`src/lib/roadmap/engine.ts`), Gemini + deterministic roadmap generation, `/api/roadmap` & `/api/roadmap/tasks` with task ownership checks, `triggerContinuousProfileSync` across evidence/resume/GitHub/settings/assessments/interviews, and `/roadmap` UI with `@react-bits/AnimatedContent` — Phase 6 (Plans 06-01..03; human visual verification approved 2026-12-05)

### Active

- [x] Foundation: Next.js + React + TypeScript + Tailwind CSS + shadcn/ui + Capabl dark design system tokens
- [x] All 10 UI surfaces matching the Google Stitch visual archive implemented (Landing, Auth, Onboarding, Main Dashboard, My Digital Twin, Coding Arena, AI Interview, Skill Analytics, Settings, Career Roadmap)
- [x] PostgreSQL + Prisma data model for users, Digital Twins, skills, evidence artifacts, assessments, interviews, and roadmaps
- [x] Evidence ingestion pipeline (Resume PDF/DOCX parsing, GitHub integration, projects/certificates)
- [x] AI assessment engines via Gemini API & deterministic fallbacks (skill extraction, technical interview simulation, workplace task evaluation, roadmap milestone generation)
- [x] Sandboxed practical coding arena with Monaco Editor (`04-04` Focus Mode & Resizable 3-Panel layout) and deterministic test execution
- [x] Continuous Digital Twin recalculation, skill gap analysis, career readiness scoring, and analytics visualizations (Recharts)
- [x] **Phase 10 Waves 1–8 Implemented (`10-VERIFICATION.md`):** Real Intelligence & Plain English Transformation (`10-01`..`10-08` complete, `10-09` awaiting human visual approval — zero silent deterministic AI fallbacks, Gemini AI gateway with `503` honesty, structured resume review, deep ETag/rate-limited GitHub intelligence, adaptive 6-category AI interview, Easy/Medium/Hard Coding Arena + Codeforces metadata cache + remote sandbox guards, custom AI workplace scenarios, formula-transparent Analytics, open-role Roadmaps, PostgreSQL `BackgroundJob` adaptive polling queue, and Plain English UI copy)
- [ ] Pending final sign-off & external infra: human visual walkthrough of Phase 10 (`10-09`) & `04-03` + hosted deployment of `SANDBOX_API_URL`, `GITHUB_CLIENT_ID`, `GOOGLE_CLIENT_ID`, `UPSTASH_REDIS_*`, `RESEND_API_KEY`, and `ENCRYPTION_KEY`

### Out of Scope

- **Formal Accreditation / Proctored Degrees** — Capabl issues evidence-backed platform evaluations, not accredited certifications or legally binding credentials.
- **Native Mobile Apps (iOS/Android)** — Web-first responsive platform (Desktop, Tablet icon rail, Mobile slide-over drawer) for v1.0.
- **Employer ATS / Enterprise Billing Suite** — Focus v1.0 on the individual professional's Digital Twin, assessments, and career roadmap before multi-tenant recruiter portals.
- **Arbitrary Unsandboxed Server-Side Code Execution** — All candidate code execution must use strict isolation (sandboxed runner / isolated container / WebAssembly), never `eval` in the Next.js server process.

## Context

- **Visual Source of Truth:** Structural 10-page layouts come from the supplied Google Stitch design archive (`design.zip`, `designImage.jpg`), refined under **CAPABL's Luxury Editorial Meets Professional Enterprise SaaS** visual system documented in `.planning/research/DESIGN.md` (`#0B0B0B` background, `#111111` sidebar, `#171717` primary cards, `#1D1D1D` secondary surfaces, `#292929` crisp borders, `#F5F3EE`/`#999999`/`#707070` typography hierarchy, restrained `#C6B99F` warm champagne accent, `#91A58C`/`#C6A56B`/`#C77D75` semantic tones, restrained button radii, zero neon glows). Any legacy brand string inside the raw design archive must be translated to **CAPABL** ("Turn Potential Into Proof.") during implementation.
- **Tooling Ecosystem:**
  - **GSD (`.planning/`):** Primary project memory, roadmap, requirements traceability, phase plans, and session continuity.
  - **Gravitas:** Execution-time implementation contracts, strict write scopes, acceptance criteria, and evidence-backed build/test verification (`VERDICT: PASS` / `FAIL`).
  - **Antigravity:** Main implementation environment.
  - **Google Stitch (`design.zip`):** Primary visual design reference across all 10 screens.
  - **React Bits (`@react-bits` via shadcn MCP):** Reusable animated UI components (added per-project in `components.json` after Next.js + shadcn/ui init).
  - **MotionSites (MCP):** Supplementary UI/motion inspiration while preserving the Google Stitch design system.

## Constraints

- **Tech Stack:** Next.js (App Router), React, TypeScript, Tailwind CSS, Framer Motion, shadcn/ui, React Bits, Node.js, PostgreSQL, Prisma, Gemini API, Recharts, Monaco Editor.
- **Visual Fidelity:** Preserve the Google Stitch 10-page layout geometry, typography (`Manrope`, `Inter`, `JetBrains Mono`), 12-column grid, 240px collapsible sidebar, and subtle motion language while strictly enforcing `.planning/research/DESIGN.md`'s monochromatic charcoal + warm champagne (`#C6B99F`) enterprise visual system.
- **Security & Privacy:** OAuth tokens and resume PII must be encrypted/protected; AI evaluation prompts must sanitize untrusted resume/repo input against prompt injection; coding execution must be strictly sandboxed.
- **Truthfulness:** Distinguish verified implemented behavior from planned mocks at every phase; never claim AI-generated scores are formal accreditations.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Adopt **CAPABL** ("Turn Potential Into Proof.") across all new artifacts while keeping `design.zip` untouched | User-mandated brand identity without altering original reference files | — Pending |
| Use GSD (`.planning/`) as primary memory and Gravitas strictly as execution/verification contract layer | Prevents conflicting dual project states while enforcing strict verification | — Pending |
| Vertical MVP slice structure across 6 phases | Delivers end-to-end usable capabilities per phase instead of isolated layers | — Pending |
| Dual-layer visual token bridge (`DESIGN.md` Material 3 tokens + `code.html` hex surfaces) | Initial Phase 1 baseline derived directly from raw Stitch `#4055FF` cobalt palette | ⚠️ Superseded (2026-12-05) by Luxury Editorial Enterprise revision |
| Adopt **Luxury Editorial Meets Professional Enterprise SaaS** palette (`#0B0B0B` / `#171717` / `#292929` + `#C6B99F` warm champagne) across all 10 pages | User rejected electric-blue pill aesthetic as too generic; monochromatic charcoal + champagne conveys mature enterprise authority while preserving Stitch layouts | ✓ Good (Approved 2026-12-05) |
| Prefer Next.js App Router + Prisma + PostgreSQL + Gemini API + Recharts + Monaco Editor | Matches stated preferred stack and supports SSR, typed DB queries, and rich client workspaces | — Pending |
| Pin Prisma v6 (`6.19.3`), remove experimental `cacheComponents` in `next.config.ts`, and migrate `src/middleware.ts` to `src/proxy.ts` | Avoids Prisma 7 breaking changes pre-launch while removing Next.js 16 deprecation warning (Prisma 7 plan documented in `.planning/PRISMA-V7-MIGRATION-NOTE.md`) | ✓ Good (Phase 7 `07-05`) |
| Self-host Monaco (`/public/monaco/vs`), roll out `Content-Security-Policy-Report-Only`, enforce Upstash/PostgreSQL rate limits, AES-256-GCM OAuth tokens, and anti-replay TOTP + single-use Password Reset | Eliminates external CDN dependency, authenticates/encrypts sensitive credentials, enforces `429` limits, and gates `CSP_ENFORCE="true"` on live browser verification | ✓ Verified Locally (Phase 7 `07-01..05`) |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-05 after Phase 7 Waves 1–5 implementation & local/E2E verification*
