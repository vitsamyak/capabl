# Phase 7: Production Hardening & Launch Readiness - Research (Revised)

**Researched:** 2026-12-05
**Domain:** Ephemeral remote container sandbox, atomic distributed rate limiting, self-hosted Monaco & Report-Only CSP, OAuth encryption, single-use Password Reset & anti-replay TOTP 2FA, Prisma 6 retention, Next.js `16.5.0` `proxy.ts`, and `04-03` visual verification
**Confidence:** HIGH (all 9 architectural decisions locked with user approval)

## Locked Architecture & Security Decisions

### 1. Remote Container Sandbox & Production Fail-Closed Boundary (`HARD-01`)
- **Production Rule:** Whenever `NODE_ENV === "production"`, `src/lib/sandbox/runner.ts` **must fail closed** (`503` / `sandbox_unavailable`) unless both `SANDBOX_API_URL` and `SANDBOX_API_SECRET` are configured and reachable. Local `spawnSync` is strictly disabled in production.
- **Development Opt-In:** Local Node `--permission` fallback executes **only** when `NODE_ENV !== "production"` **AND** `ALLOW_LOCAL_SANDBOX === "true"`, with CommonJS socket modules (`node:net`, `node:http`, `node:https`, `node:tls`, `node:dns`, `node:dgram`) explicitly blocked alongside `fetch`/`WebSocket`.
- **Docker Runner Blueprint (`docker/sandbox-runner/`):** Non-root `sandbox` user, read-only rootfs (`--read-only` + bounded ephemeral `/tmp`), `--cap-drop=ALL`, `--security-opt=no-new-privileges:true`, `--network=none`, strict `--cpus=0.5`, `--memory=128m`, `--pids-limit=32`, `2500ms` timeout, `64KB` output cap, **never** mounts `/var/run/docker.sock`, and guarantees ephemeral temp/container cleanup after every execution.
- **Verification Truthfulness Boundary:** Implementing the authenticated remote client, authoring the reference `docker/sandbox-runner/` image, and deploying a live isolated production sandbox service are **three distinct verification stages**. Production sandbox readiness cannot be marked `PASS` without live hosted container verification.

### 2. Distributed Rate Limiting (`HARD-02`)
- **Backends:** Upstash Redis REST (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) is the preferred production backend; PostgreSQL `RateLimitBucket` is the local development fallback (or explicit fallback).
- **Atomic PostgreSQL Safety:** PostgreSQL counter updates must be atomic and concurrency-safe using single-statement atomic `INSERT ... ON CONFLICT ("key") DO UPDATE ...` (handling window expiration inline cleanly) so concurrent requests cannot race counter increments.
- **Config Validation:** Production env checks (`src/lib/env.ts`) explicitly validate the active backend (`RATE_LIMIT_BACKEND="upstash"|"postgres"` or inferred Upstash creds).

### 3. Self-Hosted Monaco & Phased CSP Rollout (`HARD-03`)
- **Self-Hosted Monaco Assets:** Copy/sync `monaco-editor/min/vs` under `/public/monaco/vs` (documented build/sync step) and configure `loader.config({ paths: { vs: "/monaco/vs" } })` in `CodingArenaWorkspace.tsx` — eliminating the `https://cdn.jsdelivr.net` dependency completely.
- **Phased CSP:** Deploy `Content-Security-Policy-Report-Only` first during validation to verify `/public/monaco/vs` `blob:` workers, Auth.js callbacks, Recharts SVGs, and `/interview` Web Speech `SpeechRecognition` before switching to enforcement (`Content-Security-Policy`).
- **OAuth Encryption:** AES-256-GCM encryption at rest (`ENCRYPTION_KEY`) via `src/lib/security/crypto.ts` for PostgreSQL `Account.access_token` and `refresh_token`.

### 4. Authentication Hardening (`HARD-04`)
- **Password Reset:** SHA-256 hashed, single-use 30-minute `PasswordResetToken` + invalidation of all existing `Session` rows and JWT `iat < passwordUpdatedAt` check upon reset completion. Dev-only reset email preview strictly gated by `NODE_ENV === "development"` — **zero** reset tokens in HTTP responses or production logs; production requires `RESEND_API_KEY` + `EMAIL_FROM`.
- **TOTP 2FA:** RFC 6238 verification + encrypted TOTP secret (`twoFactorSecretEnc`), SHA-256 hashed single-use recovery codes (`twoFactorBackupHashes`), replay protection via `twoFactorLastUsedStep` tracking, login enforcement inside `Credentials.authorize()`, and strict verification gate before setting `twoFactorEnabled = true`.

### 5. Prisma 6 Retention & Next.js 16 `proxy.ts` (`HARD-05`, `HARD-06`)
- **Prisma 6 Stay:** Retain `prisma@^6.19.3` & `@prisma/client@^6.19.3` during Phase 7 (no Prisma 7 migration). Remediate non-breaking CVEs (`dompurify`, `monaco-editor`), document remaining `prisma` CLI / `@prisma/config` / `effect` / `deepmerge-ts` dev-only advisories, and author `.planning/PRISMA-V7-MIGRATION-NOTE.md` as a separate future upgrade recommendation.
- **Next.js `16.5.0` Proxy:** Migrate `src/middleware.ts` -> `src/proxy.ts` running cleanly on Node.js runtime (`export async function proxy(request: NextRequest)` without `runtime` key in `config`).
