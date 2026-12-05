# Phase 7 Wave 04 Summary — Password Reset & Anti-Replay TOTP 2FA (`HARD-04`)

**Status:** Complete & Verified  
**Date:** 2026-12-05

## Implemented Changes

- **Schema & Migration (`prisma/schema.prisma`, `20261205115559_add_auth_hardening`):**
  - Added `twoFactorSecretEnc`, `twoFactorBackupHashes`, `twoFactorVerifiedAt`, `twoFactorLastUsedStep`, and `passwordUpdatedAt` on `User`.
  - Added `PasswordResetToken` (`tokenHash` unique, `expiresAt`, `usedAt`, indexed `userId`).
- **Password Reset Workflow (`src/lib/email/mailer.ts`, `src/app/api/auth/forgot-password/route.ts`, `src/app/api/auth/reset-password/route.ts`, `src/app/(auth)/auth/reset/page.tsx`):**
  - Issues single-use 30-minute SHA-256 hashed tokens and dispatches via Resend in production (`RESEND_API_KEY` + `EMAIL_FROM`).
  - Strictly gates development reset previews to `NODE_ENV === "development"`, never exposing tokens in HTTP JSON responses or production logs.
  - Atomically claims token, updates bcrypt (`12`), updates `passwordUpdatedAt`, deletes active DB `Session` rows, and revokes pre-reset JWT tokens via `isSessionInvalidatedByPasswordReset`.
- **Anti-Replay TOTP 2FA & Hashed Recovery Codes (`src/lib/security/totp.ts`, `src/lib/security/credentials-auth.ts`, `src/lib/auth.ts`, `src/app/api/settings/2fa/{setup,verify,disable}/route.ts`, `src/app/api/settings/route.ts`, `src/app/(auth)/auth/page.tsx`, `src/components/settings/SettingsView.tsx`):**
  - Implements RFC 6238 HMAC-SHA1 TOTP with `twoFactorLastUsedStep` monotonic anti-replay check.
  - Stores 8 recovery codes strictly as SHA-256 digests (`generateBackupCodes`, `consumeBackupCode`) and displays plaintext once on verification.
  - Refuses setting `twoFactorEnabled: true` in `PATCH /api/settings` without verified `twoFactorVerifiedAt`.
  - Enforces two-step TOTP / backup code challenge inside Auth.js `Credentials` login and `/auth` UI, plus QR SVG data URL setup / verify / disable flow inside Settings.

## Verification

- `npx prisma validate` — passed.
- `npx tsc --noEmit` — passed (`0` errors).
- `npm run lint` — passed (`0` errors).
- `npm run test` — **19/19 test files, 82/82 tests passed**, including `tests/auth-hardening.test.ts` (`4/4`).
