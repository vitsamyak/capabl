# Phase 7 Wave 02 Summary — Distributed Rate Limiting (`HARD-02`)

**Status:** Complete & Verified  
**Date:** 2026-12-05

## Implemented Changes

- **Prisma Schema & Migration (`prisma/schema.prisma`, `20261205115043_add_rate_limit_buckets`):**
  - Added `RateLimitBucket` (`key`, `count`, `resetAt`, `updatedAt`) for concurrency-safe local PostgreSQL fallback.
- **Rate Limiter Core (`src/lib/security/rate-limit.ts`):**
  - Defined route-specific sliding policies (`RATE_LIMIT_POLICIES`): `authRegister`, `forgotPassword`, `resumeUpload`, `arenaExec`, `aiSynthesis`, `interviewTurn`.
  - Implemented `resolveRateLimitBackend()` preferring `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`, allowing explicit `RATE_LIMIT_BACKEND=postgres` fallback, defaulting to `"postgres"` in non-production, and throwing explicit misconfiguration errors (`"misconfigured"`) in production when unset.
  - Implemented `checkUpstashRateLimit` (`INCR`, `PEXPIRE NX`, `PTTL` REST pipeline) and `checkPostgresAtomicRateLimit` (single-statement `INSERT ... ON CONFLICT DO UPDATE` window rollover SQL via `db.$queryRaw`).
  - Standardized `429` JSON error payloads with `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset`.
- **Protected Endpoints (10 routes):**
  - `src/app/api/auth/register/route.ts`
  - `src/app/api/evidence/resume/route.ts`
  - `src/app/api/twin/synthesize/route.ts`
  - `src/app/api/assessments/workplace/route.ts`
  - `src/app/api/arena/run/route.ts`
  - `src/app/api/arena/submit/route.ts`
  - `src/app/api/roadmap/route.ts`
  - `src/app/api/interview/start/route.ts`
  - `src/app/api/interview/turn/route.ts`
  - `src/app/api/interview/complete/route.ts`

## Verification

- `npx prisma validate` — passed.
- `npx tsc --noEmit` — passed (`0` errors).
- `npm run lint` — passed (`0` errors).
- `npm run test` — **17/17 test files, 74/74 tests passed**, including `tests/rate-limit.test.ts` (`3/3`).
