# CAPABL – Backend, Database, Persistence & Vercel Production Audit

**Audit Date:** 2026-12-12
**Audit Mode:** Strictly Read-Only Audit (Zero application code, config, dependency, or database modifications made)
**Overall Vercel Deployment Classification:** **NOT READY**

---

## Executive Summary

CAPABL is **not** a mocked frontend prototype: it has a genuine Next.js 16.5.0 App Router backend with **41 API Route Handlers**, **14 SSR/App Router pages**, **28 Prisma models** backed by **PostgreSQL** (`14` applied migrations), Auth.js v5 (`next-auth@5.0.0-beta.32`) session and OAuth security, AES-256-GCM token encryption helpers, and server-side Gemini / GitHub / sandbox integrations.

However, the application is **NOT READY** for public Vercel deployment in its current state due to **hard deployment blockers**, **serverless architectural incompatibilities**, and **unprovisioned external infrastructure**:

1. **Local Database & Unprovisioned Secrets:** `.env` points `DATABASE_URL` to local `localhost:5432/capabl` and omits required production variables (`ENCRYPTION_KEY`, `SANDBOX_API_URL`, `SANDBOX_API_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `UPSTASH_REDIS_*` / `RATE_LIMIT_BACKEND`), causing `src/lib/env.ts`, `src/lib/security/crypto.ts`, `src/lib/email/mailer.ts`, `src/lib/security/rate-limit.ts`, and `src/lib/sandbox/runner.ts` to fail closed in `NODE_ENV=production`.
2. **Broken Async Background Jobs on Vercel Serverless (`src/lib/jobs/runner.ts`):** `enqueueBackgroundJob()` launches an unawaited fire-and-forget IIFE (`void (async () => { ... })()`) after returning HTTP `202`. Vercel Serverless Functions freeze/terminate background execution immediately after the response is sent, stalling `?async=true` GitHub syncs (`POST /api/integrations/github`) and Twin synthesis (`POST /api/twin/synthesize`) used in Onboarding and Settings.
3. **Coding Arena Requires External Container Microservice (`docker/sandbox-runner/`):** Arbitrary multi-language code execution (C, C++, Java, Python, JavaScript, TypeScript, Go, Rust) cannot run on Vercel Serverless. Production mode strictly blocks local execution (`ALLOW_LOCAL_SANDBOX=true` is forbidden in prod) and returns `503 SANDBOX_UNAVAILABLE` until `docker/sandbox-runner/` (or Judge0) is deployed separately behind `SANDBOX_API_URL` + `SANDBOX_API_SECRET`.
4. **Vercel Build & Payload Gaps:** `package.json` does not run `prisma generate` in `postinstall`, `prebuild`, or `build` (risking fresh Vercel build failures), and `/api/evidence/resume` permits uploads up to `10 MB` (`MAX_RESUME_BYTES`) whereas Vercel Serverless Functions enforce a hard `4.5 MB` request body cap.

---

## 1. Backend Architecture Audit

- **Is there an actual backend?** Yes. Server logic runs in Next.js App Router Route Handlers (`src/app/api/**/route.ts`), React Server Components (page-level `auth()` + `db.*` queries), and domain engines in `src/lib/**`, plus an isolated Node/container execution worker (`docker/sandbox-runner/server.mjs`).
- **Framework used:** **Next.js `16.5.0` App Router Route Handlers** + **Server Components**. Zero React Server Actions (`"use server"` count = `0` across `src/`). No Express/Fastify framework is used for the web app (`docker/sandbox-runner/server.mjs` uses Node `node:http`).
- **Server-side vs Browser operations:**
  - **Server-side:** Auth/OAuth/2FA, password hashing (`bcryptjs`), AES-256-GCM token encryption, PostgreSQL reads/writes (`@prisma/client`), resume PDF/DOCX parsing (`pdf-parse`, `mammoth`), Gemini API calls (`@google/genai`), GitHub sync (`@octokit/rest`), Digital Twin score synthesis, hidden test evaluation & masking, rate limiting, Resend email dispatch.
  - **Browser-side:** Interactive Monaco Editor UI (`public/monaco/vs`), chart rendering (`recharts`), Web Speech API / microphone capture in Interview UI (falls back to text turns sent to `/api/interview/turn`), local coding draft caching & layout preferences (`localStorage`), and active job ID tracking across reloads (`sessionStorage` backed by DB `BackgroundJob`).
- **Hardcoded/Mocked responses:**
  - Workspace routes (`/dashboard`, `/twin`, `/arena`, `/assessments`, `/interview`, `/analytics`, `/roadmap`, `/settings`, `/onboarding`) and public `/twin/[handle]` are wired to PostgreSQL + API endpoints, not mocked arrays.
  - Controlled marketing content lives in `src/components/marketing/LandingHero.tsx` and `ProjectOverviewPresentation.tsx`.
  - Controlled Hackathon **Judge Demo** workspaces (`src/lib/demo/judge-seed.ts`, `src/lib/demo/workspace.ts`) exist strictly behind `JUDGE_DEMO_ENABLED=true`, isolated with `isDemo: true`, `role: "judge_demo"`, and guarded by `requireNonDemoUser()`.

### Backend Architecture Map

| Layer | Paths / Entrypoints | Count / Notes |
|---|---|---|
| Public Pages | `/` (`(marketing)/page.tsx`), `/about-project`, `/auth`, `/auth/reset`, `/twin/[handle]` | 5 routes; `/twin/[handle]` queries PostgreSQL (`isPublic: true` enforced) |
| Protected App Pages | `/onboarding`, `/dashboard`, `/twin`, `/arena`, `/assessments`, `/interview`, `/analytics`, `/roadmap`, `/settings` | 9 routes protected by `src/proxy.ts` (`getToken`) + server-side `auth()` checks |
| Auth & Demo APIs | `/api/auth/[...nextauth]`, `/api/auth/register`, `/api/auth/forgot-password`, `/api/auth/reset-password`, `/api/auth/judge-demo`, `/api/demo/reset` | 6 route handlers |
| Onboarding & Evidence APIs | `/api/onboarding`, `/api/evidence`, `/api/evidence/resume`, `/api/integrations/github` | 4 route handlers |
| Twin, Roadmap & Analytics APIs | `/api/twin`, `/api/twin/recalculate`, `/api/twin/synthesize`, `/api/analytics`, `/api/roadmap`, `/api/roadmap/tasks`, `/api/jobs`, `/api/jobs/[id]` | 8 route handlers |
| Arena & DSA Problem APIs | `/api/arena`, `/api/arena/run`, `/api/arena/submit`, `/api/problems`, `/api/problems/[id]`, `/api/problems/run`, `/api/problems/submit`, `/api/problems/stats`, `/api/problems/topics`, `/api/problems/recommendations`, `/api/problems/recommendations/refresh`, `/api/problems/sync` | 12 route handlers |
| Assessments, Interview & Settings APIs | `/api/assessments`, `/api/assessments/workplace`, `/api/assessments/workplace/generate`, `/api/interview`, `/api/interview/start`, `/api/interview/turn`, `/api/interview/complete`, `/api/settings`, `/api/settings/2fa/setup`, `/api/settings/2fa/verify`, `/api/settings/2fa/disable` | 11 route handlers (Total API route files = `41`) |
| Separate Microservice | `docker/sandbox-runner/server.mjs`, `docker/sandbox-runner/Dockerfile` | Standalone containerized multi-language compiler/runner required outside Vercel |

---

## 2. Database Audit

- **Configured Database:** **PostgreSQL** (`prisma/schema.prisma`, `provider = "postgresql"`, `url = env("DATABASE_URL")`). Not SQLite or MySQL.
- **Connection & Host Status:** In `.env`, `DATABASE_URL` points to `postgresql://...@localhost:5432/capabl` — **a local PostgreSQL instance on the developer's macOS host**, NOT a remote cloud database. No local SQLite file exists.
- **Prisma Migrations & Live Verification:**
  - `prisma/migrations/` contains **14 migrations** (`20261205051221_init` through `20261206091314_add_phase11_dsa_question_bank`) plus `migration_lock.toml`.
  - Read-only `npx prisma migrate status` executed during this audit confirmed: **"14 migrations found in prisma/migrations — Database schema is up to date!"**
  - Read-only Prisma counts on local PostgreSQL: `users: 26`, `twins: 29`, `skills: 37`, `challenges: 12`, `problems: 1460` (`1,420` runnable + `40` metadata-only per catalog), `submissions: 2`, `probSubs: 3`, `interviews: 12`, `roadmaps: 4`, `artifacts: 15`.
- **Prisma Client & Vercel Serverless Findings:**
  - **Build Gap:** `package.json` runs `npm run sync:monaco` in `postinstall` and `prebuild`, **but does NOT run `prisma generate`** in `postinstall`, `prebuild`, or `build`. On a clean Vercel build container, `node_modules/.prisma/client` will not be generated unless `prisma generate` is added or configured in Vercel Build Command.
  - **Connection Pooling:** `src/lib/db.ts` caches `PrismaClient` in `globalThis` only in non-production (`NODE_ENV !== "production"`). On Vercel Serverless, production requires a pooled `DATABASE_URL` (e.g., Neon/Supabase PgBouncer `?pgbouncer=true&connection_limit=1` + optional `directUrl` for migrations) to avoid exhausting PostgreSQL max connections under concurrency.
- **Persistence Guarantees (Once Connected to Managed Remote PostgreSQL):** All `28` core models persist server-side across browser refreshes, logout/login, devices, browsers, server restarts, and app redeployments.

### Prisma Schema Inventory (28 Models)

| Model | Purpose |
|---|---|
| `User` | Core identity, credentials hash, TOTP 2FA fields, onboarding state, GitHub metadata, Judge Demo flags, public handle/visibility |
| `Account` | Auth.js OAuth accounts (`google`, `github`); stores AES-256-GCM encrypted `access_token`, `refresh_token`, `id_token` |
| `Session` | Auth.js session table (defined by PrismaAdapter; runtime uses `strategy: "jwt"`) |
| `VerificationToken` | Auth.js tokens + short-lived single-use `judge-demo:*` hashed proof nonces |
| `DigitalTwin` | Versioned user Digital Twin snapshots (`overallScore`, `readinessScore`, `targetRole`, `status`) |
| `Skill` | Canonical normalized skills catalog (`slug`, `name`, `domain`) |
| `TwinSkill` | Per-twin scored skill state (`score`, `targetBenchmark`, `verificationStatus`, `confidence`) |
| `EvidenceArtifact` | Resumes (parsed JSON in `metadata`), GitHub repos, projects, certificates (`verified`, `aiStatus`, `aiModel`) |
| `SkillEvidenceLink` | Many-to-many attribution linking `TwinSkill` scores to `EvidenceArtifact` proof |
| `AssessmentChallenge` | Coding & workplace challenges (`slug`, `kind`, `starterCode`, `testCases`, optional `ownerUserId`) |
| `Submission` | Submissions for `AssessmentChallenge` (code/response, rubric score, AI feedback, sandbox status) |
| `ExternalProblemCatalog` | Synced Codeforces/external reference items (`Codeforces`, etc.) |
| `InterviewSession` | Aria AI technical/behavioral mock interview metadata & 5-axis scoring summary |
| `InterviewTurn` | Turn-by-turn transcript & rubric evaluation inside an `InterviewSession` |
| `CareerRoadmap` | Personalized roadmap header (`targetRole`, `weeklyHours`, `estimatedWeeks`) |
| `RoadmapMilestone` | Phase milestones inside a `CareerRoadmap` |
| `MilestoneTask` | Actionable tasks (`status`, `resourceUrl`) inside milestones |
| `TwinActivityEvent` | Audit timeline feed of score updates, GitHub syncs, passed assessments, and interviews |
| `RateLimitBucket` | PostgreSQL atomic fixed-window rate limit fallback table (`RATE_LIMIT_BACKEND=postgres`) |
| `PasswordResetToken` | SHA-256 hashed, single-use, 30-min expiring password reset tokens |
| `BackgroundJob` | Persistent async job tracking (`kind`, `status`, `progress`, `stepLabel`, `resultPayload`) |
| `ProblemSource` | DSA problem source registry (`mbpp`, `exercism`, `taco_aizu`, `taco_codeforces`, etc.) & license tracking |
| `Problem` | `1,460` DSA problems (`sampleTestCases`, `hiddenTestCases`, `starterCodes`, `executionType`, `isRunnable`) |
| `ProblemTopic` | Normalized 25-topic taxonomy tags joined to `Problem` |
| `UserProblemProgress` | Per-user DSA status (`solved`/`attempted`), attempts, `lastLanguage`, `lastCode`, timestamps |
| `ProblemSubmission` | Full DSA submission history, verdict, test counts, runtime/memory metrics, AI feedback |
| `ProblemRecommendation` | Cached personalized problem picks with deterministic plain-English reasons |
| `ProblemSyncJob` | Resumable ingestion cursor/telemetry for DSA problem catalog sync |

---

## 3. Local Storage, Browser Storage, Cookies & Mock Data Audit

Grep across `src/` found **zero `indexedDB` usage**, **zero `document.cookie` writes**, **no business-data mocks in workspace routes**, and strictly limited client storage:

| File Path | Storage Type | Key / Cookie | Data Stored | Classification | Production Impact |
|---|---|---|---|---|---|
| `src/components/arena/CodingArenaWorkspace.tsx` (:290, :912) | `localStorage` | `capabl_arena_preferred_lang` | Last selected programming language in Coding Arena | Temporary UX preference | Safe; falls back to DB `userProblemProgress.lastLanguage` or default |
| `src/components/arena/CodingArenaWorkspace.tsx` (:467, :865, :879, :889, :921) | `localStorage` | `capabl_arena_<slug>:<lang>` | Unsubmitted code editor drafts per problem & language | Temporary draft buffer | Low risk: submitted/last saved code is persisted in DB (`UserProblemProgress.lastCode` / `ProblemSubmission`); clearing storage only drops unsubmitted typing |
| `src/components/arena/CodingArenaWorkspace.tsx` (:584, :658) | `localStorage` | `capabl_arena_editor_prefs` | Font size, tab size, word wrap, minimap UI toggles | Temporary UI state | Safe; purely cosmetic editor prefs |
| `src/lib/arena/layout.ts` (:128, :144, :160, :192) | `localStorage` | `capabl_arena_layout_*` | 3-pane split percentages for Coding Arena | Temporary UI state | Safe; purely layout state |
| `src/hooks/useIntegrationSync.ts` (:55) | `sessionStorage` | Hook job tracker key | Active `BackgroundJob` IDs across in-tab navigation/reload | Temporary UI poll cache | Safe; canonical job status & results reside in PostgreSQL `BackgroundJob` |
| `src/lib/auth.ts` + `src/proxy.ts` | HttpOnly Cookie | Auth.js JWT (`authjs.session-token` / `__Secure-authjs.session-token`) | Signed session JWT (`sub`, `pwdTs`, `isDemo`, `role`) | Auth session credential | Production-ready when `AUTH_SECRET` and `AUTH_URL` match HTTPS domain |
| `src/app/api/auth/judge-demo/route.ts` (:115–125) | HttpOnly Cookie | `capabl_judge_ws` | Opaque 32-byte workspace restore token (SHA-256 hashed in `User.demoWorkspaceHash`) | Demo workspace locator | `httpOnly: true`, `sameSite: "lax"`, `secure: NODE_ENV === "production"` — safe |

---

## 4. File Storage & Filesystem Audit

- **Resume Uploads (`src/app/api/evidence/resume/route.ts`, `src/lib/parsers/resume.ts`):**
  - **No local disk writes & no cloud object storage (S3/R2/Vercel Blob):** Uploaded PDF/DOCX files are read into an in-memory `Buffer`, validated via `%PDF-` / ZIP magic bytes, parsed via `pdf-parse` / `mammoth`, analyzed via Gemini, and saved solely as extracted text preview + structured JSON inside PostgreSQL `EvidenceArtifact.metadata`. The raw binary PDF/DOCX file is discarded after request completion (so no file download is possible later, but nothing breaks due to read-only serverless disk).
  - **Vercel Payload Blocker:** `src/lib/parsers/resume.ts` defines `MAX_RESUME_BYTES = 10 * 1024 * 1024` (`10 MB`), **but Vercel Serverless Functions cap HTTP request bodies at `4.5 MB`**. Any resume between `4.5 MB` and `10 MB` will fail with HTTP `413` at Vercel's platform layer before reaching the route handler.
- **GitHub Integration Artifacts (`src/app/api/integrations/github/route.ts`):** Fetches repo metadata, manifests, and code excerpts via Octokit HTTPS API and stores summaries in PostgreSQL `EvidenceArtifact` — zero filesystem dependency.
- **Server Filesystem (`fs`) Usage:**
  1. `src/lib/email/mailer.ts` (:48–49): Writes `.next/dev-mail-preview.log` **only when `NODE_ENV === "development"`**; in `production`, throws if `RESEND_API_KEY` or `EMAIL_FROM` is unset.
  2. `src/lib/sandbox/harnesses.ts` (:1778–2683): Creates & cleans `os.tmpdir()/capabl-job-*` **only in local development** when `NODE_ENV !== "production" && ALLOW_LOCAL_SANDBOX === "true"`. Explicitly disabled and forbidden in production.
  3. `scripts/sync-monaco.mjs` (build-time only): Copies `node_modules/monaco-editor/min/vs` (`17 MB`) -> `public/monaco/vs` during `postinstall`/`prebuild`, which serves cleanly as static Vercel CDN assets.

---

## 5. Authentication & User Data Audit

- **Auth Framework:** Auth.js v5 (`next-auth@5.0.0-beta.32`) with `@auth/prisma-adapter` in `src/lib/auth.ts`.
- **Session Strategy & Persistence:** Stateless signed JWT cookie (`session: { strategy: "jwt" }`) checked in `src/proxy.ts` (`getToken` with `secureCookie: request.nextUrl.protocol === "https:"`) and re-validated on every `auth()` invocation against PostgreSQL (`db.user.findUnique`) to reject revoked sessions (`passwordUpdatedAt > token.pwdTs`) and nonexistent users.
- **Password & 2FA Security:**
  - Registration (`src/app/api/auth/register/route.ts`) & Settings hashes passwords with `bcryptjs` cost `12`.
  - TOTP 2FA (`src/lib/security/credentials-auth.ts`, `/api/settings/2fa/*`) encrypts TOTP secrets with AES-256-GCM (`encryptSecret`), enforces atomic step claim (`twoFactorLastUsedStep < verification.step`) to stop TOTP replay attacks, and supports single-use backup recovery codes.
- **OAuth & Token Encryption:**
  - Google and GitHub OAuth configured dynamically when env vars exist; `encryptedAdapter.linkAccount()` and `syncGitHubUserIdentity()` encrypt `access_token`, `refresh_token`, and `id_token` via `encryptSecret()` (AES-256-GCM).
  - **CRITICAL Configuration Dependency:** `src/lib/security/crypto.ts` **throws in `NODE_ENV === "production"`** if `ENCRYPTION_KEY` is unset! Currently `.env` omits `ENCRYPTION_KEY`, which would crash OAuth linking and 2FA encryption in production.
- **Data Isolation & Authorization:**
  - All 9 protected routes enforce `src/proxy.ts` + server `auth()`. All 30+ private API handlers enforce `if (!session?.user?.id) return 401` and scope Prisma queries strictly by `userId: session.user.id`.
  - `getPublicTwinByHandle()` (`src/lib/twin/engine.ts:831`) enforces `where: { publicHandle: normalized, isPublic: true }` and strips private user PII/emails.
  - `POST /api/problems/sync` enforces `requireAdminUser(session.user.id)`.
- **Demo Mode Boundaries:** `JUDGE_DEMO_ENABLED=true` is active in local `.env` (must be set `false` for public launch unless intentionally showcasing demo mode). `authorizeJudgeDemoProof()` (`src/lib/demo/judge-auth.ts`) bypasses TOTP **only** for `isDemo === true && role === "judge_demo"` using single-use 30-second SHA-256 tokens; `signIn` rejects OAuth sign-in against demo accounts; `requireNonDemoUser()` blocks demo users from real GitHub/privileged mutations.

---

## 6. Third-Party Services & External Dependencies

| Service / Dependency | Implemented | Actively Called | Required Env Vars | Works Locally | Works on Vercel Prod | Missing Infra / Notes |
|---|---|---|---|---|---|---|
| **Google Gemini API (`@google/genai`)** | Yes (`src/lib/ai/client.ts`) | Yes (Twin synthesis, Resume, GitHub analysis, Code feedback, Workplace sim, Aria Interview, Roadmap) | `GEMINI_API_KEY`, optional `GEMINI_MODEL` (defaults `"gemini-3.5-flash"`) | Yes (`GEMINI_API_KEY` set) | Yes, subject to timeout/quota | Needs billing/quota + verifying `GEMINI_MODEL`; fails closed `503 AI_UNAVAILABLE` if invalid |
| **GitHub OAuth & API (`@octokit/rest`)** | Yes (`auth.ts`, `github/sync.ts`) | Yes (OAuth link + repo/commit/manifest sync) | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `ENCRYPTION_KEY` | Yes (`@vitsamyak` noted) | Partially blocked | Needs `ENCRYPTION_KEY` + prod callback URL; UI async sync hits Vercel `after()` bug |
| **Google OAuth** | Yes (`auth.ts`) | Yes | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ENCRYPTION_KEY` | Configured | Needs prod OAuth URI + `ENCRYPTION_KEY` | Update authorized redirect URI to Vercel domain |
| **Resend Email API** | Yes (`src/lib/email/mailer.ts`) | Yes (`POST /api/auth/forgot-password`) | `RESEND_API_KEY`, `EMAIL_FROM` | Dev log fallback (`.next/dev-mail-preview.log`) | Fails closed without keys | Both keys currently **missing**; verified sender domain needed on Resend |
| **Upstash Redis REST** | Yes (`src/lib/security/rate-limit.ts`) | Used whenever both env vars set | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (or `RATE_LIMIT_BACKEND=postgres`) | Falls back to Postgres | Misconfigured (`allow: false` / fails) unless set or `RATE_LIMIT_BACKEND=postgres` | Both Upstash vars **missing**; `.env` lacks `RATE_LIMIT_BACKEND` |
| **CAPABL Sandbox Runner (`docker/sandbox-runner/`) / Judge0** | Yes (`src/lib/sandbox/runner.ts`, `judge0.ts`) | Yes (`/api/problems/run`, `/api/problems/submit`, `/api/arena/*`) | `SANDBOX_API_URL`, `SANDBOX_API_SECRET` (or `JUDGE0_API_URL`, `SANDBOX_PROVIDER`) | Local fallback only (`ALLOW_LOCAL_SANDBOX=true`, no Go/Rust/Docker) | **FAILS CLOSED (503)** | Must deploy `docker/sandbox-runner/` to separate container host (Cloud Run / Railway / Fly.io / ECS) |
| **PostgreSQL Database** | Yes (`prisma/schema.prisma`) | Yes (all pages & APIs) | `DATABASE_URL` | Localhost (`localhost:5432/capabl`) | **Cannot reach localhost** | Must provision managed cloud Postgres (Neon, Supabase, RDS) with connection pooling |
| **DSA External Feeds (HuggingFace, GitHub Exercism, Codeforces, AtCoder)** | Yes (`src/lib/dsa/sources/*`) | Admin `POST /api/problems/sync` | Optional `GITHUB_TOKEN` | Pre-seeded (`1,460` problems) | Admin multi-batch HTTP sync risk | Syncing all batches may exceed Vercel serverless timeout; better run via CLI/worker against remote DB |
| **Cloud Object Storage (S3/R2/Vercel Blob)** | **Not Implemented** | No | None | N/A | N/A | Raw uploaded PDF/DOCX binaries are not stored |
| **Sentry** | `.env.example` only (`SENTRY_DSN`) | No (`src/` never imports Sentry) | None read | N/A | N/A | Listed in `.env.example` as placeholder only |

---

## 7. Production Deployment Compatibility (Vercel Audit)

| Area | Status / Behavior on Vercel | Blocking / Compatibility Finding |
|---|---|---|
| **SSR / CSR / Proxy** | Compatible | `src/proxy.ts` (`Next.js 16`), App Router SSR pages, and `/monaco/vs` self-hosted static bundle (`17 MB`) work cleanly on Vercel. |
| **API Route Architecture** | Mostly compatible | Pure Web Request/Response Route Handlers; `next.config.ts` correctly sets `serverExternalPackages: ["pdf-parse", "pdfjs-dist"]`. |
| **Async Background Jobs** | **WILL FAIL ON VERCEL** | `src/lib/jobs/runner.ts` (`enqueueBackgroundJob`) starts `void (async () => { ... })()` WITHOUT `after()` (`next/server`) or Vercel `waitUntil()`. On Vercel Serverless, background execution freezes/dies immediately once HTTP `202` returns. Affects `POST /api/integrations/github?async=true` and `POST /api/twin/synthesize?async=true`. |
| **Long-Running AI / Ingestion Routes** | Risky | Zero routes export `maxDuration`. Multi-call Gemini synthesis (`/api/twin/synthesize`, `/api/roadmap`, `/api/integrations/github`, `/api/problems/sync`) can exceed default `10s` (Hobby) or strict Fluid timeouts without `export const maxDuration`. |
| **Coding Arena Execution** | **REQUIRES SEPARATE BACKEND** | Vercel Serverless cannot run Docker, compilers, or sandboxed processes, and `runner.ts` forbids local execution in production. Requires external container service (`docker/sandbox-runner/`) + `SANDBOX_API_URL` / `SANDBOX_API_SECRET`. |
| **File Upload Payload Limit** | Partial Breakage | `MAX_RESUME_BYTES` allows `10 MB`, exceeding Vercel's hard `4.5 MB` Serverless request body limit (`413` at edge for files `4.5–10 MB`). |
| **Build Pipeline (`Prisma`)** | Risk of Build Failure | `package.json` `postinstall` / `prebuild` / `build` do not execute `prisma generate`. Vercel Build Command must override or `package.json` must add `prisma generate`. |
| **Database Connection Pooling** | Needs Configuration | Local `DATABASE_URL` must become managed PostgreSQL with PgBouncer pooling for Serverless concurrency + separate direct URL if running `prisma migrate deploy` in CI/build. |
| **WebSockets / Crons** | Clean / None | No persistent WebSockets; progress polling uses standard `GET /api/jobs`. No Vercel cron jobs configured or required at runtime. |

---

## 8. Complete Feature-wise Persistence Matrix

| Feature | Frontend | Backend | Database | Local Storage | Production Ready | Issues |
|---|---|---|---|---|---|---|
| **Authentication** | `/auth`, `/auth/reset`, `AuthView.tsx` | NextAuth v5 (`auth.ts`), `register`, `forgot-password`, `reset-password`, `judge-demo`, `src/proxy.ts` | PostgreSQL `User`, `Account`, `PasswordResetToken`, `VerificationToken` | None (HttpOnly JWT & `capabl_judge_ws` cookies) | **Blocked by configuration** | Missing `ENCRYPTION_KEY` (crashes OAuth/2FA in prod), `RESEND_API_KEY`/`EMAIL_FROM` (breaks password reset), `AUTH_URL` points to `localhost`, `JUDGE_DEMO_ENABLED=true`. |
| **Onboarding** | `OnboardingWizard.tsx` (`/onboarding`) | `/api/onboarding`, `/api/evidence`, `/api/evidence/resume`, `/api/integrations/github`, `/api/twin/synthesize` | PostgreSQL `User` (`onboardingStep/Completed`), `EvidenceArtifact`, `DigitalTwin` | None (`sessionStorage` caches in-flight `BackgroundJob` ID only) | **Partially implemented** | Resume uploads >`4.5 MB` fail Vercel body limit; `?async=true` GitHub sync & Twin synthesis fail on Vercel because `enqueueBackgroundJob` lacks `after()`/`waitUntil()`. |
| **Digital Twin** | `DigitalTwinProfileView.tsx`, `PublicTwinProfileView.tsx` | `/api/twin`, `/api/twin/recalculate`, `/api/twin/synthesize`, `src/lib/twin/engine.ts` | PostgreSQL `DigitalTwin`, `Skill`, `TwinSkill`, `SkillEvidenceLink`, `TwinActivityEvent` | None (`sessionStorage` tracks async job ID only) | **Partially implemented** | Synchronous synthesis works (timeout permitting), but `?async=true` synthesis via `enqueueBackgroundJob` stalls post-response on Vercel Serverless; needs remote DB + `GEMINI_API_KEY`. |
| **Resume Upload** | `OnboardingWizard.tsx`, `SettingsView.tsx` | `/api/evidence/resume`, `src/lib/parsers/resume.ts` | PostgreSQL `EvidenceArtifact.metadata` (extracted text & AI JSON) | None | **Partially implemented** | No disk writes (good), but raw PDF/DOCX binary is discarded (no cloud object storage) and `10 MB` app limit conflicts with Vercel's `4.5 MB` request body limit. |
| **GitHub Integration** | `OnboardingWizard.tsx`, `SettingsView.tsx` | `/api/integrations/github`, `src/lib/github/sync.ts`, `connection.ts`, `analyze.ts` | PostgreSQL `Account` (encrypted OAuth token), `User`, `EvidenceArtifact` | None (`sessionStorage` tracks async job ID only) | **Partially implemented** | Crashes without `ENCRYPTION_KEY` in prod; `?async=true` background sync used by UI breaks on Vercel Serverless due to unawaited promise in `enqueueBackgroundJob`. |
| **Coding Arena** | `CodingArenaDiscovery.tsx`, `CodingArenaWorkspace.tsx` (Monaco `/monaco/vs`) | `/api/problems/*`, `/api/arena/*`, `src/lib/sandbox/runner.ts` | PostgreSQL `Problem` (`1,460`), `AssessmentChallenge`, `UserProblemProgress` | `localStorage`: preferred lang, editor prefs, pane widths, unsaved drafts (`capabl_arena_*`) | **Blocked by configuration** | Production strictly fails closed (`503`) because `SANDBOX_API_URL` + `SANDBOX_API_SECRET` & external container service (`docker/sandbox-runner/`) are not deployed; Go/Rust unverified locally. |
| **Submissions** | `CodingArenaWorkspace.tsx`, `AssessmentsHub.tsx` | `/api/problems/submit`, `/api/arena/submit`, `/api/assessments/workplace` | PostgreSQL `ProblemSubmission`, `Submission`, `UserProblemProgress`, `TwinSkill` | None (DB persists `lastCode` & full submission records) | **Blocked by configuration** | DB persistence & hidden-test masking are implemented, but coding submission grading refuses to execute/save in prod until `SANDBOX_API_URL` is configured. |
| **Skill Assessments** | `AssessmentsHub.tsx` (`/assessments`) | `/api/assessments`, `/api/assessments/workplace`, `/api/assessments/workplace/generate` | PostgreSQL `AssessmentChallenge`, `Submission`, `DigitalTwin` | None | **Implemented but unverified** | Workplace scenario generation & AI rubric grading depend on Gemini API + remote DB (`maxDuration` unset); coding challenges within Assessments depend on `SANDBOX_API_URL`. |
| **AI Interview** | `InterviewWorkspace.tsx` (`/interview`) | `/api/interview`, `/api/interview/start`, `/api/interview/turn`, `/api/interview/complete` | PostgreSQL `InterviewSession`, `InterviewTurn`, `TwinActivityEvent` | None | **Implemented but unverified** | Works locally with PostgreSQL & Gemini; unverified under Vercel Serverless timeouts (`maxDuration` unset) and managed DB. Browser voice stays text-transcribed client-side. |
| **Analytics** | `CareerAnalyticsView.tsx` (`/analytics`) | `/api/analytics`, `src/lib/analytics/engine.ts`, `src/lib/dsa/progress.ts` | PostgreSQL (`DigitalTwin`, `Submission`, `ProblemSubmission`, `InterviewSession`, `EvidenceArtifact`, `TwinActivityEvent`) | None | **Implemented and verified** | Zero local storage or external service blockers at read time; requires remote PostgreSQL + `prisma generate` fix on deploy. |
| **Career Roadmap** | `CareerRoadmapView.tsx` (`/roadmap`) | `/api/roadmap`, `/api/roadmap/tasks`, `src/lib/roadmap/engine.ts` | PostgreSQL `CareerRoadmap`, `RoadmapMilestone`, `MilestoneTask` | None | **Implemented but unverified** | Task completion & deterministic/Gemini regeneration persist to DB; unverified on Vercel Serverless against remote DB and Gemini timeout budgets. |
| **Settings** | `SettingsView.tsx` (`/settings`) | `/api/settings`, `/api/settings/2fa/*`, `/api/demo/reset` | PostgreSQL `User` (profile, prefs, `passwordHash`, encrypted `twoFactorSecretEnc`, `backupHashes`) | None | **Blocked by configuration** | Requires `ENCRYPTION_KEY` in production for 2FA secret encryption/decryption and GitHub OAuth account management. |

---

## 9. Environment Variable Audit

All environment keys referenced across `.env.example`, `.env`, `src/`, `scripts/`, `docker/`, and `next.config.ts` (zero secret values shown):

| Variable | Referenced By | Classification | Current Local `.env` State | Vercel Production Note |
|---|---|---|---|---|
| `DATABASE_URL` | `prisma/schema.prisma`, `env.ts` | **Required for deployment** | Set (`localhost:5432/capabl`) | **Missing remote DB**; set pooled cloud PostgreSQL URL |
| `AUTH_SECRET` | `proxy.ts`, `env.ts`, Auth.js | **Required for deployment** | Set | Keep unique high-entropy prod secret (never reuse dev) |
| `AUTH_URL` | `env.ts`, `forgot-password`, `request-origin.ts` | **Required for deployment** | Set (`http://localhost:3000`) | Must change to `https://<prod-domain>` |
| `ENCRYPTION_KEY` | `crypto.ts`, `env.ts` | **Required for deployment** | **Missing / Unconfigured** | **Mandatory** (`64`-hex / `>=32` char) for OAuth tokens & 2FA |
| `GEMINI_API_KEY` | `src/lib/ai/client.ts` | **Required for specific features** | Set | Needed for AI Twin synthesis, resume AI, assessments, interview, roadmap |
| `SANDBOX_API_URL` | `runner.ts`, `languages.ts`, `env.ts` | **Required for specific features (Coding Arena)** | **Missing / Unconfigured** | HTTPS URL of externally hosted `docker/sandbox-runner/` |
| `SANDBOX_API_SECRET` | `runner.ts`, `docker/sandbox-runner/server.mjs`, `env.ts` | **Required for specific features (Coding Arena)** | **Missing / Unconfigured** | Shared HMAC/Bearer secret matching external container runner |
| `RESEND_API_KEY` | `mailer.ts`, `env.ts` | **Required for deployment** (checked by `env.ts`) | **Missing / Unconfigured** | Needed for production password reset delivery (`throws` without it) |
| `EMAIL_FROM` | `mailer.ts`, `env.ts` | **Required for deployment** (checked by `env.ts`) | **Missing / Unconfigured** | Verified Resend sender domain/address |
| `UPSTASH_REDIS_REST_URL` | `rate-limit.ts`, `env.ts` | **Required for deployment** (unless `RATE_LIMIT_BACKEND=postgres`) | **Missing / Unconfigured** | Preferred distributed Redis rate-limiter on Vercel |
| `UPSTASH_REDIS_REST_TOKEN` | `rate-limit.ts`, `env.ts` | **Required for deployment** (unless `RATE_LIMIT_BACKEND=postgres`) | **Missing / Unconfigured** | Upstash REST token |
| `RATE_LIMIT_BACKEND` | `rate-limit.ts`, `env.ts` | **Required for deployment** (if not using Upstash) | **Missing / Unconfigured** | Must be `"postgres"` if Upstash is omitted, else prod `enforceRateLimit` errors (`misconfigured`) |
| `GOOGLE_CLIENT_ID` | `auth.ts` | Required for specific features | Set | Must configure prod Google OAuth redirect URI |
| `GOOGLE_CLIENT_SECRET` | `auth.ts` | Required for specific features | Set | Keep in Vercel secret store |
| `GITHUB_CLIENT_ID` | `auth.ts`, `integrations/github` | Required for specific features | Set | Must configure prod GitHub OAuth callback URL |
| `GITHUB_CLIENT_SECRET` | `auth.ts`, `integrations/github` | Required for specific features | Set | Keep in Vercel secret store |
| `SANDBOX_PROVIDER` | `runner.ts`, `languages.ts` | Optional | Unset (defaults `capabl-runner`) | `"capabl-runner"` or `"judge0"` |
| `JUDGE0_API_URL` / `_KEY` / `_AUTH_TOKEN` | `judge0.ts`, `runner.ts`, `env.ts` | Optional | Unset | Alternative to `SANDBOX_API_URL` (lacks custom function harnesses) |
| `GEMINI_MODEL` | `src/lib/ai/client.ts` | Optional | Unset (defaults `gemini-3.5-flash`) | Override if pinning specific Gemini model ID |
| `CSP_ENFORCE` | `security/headers.ts`, `env.ts` | Optional (Recommended prod) | Unset (`Report-Only`) | Set `"true"` after confirming zero CSP violations |
| `JUDGE_DEMO_ENABLED` | `judge-seed.ts`, `env.ts` | Optional (Hackathon flag) | Set (`true`) | Set `"false"` for public launch unless demo wanted |
| `JUDGE_DEMO_EMAIL` / `_TTL_HOURS` | `judge-seed.ts`, `workspace.ts` | Optional | Unset (defaults apply) | Only relevant when `JUDGE_DEMO_ENABLED=true` |
| `NEXT_PUBLIC_APP_URL` | `src/app/layout.tsx` (:39) | Optional | Unset (falls back `localhost:3000`) | **Set to `https://<prod-domain>`** so OpenGraph/metadataBase is not localhost! |
| `GITHUB_TOKEN` | `src/lib/dsa/ingest` / `sources/exercism.ts` | Optional (Ingestion CLI/admin) | Unset | Higher GitHub API quota during DSA Exercism catalog sync |
| `DSA_TARGET_EASY` / `DSA_TARGET_MEDIUM` | `src/lib/dsa/ingest.ts` | Optional | Unset | Admin DSA catalog batch targets |
| `NEXTAUTH_SECRET` / `NEXTAUTH_URL` | `proxy.ts`, `request-origin.ts`, `env.ts` | Optional legacy fallback | Unset | Prefer `AUTH_SECRET` / `AUTH_URL` |
| `ALLOW_LOCAL_SANDBOX` | `runner.ts`, `env.ts` | **Development-only** | Set (`true`) | **MUST BE `"false"` / unset in Vercel** (forbidden in prod) |
| `SANDBOX_MAX_CONCURRENT` / `PORT` | `docker/sandbox-runner/server.mjs` | Sandbox worker config | Unset (used inside Docker worker) | Configure on external container host, not Vercel |
| `NODE_ENV` | Next.js / security modules | Platform-managed | Managed | Automatically `"production"` on Vercel |
| `SENTRY_DSN` | `.env.example` only | Missing / Unused | Unset | Referenced in `.env.example`, **not implemented in `src/`** |

---

## 10. Security Audit

- **Authentication & Route Protection:** Solid baseline. `src/proxy.ts` gates all 9 workspace/onboarding routes; API endpoints enforce `auth()` (`401`) and scope records by `session.user.id` (`requireAdminUser` protects `/api/problems/sync`).
- **Rate Limiting:** Fail-closed architecture (`Upstash Redis REST` or `PostgreSQL RateLimitBucket`) on auth registration, password reset, resume upload, arena execution, AI synthesis, interview turns, and demo endpoints. However, if deployed without Upstash AND without `RATE_LIMIT_BACKEND=postgres`, `resolveRateLimitBackend()` returns `"misconfigured"` in production and blocks requests!
- **Input Validation & File Upload Security:** Zod schemas validate API payloads (`src/lib/validation.ts`). Resume parser checks magic headers (`%PDF-`, ZIP `PK..`), MIME allowlist, size limits, and strips null bytes. Prompt injection mitigation wraps untrusted resume/repo/user inputs.
- **CSRF / Origin Validation Gap (Medium Risk):** `validateRequestOrigin()` (`src/lib/security/request-origin.ts`) is enforced on `forgot-password`, `reset-password`, `judge-demo`, `demo/reset`, `evidence/resume`, `integrations/github`, `problems/run`, `problems/submit`, `problems/sync`, `problems/recommendations/refresh`, `settings`, and `settings/2fa/*`, **but is NOT called** in earlier mutating routes (`arena/run`, `arena/submit`, `assessments/workplace`, `assessments/workplace/generate`, `auth/register`, `evidence` POST/DELETE, `interview/*`, `onboarding` PATCH, `roadmap` POST, `roadmap/tasks` PATCH, `twin/*`). Those rely solely on browser cookie `SameSite=Lax` + JSON `Content-Type` rather than explicit `Origin`/`Sec-Fetch-Site` validation.
- **CSP Enforcement Gap (Low/Medium Risk):** `src/lib/security/headers.ts` sets strict `X-Frame-Options: DENY`, `nosniff`, HSTS, and `Permissions-Policy`, but defaults CSP to **`Content-Security-Policy-Report-Only`** unless `CSP_ENFORCE=true`. `script-src` also includes `'unsafe-inline'`, and `connect-src 'self'` must be verified alongside `CSP_ENFORCE=true` so no legitimate browser feature is blocked.
- **Secret Handling & Sandbox Isolation:** Server-only secrets (`DATABASE_URL`, `AUTH_SECRET`, `GEMINI_API_KEY`, `SANDBOX_API_SECRET`) are kept server-side (`NEXT_PUBLIC_APP_URL` is the only `NEXT_PUBLIC_*` var). Sandbox runner refuses unauthenticated / local host execution in production (`runner.ts`), signs requests with `SANDBOX_API_SECRET` Bearer + HMAC-SHA256 replay window, and isolates container filesystem/network inside `docker/sandbox-runner/`.
- **Production Exposure Checks Before Public Launch:**
  1. Never reuse local `.env` secrets or leave `JUDGE_DEMO_ENABLED=true` unintentionally on public launch.
  2. Never set `ALLOW_LOCAL_SANDBOX=true` in production.
  3. Set `ENCRYPTION_KEY` before any production user signs in via OAuth or sets up 2FA.
