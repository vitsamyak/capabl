# CAPABL — Final Project Audit & Production-Readiness Assessment

**Audited:** 2026-12-05
**Codebase Branch / Runtime:** `main` | Next.js `16.5.0` (Turbopack) | React `19.3.1` | TypeScript `5.x` | Prisma `6.19.3` | PostgreSQL `17` | Node.js `v26.12.1`
**Core Principle:** *Turn Potential Into Proof.* Every claim below distinguishes verified runtime/automated behavior from deterministic fallbacks, mocked external calls, and unverified/pending gates.

---

## 1. Overall Architecture

- **Framework & Routing:** Unified Next.js 16 App Router (`35/35` compiled route outputs) divided into:
  - Public routes: `/` (Landing), `/auth` (Sign In / Register / Forgot UI), `/twin/[handle]` (PII-free public Twin snapshot when opted in).
  - Protected routes guarded by Edge middleware (`src/middleware.ts` via `getToken` from `next-auth/jwt`): `/onboarding`, `/dashboard`, `/twin`, `/arena`, `/assessments`, `/interview`, `/analytics`, `/roadmap`, `/settings`.
  - Authenticated REST API endpoints (`src/app/api/*`): `auth/register`, `auth/[...nextauth]`, `onboarding`, `evidence`, `evidence/resume`, `integrations/github`, `twin`, `twin/synthesize`, `twin/recalculate`, `arena`, `arena/run`, `arena/submit`, `assessments`, `assessments/workplace`, `interview`, `interview/start`, `interview/turn`, `interview/complete`, `analytics`, `roadmap`, `roadmap/tasks`, `settings`.
- **Database Schema (`prisma/schema.prisma`, PostgreSQL 17):**
  - 14 relational models with cascading deletes and composite unique constraints (`Account`, `Session`, `VerificationToken`, `User`, `DigitalTwin`, `Skill`, `TwinSkill`, `EvidenceArtifact`, `SkillEvidenceLink`, `AssessmentChallenge`, `Submission`, `InterviewSession`, `InterviewTurn`, `CareerRoadmap`, `RoadmapMilestone`, `MilestoneTask`, `TwinActivityEvent`).
  - Applied migrations: `20261205051221_init`, `20261205052535_update_accent_default`, `20261205053328_phase2_onboarding_fields`.
- **Core Domain Engines:**
  - Twin Synthesis & Provenance: `src/lib/twin/engine.ts` (`computeDomainMetrics`, `computeOverallAndReadiness`, `buildTwinDashboardData`, `recalculateDigitalTwin`, `getPublicTwinByHandle`).
  - AI Pipelines with Prompt-Injection Delimiters & Deterministic Fallbacks: `src/lib/ai/extract-skills.ts`, `src/lib/ai/evaluate-submission.ts`, `src/lib/ai/interview-engine.ts`, `src/lib/roadmap/engine.ts`.
  - Longitudinal Telemetry: `src/lib/analytics/engine.ts` (`buildCareerAnalytics`, `buildTrajectorySeries`).
  - Sandboxed Runner & Seeded Catalog: `src/lib/sandbox/runner.ts`, `src/lib/assessments/catalog.ts`, `src/lib/arena/layout.ts`.
- **Structural Debt / Duplication Noted:**
  - `TwinSkill` upsert + Twin creation blocks share similar transaction logic across `api/arena/submit`, `api/assessments/workplace`, and `api/interview/complete`; acceptable today, could be extracted to a single `upsertTwinSkillScore` helper later.
  - `next build` logs deprecation advisory: `src/middleware.ts` should migrate to Next.js 16 `src/proxy.ts`.

---

## 2. Phase Closure & Gravitas Summary

| Phase | Plans Completed | Gravitas Status | Human Visual Status |
|---|---|---|---|
| **1. Foundation, Design System & Auth** | `2/2` (`01-01`, `01-02`) | `phase-01-01`, `phase-01-02`, `phase-01-redesign`: **VERDICT: PASS** | Approved (2026-12-05) |
| **2. Onboarding & Evidence Ingestion** | `3/3` (`02-01..03`) | `phase-02-01..03`: **VERDICT: PASS** | Automated + live API verified (OAuth/Gemini keys unset locally) |
| **3. Digital Twin Core & Main Dashboard** | `3/3` (`03-01..03`) | `phase-03-01..03`: **VERDICT: PASS** | Approved (2026-12-05) |
| **4. Coding Arena & Workplace Simulations** | `3/4` (`04-01`, `04-02`, `04-04`) | `04-01`, `04-02`, `04-04`: **VERDICT: PASS**; `phase-04-03` **Open** | `04-04` `/arena` IDE **Approved** (2026-12-05); **`04-03` `/assessments` Pending** |
| **5. AI Interview & Career Analytics** | `3/3` (`05-01..03`) | `phase-05-01..03`: **VERDICT: PASS** | Approved (2026-12-05) |
| **6. Career Roadmap & Continuous Loop** | `3/3` (`06-01..03`) | `phase-06-01..03`: **VERDICT: PASS** | Approved (2026-12-05) |

---

## 3. Functional Feature Verification Matrix

| # | Feature | Classification | Evidence / Notes |
|---|---|---|---|
| 1 | Landing Page (`/`) | **Human Verified** | Approved Phase 1 Luxury Editorial UI (`#0B0B0B`/`#C6B99F`); compiled in `next build` |
| 2 | Authentication (`/auth`) | **Partially Implemented** | Credentials sign-up/login + middleware persistence **Verified Working**; Google OAuth **External Credentials Required**; Forgot Password tab (`src/app/(auth)/auth/page.tsx:46-51`) shows client queue message only without email-token backend |
| 3 | Onboarding (`/onboarding`) | **Automated Tests Only** | 8-step wizard, draft save, resume/exit tested (`tests/onboarding.test.ts` 5/5) + build `200` |
| 4 | Resume Upload (`/api/evidence/resume`) | **Verified Working** | Magic-byte PDF/DOCX validation (`10MB` cap), `pdf-parse` v2 + `mammoth` extraction (`tests/evidence-ingestion.test.ts`), PostgreSQL metadata storage, continuous `SYNC-01` hook |
| 5 | Project & Cert Evidence (`/api/evidence`) | **Verified Working** | User-scoped CRUD + URL protocol validation (`http`/`https`) + live `201` E2E verified + `SYNC-01` |
| 6 | GitHub Integration (`/api/integrations/github`) | **External Credentials Required** | Octokit sync & token-redaction tested via mocks (`tests/evidence-ingestion.test.ts`); real OAuth requires `GITHUB_CLIENT_ID`/`SECRET` |
| 7 | Digital Twin Generation (`/api/twin/synthesize`) | **Verified Working** | `<untrusted_artifact_data>` + Zod + deterministic fallback verified (`tests/skill-extraction.test.ts`); Gemini inference requires `GEMINI_API_KEY` |
| 8 | Main Dashboard (`/dashboard`) | **Human Verified** | 12-col bento, KPIs, Recharts, `ReadinessRing`, approved Phase 3 (`tests/dashboard-data.test.ts`) |
| 9 | Digital Twin Profile (`/twin`) | **Human Verified** | Skill Radar/Growth toggle, Evidence table, Activity feed approved Phase 3 (`tests/twin-core.test.ts`) |
| 10 | Public Digital Twin (`/twin/[handle]`) | **Human Verified** | Opt-in public view strips email/password/raw resume + shows disclaimer (`tests/public-twin.test.ts`) |
| 11 | Coding Arena (`/arena`) | **Human Verified** | Split-pane Monaco IDE + `/api/arena/*` (`tests/arena-api.test.ts`, live PostgreSQL E2E) |
| 12 | Full-Screen Focus Mode | **Human Verified** | Approved `04-04`: `Maximize2`/`Minimize2`, `Escape` capture exit, single mounted Editor preserves code/cursor |
| 13 | Resizable Coding Panels | **Human Verified** | Approved `04-04`: `30/40/30` default, pointer drag + keyboard splitters, `localStorage` persistence, `Reset Layout`, `editor.layout()` (`tests/arena-layout.test.ts` 5/5) |
| 14 | Code Execution (`/api/arena/run`) | **Verified Working** (TS/JS local) / **External Credentials Required** (Python/Go) | Node `--permission` (`fs`/`child_process`/`eval` blocked, `2500ms` SIGKILL, `64MB` heap, `tests/sandbox-runner.test.ts` 5/5); Python/Go return explicit `422 sandbox_unavailable` until `SANDBOX_API_URL` configured |
| 15 | Code Submission (`/api/arena/submit`) | **Verified Working** | Persists pass/fail, Quality Score (Gemini when keyed / heuristic fallback), promotes `TwinSkill`, triggers `recalculateDigitalTwin` |
| 16 | Workplace Task Simulations (`/assessments`) | **Automated Tests Only** | `tests/workplace-assessments.test.ts` (4/4) + live `/api/assessments/workplace` E2E passed; **manual visual check `04-03` remains open** |
| 17 | AI Interview Simulation (`/interview`) | **Human Verified** | Multi-turn Aria workspace (`tests/interview-engine.test.ts` 6/6) + live E2E + approved Phase 5 (`05-03`) |
| 18 | Career Analytics (`/analytics`) | **Human Verified** | Recharts Growth & P75 Benchmarks, zero-run honesty, JSON Report Export (`tests/analytics-engine.test.ts` 3/3) + live E2E + approved Phase 5 |
| 19 | Career Roadmap (`/roadmap`) | **Human Verified** | Role/Pace selector, `All`/`Missing`/`Acquired` Skill Gaps, milestone accordions & checkboxes (`tests/roadmap-sync.test.ts` 7/7) + live E2E + approved Phase 6 |
| 20 | Continuous Twin Sync (`SYNC-01`) | **Verified Working** | Wired & live E2E verified across evidence, resume, GitHub, settings `targetRole`, coding, workplace, interview, roadmap tasks |
| 21 | Settings (`/settings`) | **Partially Implemented** | Profile, handle, password update, visibility, accent color verified (`tests/settings.test.ts`); `twoFactorEnabled` saves boolean only without login TOTP verification |

---

## 4. Security Audit

### Verified Protections
- **Auth & Row Ownership:** Every workspace API returns `401` when `auth()` lacks `session.user.id`; queries scope strictly to `userId` (`evidence` DELETE, `interview/turn`, `interview/complete`, `roadmap/tasks` return `404` for foreign IDs).
- **Prompt Injection Defense:** Candidate resume text, GitHub metadata, coding submissions, workplace answers, interview turns, and role context are wrapped in `<untrusted_artifact_data>` / `<untrusted_candidate_submission>` XML tags with closing-tag redaction and Zod runtime validation.
- **Upload Safety:** Resume ingestion validates extension, MIME type, binary magic bytes (`%PDF-`, ZIP `PK\x03\x04`), sanitized filenames, and `10MB` limit before parsing.
- **Public Twin Isolation:** `getPublicTwinByHandle` excludes email, passwordHash, raw resume artifacts, and internal fields; enforces `isPublic: true`.
- **Zero Forbidden Client Patterns:** `grep` scan across all `src/` confirmed zero `#4055ff`, `animate-ping`, legacy strings, or browser `requestFullscreen()`.

### Findings by Severity
- **CRITICAL / HIGH (Pre-Production Blocker):**
  1. **Local Sandbox Execution Model vs Serverless Multi-Tenant Host (`src/lib/sandbox/runner.ts`):** When `SANDBOX_API_URL` is unset, `spawnSync` runs candidate JS/TS inside Node `--permission --disallow-code-generation-from-strings --max-old-space-size=64` with stripped `env`. However, Node `--permission` restricts `fs`/`child_process`/`worker`, **not** `node:net`/`node:http`/`node:https`/`node:tls`/`node:dns` socket calls (`globalThis.fetch`/`WebSocket` undefined alone can be bypassed via `require('node:net')` inside CommonJS). Moreover, serverless platforms (Vercel) may run older Node versions or shared Lambda runtimes unsuitable for executing untrusted code directly. **Action:** Deploy an isolated container/microVM runner (`SANDBOX_API_URL` with shared HMAC/Bearer auth) and block `node:net`/`http`/`https` modules.
- **HIGH:**
  2. **Lack of API Rate Limiting:** Authentication (`/api/auth/register`, login), AI routes (`/api/interview/*`, `/api/twin/synthesize`), resume parsing (`/api/evidence/resume`), and sandbox `/api/arena/*` have zero IP or per-user throttling against brute force or compute/token DoS.
  3. **`npm audit` Advisories (6 total — 5 high, 1 moderate):** Driven primarily by pinned direct dependency `prisma@^6.19.3` (transitive `@prisma/config`, `deepmerge-ts`, `effect`), plus transitive `monaco-editor` (`moderate`) and `dompurify` (`high`). Track upstream non-breaking security patches before production launch.
- **MEDIUM:**
  4. **Incomplete Auth Flows (`Forgot Password` & `2FA`):** `/auth` Forgot Password tab (`src/app/(auth)/auth/page.tsx:46-51`) does not send reset emails or generate expiring tokens; Settings `twoFactorEnabled` persists a flag without enforcing TOTP verification during `signIn("credentials")`.
  5. **Missing HTTP Security Headers:** `next.config.ts` lacks `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and HSTS headers.
  6. **GitHub OAuth Token Encryption at Rest:** `PrismaAdapter` stores `Account.access_token` plaintext in PostgreSQL; add application-level AES-256-GCM encryption or KMS disk encryption if enabling live GitHub OAuth for external users.
- **LOW:**
  7. **`next.config.ts` Remote Sandbox Auth Header:** `runViaRemoteSandbox` sends unauthenticated JSON `POST` to `SANDBOX_API_URL`; add a shared `SANDBOX_API_SECRET` Bearer header.

---

## 5. Performance Audit

- **Client Architecture & Bundle:** `19` files use `"use client"`; largest static JS chunk in `.next/static/chunks/` is `410K` (alongside `224K`, `163K`, `130K`).
- **Monaco & Chart Loading:** `@monaco-editor/react` loads dynamically with `ssr: false` only on `/arena`; Recharts components guard SSR hydration cleanly via `useSyncExternalStore`.
- **Database Queries:** Pages fetch user-scoped data via single `Promise.all` / Prisma `select` projections, preventing N+1 loops on `/dashboard`, `/assessments`, `/interview`, `/analytics`, and `/roadmap`.
- **Caching / Indexing Bottlenecks Noted:**
  - `GET /api/analytics` and `/dashboard` aggregate up to 40 submissions + 80 activity events on every request without short-lived cache headers; acceptable at MVP scale, recommended to add composite DB indexes (`[userId, createdAt]`) if user activity grows past thousands of rows.
  - `ensureChallengesSeeded()` runs `upsert` queries on `/arena`, `/assessments`, and API entry points; consider moving challenge seeding to `prisma/seed` or a cached boolean flag per server boot once catalog stabilizes.

---

## 6. Deployment Readiness Assessment

- **Score:** **72 / 100 — MVP / Demo Ready (Local PostgreSQL + Deterministic Mode); Not Yet Hardened for Untrusted Public Multi-Tenant Production**
- **Justification:**
  - (+) Complete end-to-end feature surface across all 10 Stitch pages, `35/35` compiled routes, `15/15` test suites (`66/66` tests passing), clean `tsc` + `eslint` (`0` errors/warnings), PostgreSQL schema & migrations intact, prompt-injection delimiters & Zod bounds across every AI boundary, strict row-ownership enforcement, and verified visual polish across Phases 1, 3, `04-04`, 5, and 6.
  - (-) Local `.env` lacks external credentials (`GEMINI_API_KEY`, OAuth keys, `SANDBOX_API_URL`); **Code Arena JS/TS local `spawnSync` sandbox requires a remote container/microVM boundary (`SANDBOX_API_URL`) before accepting arbitrary public submissions on Vercel/cloud**, alongside API rate limiting, HTTP security headers, and real Forgot Password / 2FA verification.
