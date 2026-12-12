# Roadmap: CAPABL

## Overview

**Capabl** (*Turn Potential Into Proof.*) will be built across 6 vertical phases that progressively deliver an end-to-end, evidence-backed Professional Digital Twin platform. Phase 1 establishes the Next.js + PostgreSQL/Prisma foundation, the Google Stitch dark obsidian design system, Landing Page, Authentication, App Shell, and Settings. Phases 2–6 deliver evidence ingestion (Onboarding, Resume, GitHub), the Digital Twin Core & Dashboard, sandboxed Coding Arena & Workplace Task Simulations, AI Interview & Skill Analytics, and finally the Career Roadmap, Continuous Update loop, and full verification hardening.

## Phases

**Phase Numbering:**
- Integer phases (1–6): Planned v1.0 milestone work
- Decimal phases (e.g., 2.1): Urgent insertions if needed

- [x] **Phase 1: Foundation, Design System & Authentication** - Scaffold Next.js/Tailwind/shadcn/React Bits/Prisma foundation, Landing Page, Auth, App Shell, and Settings (Completed 2026-12-05)
- [x] **Phase 2: Onboarding & Evidence Ingestion Pipeline** - 8-step Onboarding wizard, PDF/DOCX Resume parsing, GitHub OAuth sync, Project/Cert evidence, and Gemini Skill Extraction (Verified 2026-12-05)
- [x] **Phase 3: Digital Twin Core & Main Dashboard** - Deterministic Twin synthesis, Overview Dashboard, My Digital Twin profile (Radar, Evidence table, Portfolio), and public share view (Completed & visually approved 2026-12-05)
- [ ] **Phase 4: Coding Arena & Workplace Task Simulations** - Split-pane Monaco Coding Arena, isolated sandboxed test runner, AI code review, and Workplace Task simulations
- [x] **Phase 5: AI Interview Simulation & Career Analytics** - Adaptive multi-turn AI Interview ("Aria") with live transcription/telemetry and Recharts Career Analytics suite (Completed & visually approved 2026-12-05)
- [x] **Phase 6: Career Roadmap, Continuous Loop & Verification Hardening** - Skill Gap Analysis, interactive Career Roadmap, continuous Twin score recalculation, and full E2E verification (Completed & visually approved 2026-12-05)
- [ ] **Phase 7: Production Hardening & Launch Readiness** - Remote isolated sandbox runner, distributed rate limiting, security headers/CSP/OAuth encryption, Password Reset & TOTP 2FA, dependency/proxy maintenance, production ops, and final `/assessments` (`04-03`) verification

## Phase Details

### Phase 1: Foundation, Design System & Authentication
**Goal:** Establish the Next.js + TypeScript + Tailwind CSS + PostgreSQL/Prisma foundation, implement Capabl's Google Stitch dark design system, and ship working Landing, Authentication, App Shell, and Settings flows.
**Mode:** mvp
**Depends on:** Nothing (first phase)
**Requirements**: [FND-01, FND-02, FND-03, FND-04, AUTH-01, AUTH-02, AUTH-03]
**Success Criteria** (what must be TRUE):
  1. Developer can run typecheck, lint, build, and Prisma migrations cleanly with all `.planning/research/DESIGN.md` tokens (`#0B0B0B`/`#171717`/`#292929`/`#C6B99F`, `Manrope`/`Inter`/`JetBrains Mono`) configured and **CAPABL** ("Turn Potential Into Proof.") branding verified.
  2. Visitor can view the responsive Landing Page matching the Google Stitch reference and navigate into Authentication.
  3. User can register, sign in (email/password or Google OAuth), refresh the browser while staying authenticated, and manage profile/privacy/appearance preferences on Settings.
  4. Authenticated routes render inside the shared 240px collapsible sidebar + 64px top utility bar App Shell across desktop, tablet, and mobile viewports.
**Plans**: 2 plans

Plans:
- [x] 01-01: Scaffold Next.js + TypeScript + Tailwind + shadcn/ui + React Bits tokens, Prisma PostgreSQL schema, and shared App Shell
- [x] 01-02: Implement Capabl Landing Page, Authentication (email/password + Google OAuth), session middleware, and Settings page

### Phase 2: Onboarding & Evidence Ingestion Pipeline
**Goal:** Enable users to complete the 8-step Onboarding wizard and ingest real career evidence from resumes, GitHub repositories, projects, and certificates into AI-extracted baseline skills.
**Mode:** mvp
**Depends on:** Phase 1
**Requirements**: [ONBD-01, EVID-01, EVID-02, EVID-03, EVID-04]
**Success Criteria** (what must be TRUE):
  1. User can step through all 8 Onboarding stages, select core skills, and persist progress via `Save & Exit`.
  2. User can upload a PDF or DOCX resume (<= 10MB) and see parsed education, experience, and skill claims extracted safely.
  3. User can connect a GitHub account via OAuth, index repositories/languages/commits, and attach project/certificate evidence items.
  4. Gemini skill-extraction pipeline produces Zod-validated normalized skill records linked to their source evidence artifacts.
**Plans**: 3 plans

Plans:
- [x] 02-01: Extend Prisma onboarding state, build 8-step Onboarding wizard, and Project/Certificate evidence CRUD
- [x] 02-02: Implement validated PDF/DOCX Resume parser, GitHub OAuth/Octokit sync, and wire Settings/Onboarding integrations
- [x] 02-03: Build prompt-injection-hardened Gemini AI Skill Extraction and transactional Digital Twin synthesis pipeline

### Phase 3: Digital Twin Core & Main Dashboard
**Goal:** Synthesize extracted evidence into a versioned Professional Digital Twin and power the Main Dashboard, My Digital Twin profile, and privacy-respecting public Twin view.
**Mode:** mvp
**Depends on:** Phase 2
**Requirements**: [TWIN-01, TWIN-02, TWIN-03, TWIN-04]
**Success Criteria** (what must be TRUE):
  1. Deterministic Twin engine computes overall competency, role readiness %, and category scores linked directly to `EvidenceArtifact` provenance.
  2. Main Dashboard renders all KPI tiles, Target Role alignment banner, Skill Distribution, Recommended Actions, filterable assessment results, Readiness ring, Skill Growth, and achievements.
  3. My Digital Twin renders interactive Recharts Skill Radar/Growth toggle, 6 technical categories, filterable Evidence-Backed Skills table, Portfolio & Certifications, and Activity feed.
  4. Public `/twin/[handle]` renders verified Twin evidence when opted in, omits private PII, and displays a non-accreditation evaluation disclaimer.
**Plans**: 3 plans

Plans:
- [x] 03-01: Build deterministic Twin Core scoring/provenance engine (`src/lib/twin/engine.ts`), `/api/twin`, `/api/twin/recalculate`, and Recharts + React Bits `CountUp` foundation
- [x] 03-02: Build full 12-column Capabl Main Dashboard (`/dashboard`) with KPI tiles, alignment banner, skill distribution, recommendations, activity table, and Readiness ring
- [x] 03-03: Build My Digital Twin (`/twin`) interactive Radar/Growth & Evidence ledger and privacy-preserving Public Twin (`/twin/[handle]`)

### Phase 4: Coding Arena & Workplace Task Simulations
**Goal:** Deliver hands-on practical coding assessments in a sandboxed Monaco IDE arena and scenario-based workplace task simulations with deterministic + AI rubric evaluation.
**Mode:** mvp
**Depends on:** Phase 3
**Requirements**: [ARENA-01, ARENA-02, ARENA-03, WORK-01]
**Success Criteria** (what must be TRUE):
  1. User can open a challenge in the 3-pane Coding Arena with problem brief, constraints, Monaco Editor, language switcher, and timer.
  2. User can run and submit code inside an isolated execution sandbox that returns deterministic test-case pass/fail results without exposing server secrets or host access.
  3. Submitted code receives a structured Code Quality score and AI Twin Feedback persisted to the database.
  4. User can complete scenario-based Workplace Task Simulations (architecture/debugging/trade-off prompts) graded against Gemini structured rubrics.
**Plans**: 4 plans

Plans:
- [x] 04-01: Build Zod assessment schemas, pluggable security-isolated sandbox runner (`src/lib/sandbox/runner.ts`), and seeded Coding/Workplace challenge catalog (`src/lib/assessments/catalog.ts`)
- [x] 04-02: Install `@monaco-editor/react`, build prompt-injection-hardened evaluator (`src/lib/ai/evaluate-submission.ts`), `/api/arena/*` endpoints, and 3-pane Coding Arena (`/arena`)
- [ ] 04-03: Implement `/api/assessments` + `/api/assessments/workplace` and Skill Assessments & Workplace Task Simulations Hub (`/assessments`) (awaiting human verify)
- [x] 04-04: Enhance Coding Arena with workspace Focus Mode (`Esc` exit, single Monaco instance) and draggable/keyboard resizable 3-panel layout (`30/40/30` default, `localStorage`, `Reset Layout`) (Manually tested & visually approved 2026-12-05)

### Phase 5: AI Interview Simulation & Career Analytics
**Goal:** Deliver interactive multi-turn AI technical interviews ("Aria") and comprehensive longitudinal Career Analytics with industry benchmark comparisons.
**Mode:** mvp
**Depends on:** Phase 4
**Requirements**: [INTV-01, INTV-02, ANLY-01]
**Success Criteria** (what must be TRUE):
  1. User can configure role, difficulty, duration, and category, then conduct a multi-turn AI interview with live transcription and optional voice capture.
  2. Interview completion generates structured rubric telemetry (Technical Accuracy, Communication, Problem-Solving), strengths, improvement areas, and next steps.
  3. Career Analytics displays Weekly/Monthly growth curves, weighted assessment breakdowns, P75 Industry Benchmark bar charts, historical log, AI recommendations, and report export.
**Plans**: 3 plans

Plans:
- [x] 05-01: Implement interview Zod schemas, prompt-injection-hardened Aria interview engine (`src/lib/ai/interview-engine.ts`), `/api/interview/*` routes, and tests
- [x] 05-02: Build interactive `/interview` workspace with Aria multi-turn prompts, optional Web Speech mic capture, live transcript, and Evaluation Summary
- [x] 05-03: Build deterministic Career Analytics engine (`src/lib/analytics/engine.ts`), `/api/analytics`, Recharts Growth & P75 Benchmark visualizations (`/analytics`), and Export Report

### Phase 6: Career Roadmap, Continuous Loop & Verification Hardening
**Goal:** Close the adaptive growth loop with Skill Gap Analysis, interactive Career Roadmap milestones, automatic continuous Digital Twin updates, and full security/verification hardening.
**Mode:** mvp
**Depends on:** Phase 5
**Requirements**: [ROAD-01, ROAD-02, SYNC-01]
**Success Criteria** (what must be TRUE):
  1. Skill Gap Analysis accurately compares current Twin skills against target role benchmarks with `All`, `Missing`, and `Acquired` filters.
  2. Career Roadmap renders interactive expandable milestones, persists task checkbox state, and updates overall readiness progress.
  3. Completing any assessment, interview, resume update, or GitHub resync automatically updates Digital Twin scores, activity events, and roadmap gap metrics end-to-end.
  4. Full security, accessibility, non-accreditation copy, build, and E2E Gravitas + GSD verification checks pass with `VERDICT: PASS`.
**Plans**: 3 plans

Plans:
- [x] 06-01: Build Skill Gap Analysis & Career Roadmap engine (`src/lib/roadmap/engine.ts`), Zod schemas, and complete `SYNC-01` continuous recalculation hooks across evidence, resume, GitHub, and settings routes
- [x] 06-02: Implement authenticated `/api/roadmap` (`GET`/`POST`) and `/api/roadmap/tasks` (`PATCH`) routes with ownership checks and milestone status progression
- [x] 06-03: Add React Bits `AnimatedContent`, build 12-column `/roadmap` Skill Gap & Milestone Timeline workspace, and run full cross-phase verification hardening (Visually approved 2026-12-05)

### Phase 7: Production Hardening & Launch Readiness
**Goal:** Resolve all critical pre-production security, execution-isolation, auth-completeness, rate-limiting, dependency, proxy, and ops gaps audited across Phases 1–6 and close the remaining `/assessments` (`04-03`) human verification checkpoint.
**Mode:** hardening
**Depends on:** Phase 6
**Requirements**: [HARD-01, HARD-02, HARD-03, HARD-04, HARD-05, HARD-06, HARD-07]
**Success Criteria** (what must be TRUE):
  1. Production coding execution routes strictly through authenticated isolated remote containers/microVMs (`SANDBOX_API_URL` + `SANDBOX_API_SECRET`) with outbound network disabled and local `spawnSync` disabled in production.
  2. Distributed IP + user-scoped rate limiting protects auth, resume upload, coding arena, AI inference, and interview endpoints with standard `429` + `Retry-After` responses.
  3. Next.js serves strict security headers & Monaco-compatible CSP, OAuth tokens in PostgreSQL use authenticated encryption at rest, and Password Reset + TOTP 2FA are cryptographically enforced end-to-end.
  4. Safe dependency updates are applied, `src/middleware.ts` is migrated to Next.js 16 `src/proxy.ts` (or compatibility documented), production env/ops runbooks & `.env.example` are complete, and `/assessments` (`04-03`) passes final human visual verification.
**Plans**: 6 plans

Plans:
- [x] 07-01: Secure Remote Code Execution Infrastructure — fail-closed prod sandbox (`SANDBOX_API_URL` + `SANDBOX_API_SECRET`), dev-only `ALLOW_LOCAL_SANDBOX="true"` opt-in, local socket blocks, and hardened ephemeral Docker runner blueprint *(Client & Docker blueprint verified locally; live hosted service deployment tracked separately)*
- [x] 07-02: Distributed API Rate Limiting — Upstash Redis prod backend + concurrency-safe atomic PostgreSQL `RateLimitBucket` fallback across auth, upload, arena, AI, and interview endpoints
- [x] 07-03: Application Security Hardening — self-hosted `/public/monaco/vs` assets, `Content-Security-Policy-Report-Only` rollout, Origin/CSRF checks, and AES-256-GCM encryption for stored OAuth tokens
- [x] 07-04: Authentication Hardening — single-use Password Reset (dev-only `NODE_ENV==="development"` preview + session invalidation) and anti-replay RFC 6238 TOTP 2FA with SHA-256 hashed backup recovery codes
- [x] 07-05: Dependency & Framework Maintenance + Production Infrastructure — Prisma 6 retention + `.planning/PRISMA-V7-MIGRATION-NOTE.md`, safe `npm audit` patches, Next.js 16 `src/proxy.ts` migration, env validation, secret-safe logger, `.env.example`, and ops runbooks
- [ ] 07-06: Final Cross-Phase Verification & Closure of `04-03` (`/assessments`) — full regression, Report-Only CSP validation, `04-03` human visual check, and distinct hosted sandbox status tracking *(Automated + live E2E verified; awaiting human visual verification)*

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation, Design System & Authentication | 2/2 | Complete | 2026-12-05 |
| 2. Onboarding & Evidence Ingestion Pipeline | 3/3 | Complete (automated+live verified) | 2026-12-05 |
| 3. Digital Twin Core & Main Dashboard | 3/3 | Complete (Visually Approved) | 2026-12-05 |
| 4. Coding Arena & Workplace Task Simulations | 3/4 | Awaiting Human Verification | - |
| 5. AI Interview Simulation & Career Analytics | 3/3 | Complete (Visually Approved) | 2026-12-05 |
| 6. Career Roadmap, Continuous Loop & Verification Hardening | 3/3 | Complete (Visually Approved) | 2026-12-05 |
| 7. Production Hardening & Launch Readiness | 5/6 | Awaiting Human Check (Wave 6 + External Sandbox Infra) | - |

### Phase 8: Judge Demo Access System
**Goal:** Deliver secure one-click `"Explore as Judge →"` evaluation access into an isolated, pre-seeded fictional demo account (`Jordan Mercer`) via Auth.js without exposing credentials or altering real users or Phase 7 security controls.
**Mode:** security-feature
**Depends on:** Phase 7
**Requirements**: [DEMO-01, DEMO-02, DEMO-03, DEMO-04, DEMO-05, DEMO-06, DEMO-07, DEMO-08, AUTH-FIX-01]
**Plans**: 3 plans

Plans:
- [x] 08-01: Add User `isDemo`/`role` isolation flags, advisory-locked Judge Demo seeder/reset engine, dev HMR `PrismaClient` safety, and pre-Phase-7 2FA login compatibility
- [x] 08-02: Implement single-use nonce Auth.js `judge-demo` provider, `/api/auth/judge-demo`, `/api/demo/reset`, strict demo safety/admin locks, `"Explore as Judge →"` Auth UI, and `"JUDGE DEMO MODE"` workspace bar with confirmation dialog
- [ ] 08-03: Document `JUDGE_DEMO_ENABLED` / `JUDGE_DEMO_EMAIL`, verify AI fallbacks & security/isolation/E2E suite, and complete human visual check *(Automated & live Postgres E2E verified; awaiting human visual verification)*

| 8. Judge Demo Access System | 3/3 | Replaced by Individual Judge Sandbox (Phase 9) | 2026-12-05 |

### Phase 9: Individual Judge Sandbox System
**Goal:** Replace the shared pre-seeded demo account with isolated, empty-start per-browser Judge Demo workspaces bound via persistent server-generated `HttpOnly` cookies, starting from Step 1 onboarding through Digital Twin synthesis, Arena, Workplace, Interview, Analytics, Roadmap, and reset-to-zero.
**Mode:** security-feature
**Depends on:** Phase 8
**Requirements**: [SANDBOX-WS-01, SANDBOX-WS-02, SANDBOX-WS-03, SANDBOX-AUTH-01, SANDBOX-FLOW-01, SANDBOX-UX-01, SANDBOX-VERIFY-01]
**Plans**: 3 plans

Plans:
- [x] 09-01: Add `demoWorkspaceHash`/`demoLastActiveAt` columns, cookie-bound server provisioning starting from zero, advisory-locked `resetJudgeWorkspace`, and bounded expired-workspace cleanup
- [x] 09-02: Wire cookie-bound Auth.js `judge-demo` login (`/onboarding` vs `/dashboard`), `/api/demo/reset` (`-> /onboarding`), `"JUDGE DEMO MODE"` private banner, and `"Reset your demo workspace?"` modal
- [ ] 09-03: Document `JUDGE_DEMO_TTL_HOURS`, verify multi-browser isolation/empty journey/security/TOTP regressions + live Postgres E2E, and complete human visual check *(Automated & live Postgres E2E verified; awaiting human visual verification)*

| 9. Individual Judge Sandbox System | 2/3 | Awaiting Human Check | - |

### Phase 10: Real Intelligence & Plain English Transformation
**Goal:** Evolve Capabl from prototype seeded baselines and deterministic heuristic fallbacks into a real AI-powered Digital Twin platform powered by live GitHub repository intelligence, structured resume review, interactive adaptive AI interviews, multi-language sandbox + Codeforces coding assessments, custom AI workplace simulations, formula-transparent analytics/roadmaps, background polling sync, and a complete product-wide Plain English rewrite without altering the approved visual design or Judge Demo workspace isolation.
**Mode:** transformation (Planning Complete — Awaiting Human Approval)
**Depends on:** Phase 9
**Requirements**: [COPY-01, COPY-02, UX-01, AI-01, AI-02, AI-03, AI-04, GH-01, GH-02, GH-03, GH-04, INTV-03, INTV-04, INTV-05, ARENA-04, ARENA-05, ARENA-06, WORK-02, WORK-03, ANLY-02, ANLY-03, ROAD-03, ROAD-04, SYNC-02, SYNC-03]
**Plans**: 9 plans

Plans:
- [x] 10-01: Wave 1 — Centralized Plain English copy dictionary, ServiceStatusAlert, product-wide UI copy rewrite (18 components/pages), and dead UI control fixes (`COPY-01`, `COPY-02`, `UX-01`)
- [x] 10-02: Wave 2 — Unified Gemini AI Gateway (`GEMINI_MODEL`, honest `503` unavailable handling), AI structured Resume review-before-save, real AI Skill Extraction, and transparent Digital Twin formulas (`AI-01`..`04`)
- [x] 10-03: Wave 3 — Rate-limited, paginated, ETag-cached GitHub Repository Intelligence Pipeline with bounded inspection, AI project summaries, cited skill evidence, and OAuth revocation (`GH-01`..`04`)
- [x] 10-04: Wave 4 — Adaptive live Gemini AI Interview (6-category grading, persisted transcripts, Web Audio mic visualization + text fallback, countdown & zero-answer safety) (`INTV-03`..`05`)
- [x] 10-05: Wave 5 — Real Coding Arena (Easy/Medium/Hard TS/JS/Python/Go harnesses, remote isolated sandbox execution, rate-limited Codeforces API catalog cache, `stdout`/`stderr` console, live AI code review) (`ARENA-04`..`06`)
- [x] 10-06: Wave 6 — Real AI Workplace Simulations (7 core scenario categories + user-scoped AI custom scenario generator, persisted full weighted rubric breakdown) (`WORK-02`, `WORK-03`)
- [x] 10-07: Wave 7 — Real Activity-Derived Analytics & Custom-Role Career Roadmap (formula documentation, true empty states, role-change wipe confirmation) (`ANLY-02`..`03`, `ROAD-03`..`04`)
- [x] 10-08: Wave 8 — PostgreSQL `BackgroundJob` Queue, `/api/jobs` adaptive polling UX, TopBar notifications feed, and stale-Twin freshness indicators (`SYNC-02`, `SYNC-03`)
- [ ] 10-09: Wave 9 — Complete cross-wave integration tests, Judge Sandbox isolation checks, external service smoke checks, Plain English lint sweep, and final regression checkpoint (`Phase 10 Verification`)

| 10. Real Intelligence & Plain English Transformation | 8/9 | Awaiting Human Visual Approval (`10-09`) | 2026-12-06 |

### Phase 11: Intelligent DSA Question Bank & Personalized Coding Recommendations
**Goal:** Transform CAPABL's Coding Arena into a persistent, searchable LeetCode-style algorithmic practice platform backed by >= 1,000 genuinely runnable, license-verified Easy (>= 600) and Medium (>= 400) problems from legitimate open sources (strictly separating metadata-only records, verifying per-source redistribution rights before import, and excluding unclear/restricted/LeetCode content), production fail-closed remote sandbox execution (no local Node runner in production), evidence-aware personalized recommendations (`Resume` + consented `GitHub` technology familiarity + `Digital Twin` + `Coding History`), strict Digital Twin score gating (only verified passing assessments update proficiency), and Luxury Editorial Discovery + Workspace UI.
**Mode:** capability-expansion (Conditionally Approved — Plans & Contracts Amended Awaiting Final Sign-Off)
**Depends on:** Phase 10
**Requirements**: [DSA-01, DSA-02, DSA-03, DSA-04, REC-01, REC-02, REC-03, REC-04, ARENA-07, ARENA-08, ARENA-09, PROG-01, PROG-02, VERIFY-11]
**Plans**: 6 plans

Plans:
- [x] 11-01: Wave 1 — Database Schema Extension (`ProblemSource`, `Problem`, `ProblemTopic`, `UserProblemProgress`, `ProblemSubmission`, `ProblemRecommendation`, `ProblemSyncJob`), Canonical 25-Topic Taxonomy (`src/lib/dsa/topics.ts`), Judge Demo cleanup hooks, and Prisma Migration (`20261206091314_add_phase11_dsa_question_bank`)
- [x] 11-02: Wave 2 — Legitimate Multi-Source Question Ingestion Engine (`1,420` runnable problems: `968` Easy, `452` Medium across `MBPP` `917`, `Codeforces TACO-verified` `456`, `Exercism` `47`, plus `40` metadata-only AtCoder items) + Sandbox `stdio` & `function` Harnesses & Fail-Closed Production Sandbox Guard
- [x] 11-03: Wave 3 — Evidence-Aware Personalized Recommendation Engine (`src/lib/dsa/recommendations.ts`) + DSA Progress/Streak/Weakness Aggregator (`src/lib/dsa/progress.ts`) with GitHub consent & non-inflation guards, Easy-to-Medium progression, deterministic plain-English explainability, and cache/invalidation persistence
- [x] 11-04: Wave 4 — Paginated Discovery, Topic, Problem Detail, Run/Submit, Progress/Streak, Recommendations & Resumable Sync API Routes (`/api/problems/*`) with hidden-test masking, 15s duplicate protection, fail-closed `503` sandbox checks, Twin/Analytics integration, and verified pass-only Twin skill gating
- [x] 11-05: Wave 5 — Luxury Editorial Coding Arena Discovery Hub (`Recommended For You`, `All Problems`, `Topic Explorer`, `Daily Challenge`, `Recently Added`, `Random`, search/difficulty/status filters, progress strip) + Detailed Problem-Solving Workspace (preserving Monaco Editor, Focus Mode, resizable 3-pane layout, submission history, and related recommendations)
- [x] 11-06: Wave 6 — Comprehensive Vitest Suites, Live PostgreSQL >= 1,000 Problem Integrity Audit, Real Sandbox Code Execution Verification, Production Build, Gravitas Verdicts (`11-VERIFICATION.md` recorded; Production Readiness honestly classified `BLOCKED` pending `SANDBOX_API_URL` infra deployment)

| 11. Intelligent DSA Question Bank & Personalized Coding Recommendations | 6/6 | Codebase Verified (Local PASS) / Prod Sandbox BLOCKED on External Infra | [11-VERIFICATION.md](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/.planning/phases/CAPABL-11-intelligent-dsa-question-bank/11-VERIFICATION.md) |

### Visual Redesign Milestone (Editorial Intelligence & Precision Developer Craft)
- [x] **Redesign Phase 0: Complete Application & Design Audit** — Inventoried all 14 UI routes, 33 components, typography/WCAG AA contrast (`#707070` -> `#8E8C86`), Coding Arena statement formatting artifacts, ReactBits (`@react-bits`), Motion, and performance/accessibility (`.planning/design-audit/*`, Completed 2026-12-07).
- [x] **Redesign Phase 1: Unified Design Foundation** — Centralized color/surface/typography tokens (`src/lib/design/tokens.ts`), `MotionProvider` (`reducedMotion="user"`), UI primitives (`Typography`, `SectionHeading`, `Card`, `InteractiveCard`, `Button`, `Badge`, `EmptyState`, `LoadingState`, `Dialog`, `Tooltip`), pure-CSS/SVG background system, standardized Lucide `1.6` + `simple-icons` `BrandIcon`, updated `DESIGN.md` & `DESIGN-TOKENS.md` (`PHASE-01-SUMMARY.md`, Completed 2026-12-07).
- [x] **Redesign Phase 2: Public-Facing Experience (5 Pages)** — Redesigned Landing (`/`), Project Overview (`/about-project`), Authentication (`/auth` & `/auth/reset`), Onboarding (`/onboarding`), and Public Digital Twin (`/twin/[handle]`) while preserving Auth.js, APIs, DB schema, and privacy controls (`PHASE-02-SUMMARY.md`, Completed 2026-12-07 — Awaiting human visual approval).
- [x] **Redesign Phase 3: Core Intelligence Dashboards & Charts** (`/dashboard`, `/twin`, `/analytics`, `/roadmap`, shared `src/components/charts/*` Recharts suite, `Sidebar`/`TopBar` shell polish, and `/analytics` real DSA telemetry — `PHASE-03-SUMMARY.md`, Completed 2026-12-07 — Awaiting human visual approval).
- [x] **Redesign Phase 4: Interactive Practice & AI Suites** (`/arena` CodingArenaWorkspace IDE polish, `/assessments`, `/interview`, `/settings`, shared `WorkspaceInteractions` dialogs/badges, and responsive editor switchers — `PHASE-04-SUMMARY.md`, Completed 2026-12-07 — Awaiting human visual approval).
- [x] **Redesign Phase 5: End-to-End Visual & Accessibility Sign-Off** (Audited all `14` routes & `32` API groups, resolved `54/54` `#707070` -> `#8E8C86` WCAG AA contrast gaps, added `AppShell` skip-link & global `:focus-visible` focus rings, verified `47/47` Vitest files / `220/220` tests & `56/56` routes build — `PHASE-05-SUMMARY.md`, Gravitas `PARTIAL` pending browser visual sign-off + external prod sandbox infra).
- [x] **Coding Arena Multi-Language Upgrade (`arena-multilanguage`)** — Upgraded Coding Arena execution infrastructure, harnesses (`stdio`, `function`, `operations`), Judge0 + 8-language `docker/sandbox-runner/`, dynamic capability gating, and language-selector UI for C, C++, Java, Python, JavaScript, TypeScript, Go, and Rust (`VERIFICATION.md`, `DEPLOYMENT.md`, Gravitas `PARTIAL`: local C/C++/Java/Python/JS/TS + live remote HMAC server verified; Go/Rust/prod container deploy pending external infra).
- [x] **Backend, Database & Vercel Deployment Audit (`deployment-backend-audit`)** — Strictly read-only pre-deployment audit across all `41` API route handlers, `14` UI pages, `28` Prisma PostgreSQL models, browser storage/cookies, resume uploads, auth/OAuth/2FA, third-party services, environment variables, security controls, and Vercel Serverless compatibility (`.planning/deployment-audit/BACKEND-AUDIT.md`, `.gravitas/sessions/deployment-backend-audit/` — Classified `NOT READY` awaiting user remediation approval).
- [x] **Production Deployment Remediation Planning (`deployment-remediation-plan`)** — Created prioritized 5-phase, 13-task remediation roadmap covering Neon PostgreSQL (`DIRECT_URL` + pooling), `prisma generate`, Next.js `after()` background jobs, external `docker/sandbox-runner/` container deployment, `ENCRYPTION_KEY`, Resend, Upstash Redis, Vercel resume upload compatibility, OAuth callbacks, CSRF/CSP hardening, env docs, data preservation, and verification (`.planning/deployment-audit/REMEDIATION-ROADMAP.md`, `.gravitas/sessions/deployment-remediation-plan/` — Awaiting user approval before implementation).
- [-] **Deployment Remediation Execution (`deployment-execution`)** — Local codebase, schema, backup/restore scripts, Next.js `after()` background jobs, `maxDuration`, `4 MB` resume limit, uniform `validateRequestOrigin()`, and env/sandbox readiness implemented & verified (`53/53` Vitest / `252/252` tests, `tsc`, `eslint`, clean `next build`), **PLUS Phase 1 Neon PostgreSQL Path B migration completed & verified live** (`neondb` Postgres `18.7`, `14/14` migrations, `28` model tables, `1,460` problems / `1,420` runnable / `12` challenges / `0` users / `0` orphans, local DB & backups untouched); paused on remaining external cloud services (`Vercel`, `Resend`, `ENCRYPTION_KEY`, OAuth prod callbacks, external `docker/sandbox-runner/` host — `.gravitas/sessions/deployment-execution/verdict.json`).
- [x] **Upstash Redis Rate Limiting Integration (`upstash-rate-limiting`)** — Integrated official `@upstash/redis` & `@upstash/ratelimit` (`slidingWindow`) with server-only singleton client (`src/lib/security/upstash.ts`), hardened `rate-limit.ts` & `env.ts` fail-closed guards across all `8` policies & `19` API routes while keeping PostgreSQL atomic fallback, verified live Upstash REST ping + sliding-window check, and updated deployment docs (`.gravitas/sessions/upstash-rate-limiting/verdict.json`).
