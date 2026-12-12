# CAPABL – Production Deployment Remediation Roadmap

**Date:** 2026-12-12
**Phase Type:** GSD Remediation Planning Only (Zero source/config/database edits made)
**Source Audit:** `.planning/deployment-audit/BACKEND-AUDIT.md` (Classification: `NOT READY`)
**Target Deployment:** Vercel (Web/App Router + API Route Handlers) + Neon PostgreSQL + External Container Sandbox (`docker/sandbox-runner/`) + Upstash Redis + Resend

---

## Dependency & Execution Graph

```
Phase 1: Database & Build Foundation
  [T1 Neon DB + Pooling] ──▶ [T2 Prisma Generate & Migrate Deploy] ──▶ [T12 Data Migration & Seed Preservation]
                                                                              │
Phase 2: Vercel Serverless Runtime & Security Infrastructure                  ▼
  [T3 after() & maxDuration]   [T5 ENCRYPTION_KEY]   [T6 Resend]   [T7 Upstash Redis]   [T8 Resume <= 4MB / Blob]
                                                                              │
Phase 3: External Coding Arena Sandbox                                        ▼
  [T4 Deploy docker/sandbox-runner/ (8 Languages) + SANDBOX_API_URL/SECRET]
                                                                              │
Phase 4: OAuth, Security Hardening & Env Documentation                        ▼
  [T9 OAuth Prod Callbacks & Flags] ──▶ [T10 CSRF Origin + CSP_ENFORCE=true] ──▶ [T11 Env Docs Alignment]
                                                                              │
Phase 5: End-to-End Verification & Launch Sign-Off                            ▼
  [T13 Clean Build + Production Smoke Matrix + Fail-Closed Drills]
```

**Strict Non-Negotiables:**
- Never drop or truncate existing PostgreSQL data (`26` users, `1,460` DSA `Problem` rows, `12` `AssessmentChallenge` rows, `15` `EvidenceArtifact` rows, `12` `InterviewSession` rows, `4` `CareerRoadmap` rows).
- Never allow `ALLOW_LOCAL_SANDBOX=true` or unsandboxed code execution in production.
- Never deploy with a changed `ENCRYPTION_KEY` or `AUTH_SECRET` against migrated ciphertexts without explicit re-encryption.
- Preserve every API contract, UI route (`14` pages), and all `8` Coding Arena languages (C, C++, Java, Python, JS, TS, Go, Rust).

---

## Detailed Task Breakdown (All 13 Required Areas)

### Task 1: Neon PostgreSQL Migration & Production Database Configuration
- **Priority:** P0 (Blocker — app cannot reach `localhost:5432`)
- **Dependencies:** None (First task)
- **Exact Files Affected:**
  - `prisma/schema.prisma` (`datasource db`: add `directUrl = env("DIRECT_URL")` alongside `url = env("DATABASE_URL")`)
  - `src/lib/db.ts` (verify `PrismaClient` production logging/pooling compatibility)
  - `src/lib/env.ts` (optional: add warning/check if `DATABASE_URL` in production lacks `sslmode=require` or uses `localhost`)
- **Required Changes:**
  1. Provision a **Neon PostgreSQL 16/17** project with a production branch (`main`) and a staging branch (`staging`).
  2. Configure **`DATABASE_URL`** to use Neon's **pooled** PgBouncer hostname (`-pooler...neon.tech/neondb?sslmode=require&pgbouncer=true&connection_limit=1` — keeps per-lambda Prisma pool size bounded under Vercel concurrency).
  3. Configure **`DIRECT_URL`** to use Neon's **direct (unpooled)** connection string for `prisma migrate deploy` and `pg_dump` / `pg_restore`.
- **External Services Required:** Neon (`neon.tech`) PostgreSQL 16/17.
- **Environment Variables Required:** `DATABASE_URL` (pooled), `DIRECT_URL` (direct).
- **Risks & Rollback Strategy:**
  - *Risk:* Serverless connection spikes exhausting PostgreSQL max connections if the unpooled URL is mistakenly put in `DATABASE_URL`.
  - *Risk:* Neon Free plan autoscales to zero after 5 min inactivity (`~500ms–1.5s` cold wake latency).
  - *Rollback:* Revert Vercel env `DATABASE_URL`/`DIRECT_URL` to pre-cutover Neon branch (`neonctl branches`) or restore from Neon PITR / Task 12 `pg_dump`.
- **Tests & Acceptance Criteria:**
  - `npx prisma migrate status` succeeds against Neon `DIRECT_URL`.
  - Runtime queries using `DATABASE_URL` (pooled) execute read/write operations concurrently without connection-exhaustion errors.

---

### Task 2: Prisma Generation & Migration Deployment on Vercel
- **Priority:** P0 (Blocker — clean Vercel install misses `.prisma/client`)
- **Dependencies:** Task 1 (`DIRECT_URL` available)
- **Exact Files Affected:**
  - `package.json` (`scripts.postinstall` / `scripts.prebuild` / `scripts.build`)
  - Optional `vercel.json` (only if explicit build/install overrides needed; prefer clean `package.json` scripts)
- **Required Changes:**
  1. Update `package.json` `"postinstall"` from `"npm run sync:monaco"` to `"prisma generate && npm run sync:monaco"` AND `"prebuild"` to `"prisma generate && npm run sync:monaco"` so Vercel always generates `@prisma/client` v6 (`6.19.3`) and copies `public/monaco/vs` (`17 MB`) reliably.
  2. Do **not** run destructive `prisma migrate dev` in production. Use **`npx prisma migrate deploy`** via CI or release command against `DIRECT_URL` before promoting Vercel traffic.
  3. Keep `prisma` and `@prisma/client` pinned to `6.19.3` per `.planning/PRISMA-V7-MIGRATION-NOTE.md`.
- **External Services Required:** Vercel Build System, Neon `DIRECT_URL`.
- **Environment Variables Required:** `DATABASE_URL`, `DIRECT_URL`.
- **Risks & Rollback Strategy:**
  - *Risk:* Running `prisma migrate deploy` during every Vercel preview build could mutate a shared DB if preview deployments share `DIRECT_URL`.
  - *Mitigation:* Point Vercel Preview environments to a separate Neon `staging` branch or run `prisma migrate deploy` exclusively in a gated release step/workflow targeting production `DIRECT_URL`.
  - *Rollback:* Restore previous immutable Vercel deployment (`vercel rollback`) + restore Neon PITR snapshot if an additive migration must be reversed.
- **Tests & Acceptance Criteria:**
  - Clean-directory simulation (`rm -rf node_modules .next && npm ci && npm run build`) exits `0` with `public/monaco/vs` present and `.prisma/client` containing all `28` models (`REQUIRED_PRISMA_DELEGATES` pass).

---

### Task 12: Database Seeding & Preservation of Existing DSA Problems & Assessment Data
*(Executed immediately after Tasks 1 & 2, before switching traffic)*
- **Priority:** P0 (Data Preservation Guarantee)
- **Dependencies:** Task 1 & Task 2 (`14` migrations applied on empty Neon DB)
- **Exact Files Affected:**
  - Read-only / operational use of: `prisma/schema.prisma`, `scripts/ingest-dsa-problems.ts`, `src/lib/assessments/catalog.ts` (`CODING_CHALLENGES_SEED` + `WORKPLACE_SCENARIOS_SEED`)
  - Optional ops script or `package.json` `"db:seed:catalog"` script (non-destructive idempotent upserts if needed)
- **Required Changes (Zero Data Loss Migration SOP):**
  1. **Mandatory Pre-Migration Backup of Local PostgreSQL:**
     ```bash
     pg_dump "$LOCAL_DATABASE_URL" --format=custom --no-owner --no-acl --file="capabl_local_pre_neon_$(date +%Y%m%d_%H%M%S).dump"
     ```
  2. **Choose Promotion Path (explicitly preserving `Problem` & `AssessmentChallenge` data):**
     - **Path A (Full Preservation — Recommended if keeping existing accounts/twins/history):** Apply `npx prisma migrate deploy` to Neon `DIRECT_URL`, then run data-only restore of the dump (`pg_restore --data-only --disable-triggers --no-owner --no-acl --dbname="$NEON_DIRECT_URL" ...`) OR full restore onto empty DB followed by `prisma migrate status`. Note: Existing encrypted `Account` / `User.twoFactorSecretEnc` ciphertext requires either preserving the original encryption derivation or running Task 5's re-encryption script if changing secrets.
     - **Path B (Clean Launch + Full Curated Problem & Challenge Bank — Recommended if local users are test data):** Apply `npx prisma migrate deploy` to Neon, then copy ONLY catalog tables (`ProblemSource`, `Problem`, `ProblemTopic`, `_ProblemToProblemTopic`, `AssessmentChallenge`) from local PostgreSQL via `pg_dump --data-only --table=...` + `pg_restore` (instant, zero HuggingFace/Codeforces network flakiness, preserves exact `1,460` rows: `1,420` runnable `968 Easy / 452 Medium` + `40` metadata-only AtCoder + `12` assessments!).
     - Fallback verification: `scripts/ingest-dsa-problems.ts` and runtime `ensureChallengesSeeded()` remain available for incremental syncs.
  3. Verify `ProblemSyncJob` cursor and all PostgreSQL sequence/count invariants after restore.
- **External Services Required:** Neon PostgreSQL.
- **Environment Variables Required:** `DIRECT_URL`, optional `GITHUB_TOKEN` (only if re-running `ingest-dsa-problems.ts`).
- **Risks & Rollback Strategy:**
  - *Risk:* Re-running `ingest-dsa-problems.ts` online fetches external HuggingFace/GitHub APIs (`40`–`200` batches) which could rate-limit or lag, whereas `pg_dump --table` guarantees bit-identical preservation of all `1,460` verified problems and test cases.
  - *Rollback:* Local `.dump` file remains untouched; Neon branch reset (`neonctl branches reset`) takes seconds.
- **Tests & Acceptance Criteria:**
  - Row counts on Neon match expected baseline: `Problem = 1460` (`isRunnable = true`: `1420` = `968` Easy + `452` Medium, `metadataOnly = true`: `40`), `AssessmentChallenge = 12`, `ProblemTopic = 25` (`tests/dsa-catalog-integrity.test.ts` passes against Neon staging).

---

### Task 3: Vercel-Compatible Background Job Execution
- **Priority:** P0 (Runtime Bug — Onboarding GitHub Sync & Twin Synthesis silently freeze on Vercel)
- **Dependencies:** Task 1
- **Exact Files Affected:**
  - `src/lib/jobs/runner.ts` (`enqueueBackgroundJob`, `recoverStalledJobs`)
  - `src/app/api/integrations/github/route.ts` (add `export const maxDuration = 60;` or `120`)
  - `src/app/api/twin/synthesize/route.ts` (add `export const maxDuration = 60;` or `120`)
  - Long-running synchronous AI/ingestion routes:
    - `src/app/api/roadmap/route.ts` (`export const maxDuration = 60;`)
    - `src/app/api/assessments/workplace/generate/route.ts` (`export const maxDuration = 60;`)
    - `src/app/api/assessments/workplace/route.ts` (`export const maxDuration = 60;`)
    - `src/app/api/interview/start/route.ts`, `turn/route.ts`, `complete/route.ts` (`export const maxDuration = 60;`)
    - `src/app/api/problems/submit/route.ts`, `src/app/api/arena/submit/route.ts` (`export const maxDuration = 60;`)
    - `src/app/api/problems/sync/route.ts` (`export const maxDuration = 300;`)
  - `src/hooks/useIntegrationSync.ts` (verify timeout/polling behavior remains compatible)
- **Required Changes:**
  1. In `src/lib/jobs/runner.ts`, replace the unawaited `void (async () => { ... })()` IIFE inside `enqueueBackgroundJob()` with Next.js 16's built-in `after()` imported from `"next/server"` (verified present in `node_modules/next/dist/server/after/after.js`):
     ```ts
     const executeTask = async () => { /* existing try/catch updating BackgroundJob */ };
     try {
       after(executeTask);
     } catch {
       // Fallback only outside Next.js request scope (e.g. Vitest unit tests)
       void executeTask();
     }
     ```
  2. Export `export const maxDuration = ...;` on async job routes and AI/sandbox routes so Vercel Fluid Compute (`300s` Hobby max / `800s` Pro max) keeps the lambda alive until `after()` finishes DB & Gemini updates.
  3. Preserve the existing `/api/integrations/github?async=true` and `/api/twin/synthesize?async=true` HTTP `202` JSON contract (`{ queued: true, job, deduplicated }`) and `GET /api/jobs/[id]` polling unchanged.
- **External Services Required:** Vercel Fluid Compute (enabled by default on modern Vercel projects; verify enabled in Vercel Project Settings).
- **Environment Variables Required:** None new (`GEMINI_API_KEY`, `DATABASE_URL` already used).
- **Risks & Rollback Strategy:**
  - *Risk:* If a job exceeds `maxDuration` (`60s`–`300s`), `BackgroundJob` stays `"running"` until `recoverStalledJobs` expires it after 5 minutes.
  - *Mitigation:* Set `maxDuration = 120` (within Hobby `300s` limit), add structured job timing logs (`logger`), and consider reducing `recoverStalledJobs` threshold from 5 min to `maxDuration + 30s` (e.g. `180_000ms`) so stalled jobs surface error recovery faster.
  - *Rollback:* Client also supports non-async synchronous calls (`POST /api/twin/synthesize` without `?async=true`); revert commit if unexpected Next.js edge runtime conflict arises.
- **Tests & Acceptance Criteria:**
  - Unit tests in `tests/` verify `enqueueBackgroundJob` schedules via `after()` when mocked in request scope AND still runs cleanly in Vitest outside request scope.
  - Live Vercel preview deployment smoke test: trigger `POST /api/integrations/github?async=true` and `POST /api/twin/synthesize?async=true`, poll `/api/jobs/[id]`, confirm transition `running` → `completed` (`progress: 100`) and persisted `EvidenceArtifact` / `DigitalTwin` rows.

---

### Task 4: External Multi-Language Coding Arena Sandbox Deployment
- **Priority:** P0 (Blocker — Coding Arena returns `503 SANDBOX_UNAVAILABLE` in prod)
- **Dependencies:** None (Can deploy in parallel with Phase 1–2, wired into Vercel env in Phase 3)
- **Exact Files Affected:**
  - `docker/sandbox-runner/Dockerfile` & `docker/sandbox-runner/server.mjs` (already implemented; optionally tighten memory/CPU env defaults for Java/Rust concurrent compiles)
  - `docker/sandbox-runner/README.md` (add concrete Fly.io / VM reverse-proxy HTTPS deployment recipe)
  - `src/lib/sandbox/runner.ts` & `src/lib/sandbox/languages.ts` (verify timeouts align cleanly with `docker/sandbox-runner` + Vercel route `maxDuration`)
- **Required Changes:**
  1. **Select Deployment Host with Verified Isolation:**
     - **Recommended Option A (Strongest Security — Docker on Dedicated VM / AWS ECS / Fly.io + Caddy/TLS Private Proxy):** Run `docker/sandbox-runner/` with explicit kernel isolation flags:
       `--read-only --tmpfs /tmp:rw,nosuid,nodev,size=128m --network=none --cap-drop=ALL --security-opt=no-new-privileges:true --user 10001:10001 --cpus="1.0" --memory="512m" --memory-swap="512m" --pids-limit=32`
       behind HTTPS TLS termination (`Caddy` / Cloud LB) forwarding `https://<sandbox-domain>` → `127.0.0.1:8080`.
     - **Option B (Serverless Container — Google Cloud Run):** Fast HTTPS deploy of `docker/sandbox-runner/Dockerfile`, UID `10001`, gVisor container runtime, **MUST configure `--vpc-egress=all-traffic` into a VPC with deny-all outbound internet firewall rule** so untrusted user code cannot make external HTTP calls (since Cloud Run lacks `--network=none` flag). Allocate `1 vCPU` / `1 GiB` RAM for Rust/Java/Go compilation headroom.
  2. Configure identical `SANDBOX_API_SECRET` (`openssl rand -hex 32`) on BOTH the container runner and Vercel Production Env, and set `SANDBOX_API_URL=https://<sandbox-endpoint>`.
  3. Set `SANDBOX_PROVIDER="capabl-runner"` and ensure `ALLOW_LOCAL_SANDBOX="false"` (unset on Vercel).
- **External Services Required:** Dedicated container runtime (Fly.io / Cloud Run with zero-egress VPC / DigitalOcean / AWS VM with Docker).
- **Environment Variables Required:** `SANDBOX_API_URL`, `SANDBOX_API_SECRET`, `SANDBOX_PROVIDER="capabl-runner"`, `SANDBOX_MAX_CONCURRENT="4"`–`"8"`, `ALLOW_LOCAL_SANDBOX="false"`.
- **Risks & Rollback Strategy:**
  - *Risk:* Heavy parallel Rust/Java compilation OOMs a `256 MB` container. Allocate at least `512 MB–1 GB` container RAM while keeping per-child resource caps enforced in `server.mjs`.
  - *Risk:* Clock skew `> 60s` between Vercel and container fails HMAC replay check. Ensure NTP synced (standard on cloud VMs/Cloud Run).
  - *Rollback:* Clearing/removing `SANDBOX_API_URL` triggers automatic fail-closed `503` protection (`TwinSkill` never receives false passes).
- **Tests & Acceptance Criteria:**
  - `GET $SANDBOX_API_URL/health` → `200 { ok: true }`.
  - `GET $SANDBOX_API_URL/capabilities` (with `Bearer $SANDBOX_API_SECRET`) → returns `"available": true` for all **8** languages (`c`, `cpp`, `java`, `python`, `javascript`, `typescript`, `go`, `rust`).
  - Unsigned `POST $SANDBOX_API_URL` returns `401`.
  - Egress/network probe inside submitted test program (e.g., Python `urllib` / Node `fetch` to external IP) fails inside sandbox.
  - All 8 languages execute sample tests + hidden-test submit + timeout/compile-error/runtime-error cases end-to-end from deployed Vercel `/arena`.

---

### Task 5: Production Encryption Key Management
- **Priority:** P0 (Blocker — `crypto.ts` & `env.ts` throw in prod without `ENCRYPTION_KEY`)
- **Dependencies:** Task 1 (must align if migrating encrypted rows from local DB)
- **Exact Files Affected:**
  - `src/lib/security/crypto.ts` (read-only verification; optionally add a one-off CLI key-rotation helper script if migrating local `.env` ciphertexts)
  - `src/lib/env.ts` (already enforces `ENCRYPTION_KEY.length >= 32`)
- **Required Changes:**
  1. Generate a fresh cryptographically random 64-char hex key (`openssl rand -hex 32`) for Vercel Production (`ENCRYPTION_KEY`) and a separate 32-byte key for `AUTH_SECRET` (`openssl rand -base64 32`).
  2. **CRITICAL Ciphertext Continuity Check:** Because local `.env` lacked `ENCRYPTION_KEY`, `crypto.ts` derived the dev AES key from SHA-256 of local `AUTH_SECRET`. If Path A (Full User DB Migration) is used AND any existing local user linked GitHub or enabled 2FA (`enc:v1:...`), either:
     - Re-encrypt `Account.access_token/refresh_token/id_token` & `User.twoFactorSecretEnc` with the new production `ENCRYPTION_KEY` via an offline migration script prior to launch, **OR**
     - Force re-auth/re-link (`needsReconnect = true`) for migrated dev test accounts, while issuing clean `ENCRYPTION_KEY` from day 1 for production accounts.
  3. Store `ENCRYPTION_KEY` strictly in Vercel Sensitive Environment Variables (Production + Preview separated). Never commit to Git or logs.
- **External Services Required:** Vercel Secrets Management.
- **Environment Variables Required:** `ENCRYPTION_KEY` (`64` hex chars), `AUTH_SECRET` (`32+` byte base64).
- **Risks & Rollback Strategy:**
  - *Risk:* Rotating `ENCRYPTION_KEY` without re-encrypting DB rows breaks decryption of all existing GitHub OAuth tokens (`decryptSecret` throws) and user 2FA logins.
  - *Rollback:* Retain old `ENCRYPTION_KEY` in secure secret vault to run dual-key decryption/re-encryption if ever rotated.
- **Tests & Acceptance Criteria:**
  - `validateEnvironment({ ...prodEnv })` passes `ENCRYPTION_KEY` check with `0` errors.
  - Enable 2FA (`POST /api/settings/2fa/setup` → `verify` → credential login with TOTP → `disable`) and link GitHub OAuth (`Account.access_token` starts with `enc:v1:`) on deployed Neon DB cleanly.

---

### Task 6: Resend Email Integration
- **Priority:** P0 (Blocker — `env.ts` & `mailer.ts` fail in prod without Resend config)
- **Dependencies:** Verified domain DNS access
- **Exact Files Affected:**
  - `src/lib/email/mailer.ts` (verify Resend API error logging redaction — no tokens leaked)
  - `src/app/api/auth/forgot-password/route.ts` (already handles `sendPasswordResetEmail` cleanly)
- **Required Changes:**
  1. Create Resend account (`resend.com`), add sending domain (e.g., `mail.capabl.app` or root domain), and publish required **SPF, DKIM, and DMARC** DNS records until Resend status is **Verified**.
  2. Generate a restricted sending-only `RESEND_API_KEY` and set `EMAIL_FROM="CAPABL <no-reply@your-verified-domain>"` in Vercel Production Env.
- **External Services Required:** Resend (`resend.com`), Domain DNS provider (Cloudflare/Namecheap/Route53/Vercel DNS).
- **Environment Variables Required:** `RESEND_API_KEY`, `EMAIL_FROM`.
- **Risks & Rollback Strategy:**
  - *Risk:* Using unverified `@gmail.com` or `example.com` causes Resend HTTP `403/422` rejections, silently dropping password resets (`forgot-password/route.ts` logs generic error).
  - *Rollback:* Update `EMAIL_FROM` to a Resend-verified subdomain or swap API key immediately in Vercel Env + redeploy.
- **Tests & Acceptance Criteria:**
  - Trigger `POST /api/auth/forgot-password` in staging/production for a test user → receive real reset link email → complete password reset on `/auth/reset?token=...` → verify old JWT session is invalidated (`passwordUpdatedAt` check) and new password signs in.

---

### Task 7: Upstash Redis Rate Limiting
- **Priority:** P0 (Blocker — `rate-limit.ts` returns `"misconfigured"` in prod without Upstash or `RATE_LIMIT_BACKEND=postgres`)
- **Dependencies:** None
- **Exact Files Affected:**
  - `src/lib/security/rate-limit.ts` (verify `resolveRateLimitBackend()` and `checkUpstashRateLimit()`; also confirm behavior if Upstash transiently fails in prod — inspect lines 100–255 before editing if tuning fail-open/Postgres fallback)
  - `src/lib/env.ts`
- **Required Changes:**
  1. Provision an **Upstash Redis** regional database co-located near Vercel's serverless region (e.g., `us-east-1` / `iad1`).
  2. Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` into Vercel Environment Variables, and set `RATE_LIMIT_BACKEND="upstash"`.
  3. Optionally keep Neon `RateLimitBucket` cleanup / fallback resilient in `rate-limit.ts`.
- **External Services Required:** Upstash (`upstash.com`) Serverless Redis (or Vercel Marketplace Upstash integration).
- **Environment Variables Required:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_BACKEND="upstash"`.
- **Risks & Rollback Strategy:**
  - *Risk:* Upstash Free tier `500K commands/mo` or network outage could exhaust/fail rate-limit checks (`3` commands per pipeline = ~166K protected requests/month on Free tier).
  - *Rollback:* Instant env toggle in Vercel (`RATE_LIMIT_BACKEND="postgres"` and clear Upstash vars) switches immediately to PostgreSQL `RateLimitBucket` atomic UPSERT fallback with zero code changes.
- **Tests & Acceptance Criteria:**
  - Burst `6` rapid requests to `/api/auth/forgot-password` → 6th returns HTTP `429` with `X-RateLimit-Limit`, `X-RateLimit-Remaining: 0`, and `Retry-After` headers; Upstash dashboard logs key increments (`auth-forgot-password:*` / IP keys).

---

### Task 8: Resume Upload Compatibility with Vercel Limits
- **Priority:** P1 (Functional Reliability — `10 MB` app limit > `4.5 MB` Vercel limit)
- **Dependencies:** Task 1 (DB ready), Task 3 (`maxDuration` for Gemini parsing)
- **Exact Files Affected:**
  - `src/lib/parsers/resume.ts` (`MAX_RESUME_BYTES`)
  - `src/app/api/evidence/resume/route.ts` (size check + `export const maxDuration = 60;` + explicit friendly message)
  - `src/components/onboarding/OnboardingWizard.tsx` (client-side pre-flight size validation + copy)
  - `src/components/settings/SettingsView.tsx` (client-side pre-flight size validation + copy)
  - *(Optional if `10 MB` must be kept on Hobby: add `@vercel/blob` client-direct upload + server fetch-and-delete)*
- **Required Changes (Recommended Clean Option A — Zero Extra Storage Cost, Preserves Privacy):**
  1. Lower `MAX_RESUME_BYTES` safely to **`4 * 1024 * 1024` (`4 MB`)** (comfortably under Vercel's hard `4.5 MB` multipart/body limit after headers/overhead) and update UI validation & error copy (`"up to 4MB"`) in `OnboardingWizard.tsx`, `SettingsView.tsx`, `resume.ts`, and `/api/evidence/resume/route.ts`. *(Resumes are text documents; typical PDF/DOCX resumes are 80 KB–1.5 MB.)*
  2. Add client-side `file.size > MAX_RESUME_BYTES` check before `fetch("/api/evidence/resume")` so users get immediate inline guidance instead of an ugly platform `413 FUNCTION_PAYLOAD_TOO_LARGE`.
  3. Add `export const maxDuration = 60;` to `src/app/api/evidence/resume/route.ts`.
  *(Alternative Option B if 10 MB PDFs are strictly required: upgrade to Vercel Pro Performance + `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1` for 20 MiB bodies, OR use temporary `@vercel/blob` client upload -> server fetch/parse -> immediate `del(blobUrl)` to preserve zero raw-file retention.)*
- **External Services Required:** None for Option A (`4 MB` inline memory parsing); `@vercel/blob` if Option B chosen.
- **Environment Variables Required:** None for Option A.
- **Risks & Rollback Strategy:**
  - *Risk:* Reducing limit from `10 MB` to `4 MB` rejects bloated image-heavy Canva resumes (`>4 MB`), though Vercel platform already rejects `>4.5 MB` with raw HTML/JSON `413` anyway.
  - *Rollback:* Flip `MAX_RESUME_BYTES` or adopt Vercel Blob client upload cleanly without changing DB schema (`EvidenceArtifact.metadata`).
- **Tests & Acceptance Criteria:**
  - Upload valid `<4 MB` PDF and DOCX resumes via `/onboarding` and `/settings` on Vercel → HTTP `200`, parsed structured profile JSON saved in PostgreSQL `EvidenceArtifact.metadata`, zero local disk writes.
  - Select `>4 MB` file in UI → blocked gracefully client-side with clear message; server rejects `>4 MB` with clean JSON `413` + friendly message.

---

### Task 9: OAuth Production Callback Configuration & Deployment Flags
- **Priority:** P0 (Auth Blocker in Production)
- **Dependencies:** Vercel production domain / URL assigned
- **Exact Files Affected:**
  - Vercel Environment Variables (`AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `JUDGE_DEMO_ENABLED`, `ALLOW_LOCAL_SANDBOX`)
  - No mandatory `src/` edits required (`src/lib/auth.ts`, `src/proxy.ts`, and `src/app/layout.tsx` already read these env vars dynamically).
- **Required Changes:**
  1. Set `AUTH_URL="https://<your-prod-domain>"` and `NEXT_PUBLIC_APP_URL="https://<your-prod-domain>"` (fixes OpenGraph/metadataBase localhost fallback in `src/app/layout.tsx`).
  2. In **Google Cloud Console → OAuth 2.0 Client**:
     - Authorized JavaScript origins: `https://<your-prod-domain>`
     - Authorized redirect URI: `https://<your-prod-domain>/api/auth/callback/google`
     - Publish consent screen from Testing → Production (otherwise non-test Google users are blocked!).
  3. In **GitHub Developer Settings → OAuth App** (recommended: create dedicated Prod GitHub OAuth App separate from local dev):
     - Homepage URL: `https://<your-prod-domain>`
     - Authorization callback URL: `https://<your-prod-domain>/api/auth/callback/github`
  4. Explicitly set `JUDGE_DEMO_ENABLED="false"` for public launch (or `"true"` only on dedicated demo/judge previews) and ensure `ALLOW_LOCAL_SANDBOX="false"`.
- **External Services Required:** Google Cloud Console OAuth, GitHub OAuth Apps.
- **Environment Variables Required:** `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `JUDGE_DEMO_ENABLED`, `ALLOW_LOCAL_SANDBOX`.
- **Risks & Rollback Strategy:**
  - *Risk:* GitHub OAuth Apps only support ONE callback URL per Client ID; overwriting the local dev OAuth app's callback URL breaks local `http://localhost:3000` dev. Always register a **second GitHub OAuth App** for production!
  - *Rollback:* Update redirect URI or rotate OAuth Client ID/Secret in Vercel Env immediately.
- **Tests & Acceptance Criteria:**
  - Sign in with Google OAuth (`/auth` → Google → `/dashboard`) succeeds and links `Account` row in Neon with encrypted `enc:v1:` tokens.
  - Connect GitHub from `/onboarding` or `/settings` → syncs real repositories without `"redirect_uri_mismatch"`.
  - When `JUDGE_DEMO_ENABLED="false"`, `POST /api/auth/judge-demo` returns `403 JUDGE_DEMO_DISABLED`.

---

### Task 10: Security Hardening & CSP Enforcement
- **Priority:** P1 (Pre-Public Launch Hardening)
- **Dependencies:** Tasks 4, 8, 9 deployed on staging/preview first to verify zero CSP/Origin false positives
- **Exact Files Affected:**
  - `14` mutating API route handlers currently lacking `validateRequestOrigin(req)`:
    - `src/app/api/arena/run/route.ts`
    - `src/app/api/arena/submit/route.ts`
    - `src/app/api/assessments/workplace/route.ts`
    - `src/app/api/assessments/workplace/generate/route.ts`
    - `src/app/api/auth/register/route.ts`
    - `src/app/api/evidence/route.ts` (`POST` & `DELETE`)
    - `src/app/api/interview/start/route.ts`
    - `src/app/api/interview/turn/route.ts`
    - `src/app/api/interview/complete/route.ts`
    - `src/app/api/onboarding/route.ts` (`PATCH`)
    - `src/app/api/roadmap/route.ts` (`POST`)
    - `src/app/api/roadmap/tasks/route.ts` (`PATCH`)
    - `src/app/api/twin/recalculate/route.ts` (`POST`)
    - `src/app/api/twin/synthesize/route.ts` (`POST`)
  - `src/lib/security/headers.ts` (audit `CSP_ENFORCE=true` compatibility with Monaco `/monaco/vs` workers, Google Fonts, `PublicTwinProfileView`, and Next.js inline hydration scripts)
  - Optional: add startup/health check test verifying `validateEnvironment()` with full prod env
- **Required Changes:**
  1. Add `const originCheck = validateRequestOrigin(req); if (!originCheck.valid) return invalidOriginResponse();` to all `14` mutating route handlers so **41/41 API routes** enforce uniform origin/CSRF protection.
  2. Deploy initially with `CSP_ENFORCE="false"` (`Content-Security-Policy-Report-Only`) on Vercel Preview, browse all `14` routes (especially `/arena` Monaco Web Workers, `/auth` QR code data URLs, `/interview`, `/analytics` Recharts) confirming **0 CSP console violations**.
  3. Set `CSP_ENFORCE="true"` in Vercel Production Env so `Content-Security-Policy` switches from Report-Only to enforced.
  4. Verify `next/font` + Tailwind + Monaco work cleanly under enforced CSP (adjust `headers.ts` only if any verified third-party asset requires an explicit allowlist entry).
- **External Services Required:** None.
- **Environment Variables Required:** `CSP_ENFORCE="true"`.
- **Risks & Rollback Strategy:**
  - *Risk:* Setting `CSP_ENFORCE="true"` before browser testing could block a script/worker/style source (e.g., Monaco worker or external avatar image).
  - *Rollback:* Instant env toggle `CSP_ENFORCE="false"` reverts header to `Content-Security-Policy-Report-Only` cleanly.
- **Tests & Acceptance Criteria:**
  - Cross-origin `POST` (`Origin: https://evil.example` or `Sec-Fetch-Site: cross-site`) returns `403 INVALID_ORIGIN` across all mutating endpoints.
  - `curl -I https://<prod-domain>/arena` shows `Content-Security-Policy` (not `-Report-Only`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, and `Referrer-Policy`.
  - Zero CSP console errors in Chrome DevTools across all 14 routes.

---

### Task 11: Production Environment Variable Documentation Alignment
- **Priority:** P2 (Operational Accuracy & Maintainability)
- **Dependencies:** Tasks 1–10 finalized
- **Exact Files Affected:**
  - `.env.example`
  - `.planning/PRODUCTION-CHECKLIST.md`
  - `.planning/arena-multilanguage/DEPLOYMENT.md`
- **Required Changes:**
  1. Add missing production variables discovered in audit to `.env.example` & checklists: `DIRECT_URL`, `NEXT_PUBLIC_APP_URL`, `GEMINI_MODEL`.
  2. Clarify `SENTRY_DSN` in `.env.example` (either mark as *"Reserved / Future — not currently wired in `src/`"* or wire `@sentry/nextjs` only if explicitly requested later).
  3. Update resume upload limit notes (`4 MB` on serverless unless Blob enabled) and Prisma build/migrate steps (`DIRECT_URL` + `prisma generate`).
- **External Services Required:** None.
- **Environment Variables Required:** Documented in full checklist below.
- **Risks & Rollback Strategy:** Documentation-only; zero runtime risk.
- **Tests & Acceptance Criteria:** Every variable read via `process.env.*` in `src/`, `prisma/`, `scripts/`, `docker/` appears in `.env.example` with accurate required/optional guidance and zero secret values.

---

### Task 13: Production Build, Deployment & Runtime Verification
- **Priority:** P0 (Final Release Gate)
- **Dependencies:** Tasks 1–12 complete
- **Exact Files Affected:** None (Verification only; outputs logged to GSD & Gravitas verification artifacts)
- **Required Changes / Verification Suite:**
  1. **Local Clean-Build & Test Gate:**
     - `npm ci && npx prisma generate && npx tsc --noEmit && npm run lint && npm test && npm run build`
  2. **Production Validation Check:**
     - Execute `validateEnvironment()` against production env schema (`0` errors, `0` unintended warnings).
  3. **Live Vercel Production Smoke Matrix (Real Accounts & Real Neon DB):**
     - **Public routes:** `/`, `/about-project`, `/auth`, `/auth/reset`, `/twin/[handle]` (public + verify private profile returns `404`).
     - **Auth & 2FA:** Register → sign out → sign in → enable TOTP 2FA → sign out → sign in with TOTP → `forgot-password` via Resend → `/auth/reset` → verify old session revoked.
     - **Onboarding & Resume & GitHub:** Complete onboarding wizard, upload `<4 MB` PDF resume (`EvidenceArtifact` persisted), link GitHub OAuth & run `?async=true` sync (`BackgroundJob` completes `100%`), synthesize Digital Twin (`?async=true` completes `100%`).
     - **Coding Arena (`8` Languages):** Verify `/arena` language selector shows all `8` languages (`C`, `C++`, `Java`, `Python`, `JS`, `TS`, `Go`, `Rust`), run **Run Sample Tests** (`durationMs` + output, Twin NOT updated), run **Submit & Save Score** (pass + wrong answer + compile error + runtime error + infinite loop TLE, hidden tests masked in response, passing verified submission persists & updates `TwinSkill`). Also verify sandbox fail-closed `503` behavior when sandbox endpoint is unavailable.
     - **Workplace Assessments, AI Interview, Analytics, Roadmap, Settings:** Generate custom workplace scenario & submit, complete 5-turn Aria interview, export/inspect `/analytics`, toggle roadmap task & regenerate roadmap, update public handle & profile in `/settings`.
     - **Security:** Confirm `CSP_ENFORCE=true` has zero console errors, `429` rate limit triggers cleanly, and `JUDGE_DEMO_ENABLED=false` returns `403`.
- **External Services Required:** All production services live (Vercel, Neon, Container Sandbox, Upstash, Resend, Google/GitHub OAuth, Gemini).
- **Environment Variables Required:** Full production checklist.
- **Risks & Rollback Strategy:**
  - *Rollback:* Keep previous Vercel deployment alias + Neon pre-cutover PITR/branch snapshot ready for `<2 min` rollback.
- **Tests & Acceptance Criteria:** Zero blocking errors, `100%` smoke matrix pass on live Vercel URL against Neon + external sandbox container, Gravitas `VERDICT: PASS`.

---

## Summary Deliverables

### 1. Final Deployment Architecture

```
                         HTTPS (TLS)
   [ User Browser ] ─────────────────────▶ [ Vercel Edge Network + CDN ]
    - Monaco /monaco/vs (17MB static)          │
    - React 19 / Next.js 16 SSR                ├─▶ [ src/proxy.ts (JWT Edge/Node gate) ]
    - localStorage (Arena UI/drafts only)      │
                                               ▼
                                    [ Vercel Fluid Compute ]
                                    Next.js 16 App Router (14 pages, 41 API routes)
                                    after() background jobs + maxDuration
                                      │          │          │          │
          ┌───────────────────────────┘          │          │          └──────────────────────────┐
          ▼                                      ▼          ▼                                     ▼
 [ Neon PostgreSQL 16/17 ]           [ Upstash Redis ]  [ Resend API ]             [ External Container Host ]
 - Pooled DATABASE_URL (app)          - REST RateLimit   - Password resets          (Fly.io / Cloud Run / VM)
 - Direct DIRECT_URL (migrations)                       (Verified domain)           - docker/sandbox-runner/
 - 28 models, 1,460 DSA problems                                                    - Bearer + HMAC-SHA256 auth
                                                                                    - --network=none / read-only
                                    + External HTTPS APIs:                          - GCC C17, G++ C++20, Java 21,
                                      - Google Gemini API (@google/genai)             Python 3.12, Node 22, tsc,
                                      - Google OAuth & GitHub OAuth/Octokit           Go 1.23+, Rust stable
```

---

### 2. Ordered Implementation Phases

| Phase | Tasks | Goal | Gate to Proceed |
|---|---|---|---|
| **Phase 1: Database & Build Foundation** | Tasks `1`, `2`, `12` | Neon Postgres provisioned, `prisma generate` automated in `package.json`, `14` migrations deployed, all `1,460` DSA problems & `12` challenges preserved cleanly via backup/restore | Neon row counts & `prisma migrate status` clean |
| **Phase 2: Serverless Runtime & Secret Infra** | Tasks `3`, `5`, `6`, `7`, `8` | `after()` + `maxDuration` in jobs/AI routes, `ENCRYPTION_KEY`, Resend verified domain, Upstash Redis active, `4 MB` resume cap aligned with Vercel | Preview deploy jobs complete (`100%`), `429` & email reset pass |
| **Phase 3: External Coding Sandbox** | Task `4` | `docker/sandbox-runner/` deployed externally over HTTPS with strict network/rootfs/UID isolation; all `8` languages verified via `/capabilities` & live runs | All `8` languages compile/run; network egress blocked; `503` fail-closed verified |
| **Phase 4: OAuth, Hardening & Docs** | Tasks `9`, `10`, `11` | Prod Google & GitHub OAuth callbacks, `NEXT_PUBLIC_APP_URL`/`AUTH_URL`, uniform `validateRequestOrigin()` across all `41` APIs, `CSP_ENFORCE=true`, aligned env docs | Zero CSP violations, `403 INVALID_ORIGIN` on cross-site calls, OAuth round-trip green |
| **Phase 5: Verification & Cutover** | Task `13` | Clean-clone build, Vitest suite, full end-to-end production smoke matrix on live Vercel URL | Gravitas `VERDICT: PASS` & human sign-off |

---

### 3. External Services & Estimated Costs (Verified vs. Estimates)

> **Transparency Note:** Prices marked **Verified** were retrieved from provider pricing documentation on `2026-12-12`; usage totals and unqueried provider usage (Gemini API tokens, domain registration) are explicitly marked **Estimate**.

| Service | Tier for MVP / Low Traffic | Verified Pricing (Published Tiers) | Estimated Monthly Total |
|---|---|---|---|
| **Vercel** | **Hobby** (non-commercial) or **Pro** (commercial SaaS) | **Verified:** Hobby **`$0/mo`** (`4 Active CPU hrs`, `360 GB-hrs`, `1M invocations`, `maxDuration` up to `300s`). Pro **`$20/mo/seat`** (includes `$20` credit, `maxDuration` up to `800s` default / `1,800s` opt-in). | **Verified base:** `$0/mo` (Hobby) or `$20/mo` (Pro) |
| **Neon PostgreSQL** | **Free** (dev/early) or **Launch** (prod SLA) | **Verified:** Free **`$0/mo`** (`1 GB` storage, `100 CU-hrs/mo`, scales to zero after 5 min). Launch **`$0/mo` base PAYG** (`$0.106/CU-hr`, `$0.35/GB-mo` storage, `500 GB` egress included). | **Estimate:** `$0/mo` (Free) or `~$3–$20/mo` (Launch low traffic) |
| **External Container Sandbox** (`docker/sandbox-runner/`) | **Fly.io Machines** *(recommended)* or **Google Cloud Run** | **Verified (Fly.io):** `shared-cpu-2x` (`512 MB`, **`$4.39/mo`** 30d) to `shared-cpu-4x` (`1 GB`, **`$8.78/mo`** 30d), bandwidth `$0.02/GB`, optional dedicated IPv4 `$2/mo`.<br>**Verified (Cloud Run):** Always-Free **`180K vCPU-s` + `360K GiB-s` + `2M req/mo`**, PAYG beyond. | **Estimate:** `$0–$5/mo` (Cloud Run free tier / auto-stop Fly) or `~$9–$18/mo` (always-ready `1–2 GB` sandbox VM) |
| **Upstash Redis** | **Free** or **PAYG** | **Verified:** Free **`$0/mo`** (`250 MB`, `500K commands/mo`, `10 GB` bandwidth). PAYG **`$0.20 / 100K commands`**, `$0.25/GB-mo` storage (budget cap supported). | **Estimate:** `$0/mo` (Free under `500K` cmds) or `~$1–$5/mo` (PAYG) |
| **Resend Email** | **Free** (up to 3K/mo) | **Verified:** Free **`$0/mo`** (`3,000 emails/mo`, `100/day` cap). Pro **`$20/mo`** (`50,000 emails/mo`, `$0.90/1K` overage). | **Verified base:** `$0/mo` (under `100/day` resets) |
| **Google Gemini API** | AI Studio Free / Pay-as-you-go | **Estimate (unqueried):** Token-metered by selected `GEMINI_MODEL` (`gemini-3.5-flash` configured default); free tier rate-limited; paid tier depends on active interviews/syntheses. | **Estimate:** `~$0–$25/mo` at light MVP traffic |
| **Google & GitHub OAuth** | Standard OAuth 2.0 | **Verified:** Free OAuth developer apps (`$0`). | `$0/mo` |
| **Custom Domain** | Registrar (Cloudflare/Namecheap) | **Estimate:** Standard `.ai`/`.com`/`.app` registration. | **Estimate:** `~$10–$80/yr` (TLD dependent) |

**Total Monthly Infrastructure Baseline:**
- **Bootstrapped / Non-Commercial Demo Tier:** **`~$0–$10/mo`** (Vercel Hobby `$0`, Neon Free `$0`, Upstash Free `$0`, Resend Free `$0`, Cloud Run Always-Free or scaled-to-zero Fly Machine, Gemini light usage).
- **Commercial Production MVP Tier:** **`~$30–$75/mo`** (Vercel Pro `$20/mo` + Neon Launch + dedicated `1 GB` Fly sandbox + PAYG Upstash/Gemini + Resend Free/Pro).

---

### 4. Complete Production Environment Variable Checklist

| Variable | Target Environment | Example / Generation Method | Required |
|---|---|---|---|
| `DATABASE_URL` | Vercel Prod + Preview | Pooled Neon PgBouncer URL (`...-pooler...neon.tech/neondb?sslmode=require&pgbouncer=true&connection_limit=1`) | **Yes** |
| `DIRECT_URL` | Vercel / CI Migration | Unpooled Neon direct URL (`...neon.tech/neondb?sslmode=require`) | **Yes** |
| `AUTH_SECRET` | Vercel Prod + Preview | `openssl rand -base64 32` (distinct from dev) | **Yes** |
| `AUTH_URL` | Vercel Prod | `https://app.yourdomain.com` | **Yes** |
| `NEXT_PUBLIC_APP_URL` | Vercel Prod | `https://app.yourdomain.com` | **Yes** |
| `ENCRYPTION_KEY` | Vercel Prod + Preview | `openssl rand -hex 32` (`64` hex chars) | **Yes** |
| `GEMINI_API_KEY` | Vercel Prod + Preview | Google AI Studio / Gemini API key | **Yes** |
| `GEMINI_MODEL` | Vercel Prod | `gemini-3.5-flash` (or validated pinned model ID) | Optional |
| `SANDBOX_PROVIDER` | Vercel Prod | `capabl-runner` | **Yes** |
| `SANDBOX_API_URL` | Vercel Prod | `https://sandbox.yourdomain.com` | **Yes** |
| `SANDBOX_API_SECRET` | Vercel Prod **+** Container | `openssl rand -hex 32` (must match runner) | **Yes** |
| `SANDBOX_MAX_CONCURRENT` | External Sandbox Container | `4` (at `512MB–1GB` RAM) or `8` (at `2GB+` RAM) | Sandbox only |
| `ALLOW_LOCAL_SANDBOX` | Vercel Prod | `"false"` (or omit; strictly forbidden in prod) | **Must be false** |
| `UPSTASH_REDIS_REST_URL` | Vercel Prod | `https://...upstash.io` | **Yes** |
| `UPSTASH_REDIS_REST_TOKEN` | Vercel Prod | Upstash REST token | **Yes** |
| `RATE_LIMIT_BACKEND` | Vercel Prod | `"upstash"` (`"postgres"` emergency fallback) | **Yes** |
| `RESEND_API_KEY` | Vercel Prod | `re_...` (sending-access API key) | **Yes** |
| `EMAIL_FROM` | Vercel Prod | `CAPABL <no-reply@mail.yourdomain.com>` | **Yes** |
| `GOOGLE_CLIENT_ID` | Vercel Prod | Google Cloud Console OAuth Client ID | For Google Login |
| `GOOGLE_CLIENT_SECRET` | Vercel Prod | Google Cloud Console OAuth Secret | For Google Login |
| `GITHUB_CLIENT_ID` | Vercel Prod | Dedicated Production GitHub OAuth App ID | For GitHub Sync |
| `GITHUB_CLIENT_SECRET` | Vercel Prod | Dedicated Production GitHub OAuth Secret | For GitHub Sync |
| `CSP_ENFORCE` | Vercel Prod | `"false"` in initial smoke test → **`"true"`** for launch | **Yes (`"true"` post-check)** |
| `JUDGE_DEMO_ENABLED` | Vercel Prod | `"false"` (`"true"` only for judge preview envs) | **Must be `"false"`** |
| `GITHUB_TOKEN` | CLI Ingestion Only | Optional PAT for `scripts/ingest-dsa-problems.ts` | Optional (CLI only) |

---

### 5. Remaining Blockers (Before Implementation & External Provisioning)

1. **No Live Cloud Accounts/Secrets Provisioned Yet:** Neon PostgreSQL, Upstash Redis, Resend verified domain, Production OAuth Apps, and the external `docker/sandbox-runner/` container host do not exist yet.
2. **Database Migration Choice Needed Before Cutover:** Decide whether Neon receives **full local DB data (`Path A`: includes `26` existing users, twins, interviews, plus `1,460` problems)** or **clean catalog-only data (`Path B`: `1,460` DSA problems + `12` AssessmentChallenges only, fresh user table)**.
3. **Resume Cap Policy Decision (`Task 8`):** Confirm whether lowering max PDF/DOCX resume size from `10 MB` to `4 MB` (`Option A`, inline serverless memory, zero blob cost) is acceptable vs implementing client-direct `@vercel/blob` temporary upload for `>4.5 MB` files (`Option B`).
4. **Commercial Tier Decision (Vercel Hobby vs Pro):** Vercel Hobby (`$0`) forbids commercial SaaS traffic and caps concurrent team usage, whereas commercial public launch requires Vercel Pro (`$20/mo/seat`).
5. **Pre-Existing Visual Walkthroughs (`STATE.md`):** Human visual inspection for `10-09`, `04-03`, `07-06`, `09-03` remains open outside backend deployment engineering.

---

### 6. Acceptance Criteria for Production Readiness

CAPABL transitions from **NOT READY** → **READY** only when **every** item below is verified with live evidence:

- [ ] Clean build succeeds (`rm -rf node_modules .next && npm ci && npx prisma generate && npm run build`) and Vitest suite passes (`0` failures).
- [ ] `validateEnvironment()` passes on Production env (`0` errors, `ALLOW_LOCAL_SANDBOX !== "true"`, `JUDGE_DEMO_ENABLED === "false"` unless intentional demo preview).
- [ ] Neon PostgreSQL holds all `14` applied migrations, pooled `DATABASE_URL`, direct `DIRECT_URL`, all `1,420` runnable + `40` metadata-only DSA problems, and all `12` `AssessmentChallenge` rows without data loss.
- [ ] Background jobs (`POST /api/integrations/github?async=true` and `POST /api/twin/synthesize?async=true`) reliably reach `"completed"` (`100%`) on live Vercel Serverless via `after()`.
- [ ] External sandbox container (`SANDBOX_API_URL`) passes `GET /capabilities` across all **8** languages (`C`, `C++`, `Java`, `Python`, `JS`, `TS`, `Go`, `Rust`), executes both **Run Sample Tests** and **Submit & Save Score** end-to-end with hidden test masking, blocks outbound network, and causes CAPABL APIs to fail closed (`503`) without updating `TwinSkill` if stopped.
- [ ] OAuth (Google & GitHub with AES-256-GCM `ENCRYPTION_KEY`), Email/Password, TOTP 2FA replay protection, Resend password reset delivery + JWT revocation, Upstash Redis `429` rate limiting, `<4 MB` resume upload, `41/41` route `validateRequestOrigin()`, and `CSP_ENFORCE="true"` (zero console violations across all `14` UI pages) all pass live production verification.
