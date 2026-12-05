# Phase 7 Wave 03 Summary — Self-Hosted Monaco, Security Headers, Origin Checks & OAuth Encryption (`HARD-03`)

**Status:** Complete & Verified  
**Date:** 2026-12-05

## Implemented Changes

- **Self-Hosted Monaco Editor Assets (`scripts/sync-monaco.mjs`, `package.json`, `.gitignore`, `eslint.config.mjs`, `src/components/arena/CodingArenaWorkspace.tsx`):**
  - Added reproducible `sync:monaco` script (also wired into `prebuild` and `postinstall`) syncing `node_modules/monaco-editor/min/vs` to `public/monaco/vs`.
  - Updated `CodingArenaWorkspace.tsx` dynamic import factory to configure `mod.loader.config({ paths: { vs: "/monaco/vs" } })`, eliminating `cdn.jsdelivr.net`.
  - Ignored generated `public/monaco/**` in `.gitignore` and `eslint.config.mjs`.
- **HTTP Security Headers & Report-Only CSP (`src/lib/security/headers.ts`, `next.config.ts`):**
  - Configured `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), geolocation=(), payment=(), microphone=(self)`, `Strict-Transport-Security`, and `X-DNS-Prefetch-Control: off`.
  - Emits `Content-Security-Policy-Report-Only` by default without `cdn.jsdelivr.net` (permitting `worker-src 'self' blob:`), switching to enforced `Content-Security-Policy` only when `CSP_ENFORCE === "true"`.
- **Origin/Host CSRF Validation (`src/lib/security/request-origin.ts`):**
  - Validates `Origin`/`Referer` and `Sec-Fetch-Site` on mutating endpoints (`/api/integrations/github`, `/api/settings`, `/api/evidence/resume`).
- **AES-256-GCM OAuth Token Encryption (`src/lib/security/crypto.ts`, `src/lib/auth.ts`, `src/app/api/integrations/github/route.ts`):**
  - Encrypted `Account.access_token`, `refresh_token`, and `id_token` via `enc:v1:<iv>:<tag>:<ciphertext>` in `PrismaAdapter.linkAccount` and decrypted cleanly in `/api/integrations/github`.
  - Refuses missing `ENCRYPTION_KEY` in production while allowing deterministic dev secret fallback cleanly.

## Verification

- `npx tsc --noEmit` — passed (`0` errors).
- `npm run lint` — passed (`0` errors).
- `npm run test` — **18/18 test files, 78/78 tests passed**, including `tests/security-hardening.test.ts` (`4/4`).
- `npm run build` — passed cleanly (`prebuild` synced `/public/monaco/vs`, Next.js build exit `0`).
