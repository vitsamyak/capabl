# CAPABL — Production Deployment Checklist

Complete every section below before promoting CAPABL from local evaluation to public production. **Never commit real secrets.**

---

## 1. Environment Variable Checklist

| Variable | Status in `.env.example` | Required for Launch | Purpose & Notes |
|---|---|---|---|
| `DATABASE_URL` | Present | **Yes** | Managed PostgreSQL 16/17 pooled connection string (e.g. Neon `-pooler` + `?sslmode=require&pgbouncer=true&connection_limit=1`) |
| `DIRECT_URL` | Present | **Yes** | Managed PostgreSQL unpooled direct connection string for `prisma migrate deploy` & `pg_dump`/`pg_restore` |
| `AUTH_SECRET` | Present | **Yes** | Cryptographic JWT signing secret (`openssl rand -base64 32`) used by Auth.js & `src/proxy.ts` |
| `AUTH_URL` | Present | **Yes** | Canonical HTTPS production origin (`https://app.capabl.ai`) |
| `NEXT_PUBLIC_APP_URL` | Present | **Yes** | Canonical HTTPS origin for Next.js OpenGraph/metadataBase (`https://app.capabl.ai`) |
| `ENCRYPTION_KEY` | Present | **Yes** | 64-char hex key (`openssl rand -hex 32`) for AES-256-GCM OAuth tokens & TOTP secrets |
| `SANDBOX_API_URL` | Present | **Yes** | HTTPS endpoint of isolated container/microVM runner (`docker/sandbox-runner/` reference) |
| `SANDBOX_API_SECRET` | Present | **Yes** | Shared Bearer + HMAC-SHA256 secret authenticating Next.js requests to `SANDBOX_API_URL` |
| `ALLOW_LOCAL_SANDBOX` | `"false"` | **No (`false` in prod)** | Strictly `"false"` in production; production fails closed regardless |
| `RATE_LIMIT_BACKEND` | Present | **Yes** | `"upstash"` (`@upstash/ratelimit` sliding-window — requires `UPSTASH_REDIS_REST_*`) or explicit `"postgres"` fallback (`RateLimitBucket` atomic UPSERT) |
| `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` | Present | **Yes** (with `"upstash"`) | Upstash Redis REST API credentials (`https://...upstash.io` + token) consumed by singleton `@upstash/redis` client (`src/lib/security/upstash.ts`) |
| `RESEND_API_KEY` & `EMAIL_FROM` | Present | **Yes** | Password reset transactional delivery (dev preview strictly gated to `NODE_ENV=development`) |
| `CSP_ENFORCE` | `"false"` initially | Toggle `"true"` post-check | Start in `Content-Security-Policy-Report-Only`; flip `"true"` after confirming zero violations |
| `JUDGE_DEMO_ENABLED` & `JUDGE_DEMO_TTL_HOURS` | `"false"` / `"168"` | **No (`"false"` in prod)** | Enables private per-browser Judge Demo sandboxes (`capabl_judge_ws` HttpOnly cookie, inactive TTL hours); keep `"false"` outside hackathon evaluation |
| `GEMINI_API_KEY` | Present | Recommended | `@google/genai` synthesis, interview & evaluations |
| `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET` | Present | Optional | OAuth providers |
| `SENTRY_DSN` | Present (Reserved) | **No** | Reserved placeholder in `.env.example` (not currently wired in `src/`) |

Validate configuration before startup via `validateEnvironment()` / `assertProductionEnv()` (`src/lib/env.ts`).

---

## 2. Database Migration, Backup & Restore SOP

- [ ] Provision managed PostgreSQL 16+ database (SSL enabled, automated daily snapshots + PITR).
- [ ] Run forward-only migrations prior to traffic shift:
  ```bash
  npx prisma migrate deploy
  npx prisma migrate status
  ```
- [ ] Verify Phase 7–10 migrations applied: `20261205115043_add_rate_limit_buckets`, `20261205115559_add_auth_hardening`, `20261205161000_add_individual_judge_workspace`, `20261206064434_add_phase10_ai_metadata`, `20261206065029_add_phase10_github_intelligence`, `20261206065437_add_phase10_interview_fields`, `20261206065745_add_phase10_arena_codeforces`, `20261206070139_add_phase10_workplace_simulations`, `20261206071214_add_phase10_background_jobs`.
- [ ] Pre-release backup & restore verification procedure:
  ```bash
  # Backup prior to deploy
  pg_dump "$DATABASE_URL" --format=custom --file="backup_$(date +%Y%m%d_%H%M%S).dump"

  # Restore drill into staging DB
  pg_restore --clean --if-exists --no-owner --dbname="$STAGING_DATABASE_URL" backup_YYYYMMDD_HHMMSS.dump
  ```

---

## 3. Isolated Remote Sandbox Infrastructure (Required External Deployment)

- [ ] Build & deploy hardened runner from `docker/sandbox-runner/`:
  - Non-root UID `10001` (`USER sandbox`)
  - Read-only rootfs (`--read-only --tmpfs /tmp:rw,noexec,nosuid,size=32m`)
  - Dropped capabilities (`--cap-drop=ALL --security-opt no-new-privileges`)
  - Network disabled (`--network=none`)
  - CPU/Memory/PID limits (`--cpus=0.5 --memory=128m --pids-limit=32`)
  - Zero Docker socket access inside container
- [ ] Configure `SANDBOX_API_URL` and `SANDBOX_API_SECRET` cleanly in production runtime and smoke-test `POST /api/arena/run` and `POST /api/arena/submit`.
- [ ] Confirm production returns HTTP `503` when `SANDBOX_API_URL` is intentionally unreachable (fail-closed verification).

---

## 4. Security Headers & CSP Phased Enforcement

- [ ] Deploy with `CSP_ENFORCE="false"` (`Content-Security-Policy-Report-Only`) and confirm zero CSP console violations across `/arena` (`/public/monaco/vs`), `/auth` (2FA + reset), `/assessments`, and `/interview` (microphone / `SpeechRecognition`).
- [ ] Set `CSP_ENFORCE="true"` in production environment variables and redeploy to enforce `Content-Security-Policy`.
- [ ] Confirm `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security` headers on live responses.

---

## 5. Monitoring, Dependency Policy & Rollback SOP

- [ ] Attach Sentry / log aggregation consuming `src/lib/logger.ts` (`[REDACTED]` secret scrubbing active).
- [ ] Verify `@prisma/client@^6.19.3` remains pinned until scheduled post-launch Prisma 7 upgrade (`.planning/PRISMA-V7-MIGRATION-NOTE.md`).
- [ ] **Switching Rate-Limit Backends (Upstash ↔ PostgreSQL):** Set `RATE_LIMIT_BACKEND="upstash"` with `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` for distributed `@upstash/ratelimit` sliding-window throttling (default fails closed in production if Upstash is unreachable). To switch immediately to the atomic PostgreSQL `RateLimitBucket` fallback during an emergency or single-DB deployment, set `RATE_LIMIT_BACKEND="postgres"` and redeploy (`src/lib/security/rate-limit.ts`).
- [ ] **Rollback Procedure:**
  1. Immediately promote previous immutable build in hosting platform (`vercel rollback` or container digest rollback).
  2. Never run destructive rollbacks against PostgreSQL without restoring the pre-deploy `pg_dump` snapshot or applying an explicit additive forward migration.
  3. Rotate `AUTH_SECRET`, `SANDBOX_API_SECRET`, or `ENCRYPTION_KEY` cleanly if secret exposure is suspected (rotation of `ENCRYPTION_KEY` requires re-encrypting OAuth/2FA fields first).
