# Phase 9 Wave 01 Summary — Schema & Individual Judge Workspace Engine (`SANDBOX-WS-01`..`03`)

**Status:** Complete & Verified  
**Date:** 2026-12-05

## Implemented Changes

- **Additive Prisma Schema & Migration (`prisma/schema.prisma`, `20261205161000_add_individual_judge_workspace`):**
  - Added nullable `demoWorkspaceHash String? @unique` and `demoLastActiveAt DateTime?` to `User` without modifying or deleting existing user rows or the legacy `judge-demo@capabl.demo` account.
- **Individual Workspace Lifecycle (`src/lib/demo/workspace.ts`):**
  - Implemented cryptographically random 32-byte server workspace provisioning (`provisionOrRestoreJudgeWorkspace`) bound via SHA-256 cookie digest (`capabl_judge_ws`), initializing completely empty profiles (`name: null`, `onboardingStep: 1`, `onboardingCompleted: false`, `selectedSkills: []`, `DigitalTwin` `v1.0 draft` with score `0`).
  - Implemented concurrency-safe `resetJudgeWorkspace(userId)` (`pg_advisory_xact_lock` + `$transaction`) clearing all workspace progress while preserving the active Auth.js session and browser cookie.
  - Implemented bounded inactive cleanup (`cleanupExpiredJudgeWorkspaces`) strictly targeting expired `demoWorkspaceHash != null` sandbox records.
- **Bound Nonce Auth (`src/lib/demo/judge-auth.ts`):**
  - Updated `authorizeJudgeDemoProof` to consume single-use `VerificationToken` proofs bound strictly to `(tokenId, userId)` for `isDemo === true && role === "judge_demo"`.

## Verification

- `npx prisma migrate deploy && npx prisma generate && npx prisma validate` — passed.
- `npx tsc --noEmit && npm run lint` — passed (`0` errors).
