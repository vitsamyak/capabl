# CAPABL — Production Deployment Checklist

Complete every section below before promoting CAPABL from local evaluation to public production (e.g., Vercel + managed PostgreSQL + isolated sandbox service). **Never commit real secrets.**

---

## 1. Environment Variable Checklist

| Variable | Status in `.env.example` | Required for Launch | Purpose & Notes |
|---|---|---|---|
| `DATABASE_URL` | Present | **Yes** | Managed PostgreSQL 16/17 connection string (with SSL `sslmode=require` and pooling e.g. PgBouncer/Supabase pooler + `DIRECT_URL` if using migrations separately) |
| `AUTH_SECRET` | Present | **Yes** | Cryptographic JWT/session signing secret (`openssl rand -base64 32`); also update `src/middleware.ts` (`getToken`) compatible secret |
| `AUTH_URL` | Present | **Yes** | Canonical production origin (`https://app.capabl.ai`), sets OAuth redirect & Auth.js origin |
| `GEMINI_API_KEY` | Present | Recommended | Live `@google/genai` inference (`gemini-2.5-flash`) for skill extraction, code/workplace review, Aria interview, and roadmap generation (falls back deterministically if absent) |
| `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` | Present | Optional | Google OAuth sign-in on `/auth` |
| `GITHUB_CLIENT_ID` & `GITHUB_CLIENT_SECRET` | Present | Optional | GitHub OAuth & repository sync (`/api/integrations/github`) |
| `SANDBOX_API_URL` | **Add to `.env.example`** | **Mandatory for Cloud** | URL of isolated container/Firecracker sandbox runner for TypeScript, JavaScript, Python, and Go execution |
| `SANDBOX_API_SECRET` | **Recommended Addition** | **Mandatory w/ Sandbox** | Bearer token authenticating Next.js server requests to `SANDBOX_API_URL` |
| Email Provider (`RESEND_API_KEY` / SMTP) | Future Addition | Needed for Forgot Password | Required once `/auth` password-reset email delivery is implemented |

---

## 2. Infrastructure & Database Migration

- [ ] Provision managed PostgreSQL 16+ database (SSL enabled, automated daily backups + point-in-time recovery enabled).
- [ ] Run production migrations cleanly via `npx prisma migrate deploy` (never `prisma db push` in production).
- [ ] Verify applied migrations: `20261205051221_init`, `20261205052535_update_accent_default`, `20261205053328_phase2_onboarding_fields`.
- [ ] Add composite indexes on `Submission(userId, createdAt)`, `InterviewSession(userId, createdAt)`, and `TwinActivityEvent(userId, createdAt)` when traffic scales.
- [ ] Confirm resume persistence model: CAPABL stores parsed text in `EvidenceArtifact.metadata` (`PostgreSQL`), requiring **no** ephemeral local filesystem storage on Vercel.

---

## 3. OAuth & Public Routing Configuration

- [ ] Configure Google OAuth Authorized Redirect URI: `https://<domain>/api/auth/callback/google`.
- [ ] Configure GitHub OAuth Authorization Callback URL: `https://<domain>/api/auth/callback/github` with `read:user user:email public_repo` scope.
- [ ] Verify public Digital Twin routes (`/twin/[handle]`) resolve cleanly over HTTPS with SSR PII-filtering active.

---

## 4. Sandboxed Coding Runner Deployment (Critical)

- [ ] **Do not run untrusted user code locally inside Vercel Serverless Functions.** Deploy an isolated container/microVM runner (Docker/gVisor/Firecracker/Judge0/Piston) behind `SANDBOX_API_URL`.
- [ ] Enforce per-run limits inside the remote sandbox: no outbound internet/VPC egress (`--network=none`), read-only rootfs, non-root UID, `<= 128MB` RAM, `<= 3s` wall-clock timeout, seccomp profile.
- [ ] Add shared HMAC/Bearer header validation between Next.js (`/api/arena/*`) and `SANDBOX_API_URL`.
- [ ] Block `node:net`, `node:http`, `node:https`, `node:tls`, and `node:dns` inside local Node `--permission` fallback harness for local dev safety.

---

## 5. Security, Monitoring & Rollback

- [ ] Add HTTP security headers in `next.config.ts` (`Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, scoped `Content-Security-Policy`).
- [ ] Add Upstash Redis / Edge rate limiting on `/api/auth/*`, `/api/evidence/resume`, `/api/arena/*`, and `/api/interview/*`.
- [ ] Implement server-backed Forgot Password tokens and enforce TOTP 2FA during login when `twoFactorEnabled` is `true`.
- [ ] Migrate `src/middleware.ts` to Next.js 16 `src/proxy.ts`.
- [ ] Wire structured error logging & monitoring (Sentry / OpenTelemetry / Vercel Logs) — scrub `Authorization`, `Cookie`, `access_token`, and PII.
- [ ] **Rollback Strategy:** Vercel instant deployment rollback to previous immutable build + additive forward-only Prisma migrations (keep DB snapshots prior to any destructive migration).
