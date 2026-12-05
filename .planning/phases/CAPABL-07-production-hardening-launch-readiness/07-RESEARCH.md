# Phase 7: Production Hardening & Launch Readiness - Research

**Researched:** 2026-12-05
**Domain:** Remote container sandbox execution, distributed API rate limiting, HTTP/CSP & OAuth token encryption, Password Reset + TOTP 2FA, Next.js `16.5.0` `proxy.ts` migration, dependency hygiene, and final `04-03` verification
**Confidence:** HIGH (grounded in direct codebase, `npm audit`, and `node_modules/next/dist/docs` inspection)

## Codebase Findings & Unresolved Architecture Decisions

### 1. Remote Sandboxed Execution (`src/lib/sandbox/runner.ts`)
- **Current state:** When `SANDBOX_API_URL` is unset, `runCodeInSandbox` spawns `process.execPath` with `--permission --disallow-code-generation-from-strings --max-old-space-size=64` and clears `fetch`/`WebSocket` on `globalThis`.
- **Verified Gaps:**
  - Node `--permission` does NOT block outbound TCP/HTTP sockets via `require('node:net')`, `require('node:http')`, `require('node:https')`, `require('node:tls')`, or `require('node:dns')` inside CommonJS.
  - `runViaRemoteSandbox` posts unauthenticated JSON without a shared secret/HMAC header, does not enforce response Zod schemas, and lacks concurrency throttling.
  - Production/serverless hosts (e.g., Vercel Functions) must **not** fall back to local `spawnSync`.
- **Target Design:**
  - Production kill-switch: when `process.env.NODE_ENV === "production"` (unless explicitly overridden in local Docker test harnesses via a non-Vercel dev toggle? **Decision required:** prohibit local `spawnSync` unconditionally whenever `NODE_ENV === "production"` and require `SANDBOX_API_URL` + `SANDBOX_API_SECRET`).
  - Provide a reference containerized sandbox worker specification (`--network=none`, `--read-only`, `--memory=128m`, `--cpus=0.5`, `--pids-limit=32`, non-root UID, bounded semaphore concurrency) without deploying external infra during planning.

### 2. Distributed Rate Limiting
- **Current state:** Zero rate limiting exists across `/api/auth/*`, `/api/evidence/resume`, `/api/arena/*`, `/api/interview/*`, `/api/assessments/workplace`, or `/api/roadmap`.
- **Target Design:** Unified `enforceRateLimit({ key, limit, windowSec })` adapter supporting Upstash Redis REST (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) as primary distributed backend, falling back cleanly to a PostgreSQL atomic counter table (`RateLimitBucket` via Prisma `$transaction`) when Redis credentials are absent so multi-instance serverless nodes still share limits, plus bounded IP/user keys returning standard HTTP `429` + `Retry-After` / `X-RateLimit-*` headers.

### 3. Application Security, CSP & OAuth Token Encryption
- **Current state:** `next.config.ts` defines no HTTP security headers; `Account.access_token` / `refresh_token` are stored plaintext by `@auth/prisma-adapter`.
- **Critical CSP Discovery (`@monaco-editor/react`):** `@monaco-editor/react` (`@monaco-editor/loader`) fetches Monaco scripts, styles, and `blob:` web workers from `https://cdn.jsdelivr.net` by default unless self-hosted under `/public/monaco/vs`.
  - **Open Decision #1:** Should CSP allow `https://cdn.jsdelivr.net` (`script-src`, `style-src`, `font-src`, `worker-src 'self' blob:`) OR vendor Monaco assets into `/public/monaco/vs` for strict `'self'` CSP? Plan `07-03` documents both clearly, recommending `'self' https://cdn.jsdelivr.net` initially or bundling `/public/monaco` if zero third-party CDNs are preferred.
- **Token Encryption:** Add `src/lib/security/crypto.ts` using Node `node:crypto` AES-256-GCM (`ENCRYPTION_KEY`, 32-byte base64/hex) to wrap stored GitHub/Google `Account` tokens before PostgreSQL persistence and unwrap cleanly in `api/integrations/github/route.ts`.

### 4. Authentication Hardening (`src/app/(auth)/auth/page.tsx`, `src/lib/auth.ts`, `src/components/settings/SettingsView.tsx`)
- **Verified Gaps:**
  - `auth/page.tsx:46-51` Forgot Password tab displays a static client message (`"password reset instructions have been queued"`) with no server API or token.
  - `User.twoFactorEnabled` in `SettingsView.tsx` toggles freely via `PATCH /api/settings` without TOTP enrollment or login enforcement inside `Credentials.authorize()`.
- **Target Design:**
  - Single-use SHA-256 hashed 30-min reset token table (`PasswordResetToken` or scoped `VerificationToken`), anti-enumeration `POST /api/auth/forgot-password` + `POST /api/auth/reset-password` + `/auth/reset` page + email adapter (`RESEND_API_KEY` or explicit safe refusal when unconfigured in production).
  - Standard RFC 6238 TOTP (via `otpauth` + `qrcode` or WebCrypto HMAC-SHA1) with encrypted `User.twoFactorSecretEnc`, 8 hashed backup recovery codes, gated `PATCH /api/settings` refusal (`400` if trying to flip `twoFactorEnabled: true` directly without `/api/settings/2fa/verify`), and two-step Credentials login challenge when enabled.

### 5. Dependencies & Next.js `16.5.0` `proxy.ts` Migration
- **Observed `npm audit` output:** `6` advisories (`0` critical, `5` high, `1` moderate):
  - Non-breaking fixable: `dompurify` (`high`, transitive) and `monaco-editor` (`moderate`, transitive).
  - Breaking major upgrade flagged: `prisma@^6.19.3` + `@prisma/config` + `deepmerge-ts` + `effect` require `prisma@7.10.1` (`isSemVerMajor: true`). Remember Phase 1 pinned Prisma `6.19.3` due to Prisma v7 breaking adapter changes, and `@prisma/client@6.19.3` runtime has **0** listed advisories (`prisma` is build/CLI-only). Plan `07-05` updates non-breaking packages first and evaluates Prisma v7 separately without blind `--force` breakage.
- **Next.js `middleware-to-proxy.md` Discovery:** `src/proxy.ts` in Next.js `16.5.0` runs strictly on the **Node.js runtime** (never Edge, no `runtime` config allowed) and exports `export function proxy(request: NextRequest)`. Since `getToken` from `next-auth/jwt` runs on Node.js runtime cleanly, migrating `src/middleware.ts` -> `src/proxy.ts` eliminates the deprecation warning safely.
