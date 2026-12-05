---
phase: CAPABL-02-onboarding-evidence-ingestion-pipeline
plan: "01"
subsystem: onboarding-and-evidence-crud
tags: [prisma, onboarding, api, evidence, ui]
requires: []
provides:
  - User onboarding draft fields (`location`, `headline`, `educationInstitution`, `educationDegree`, `graduationYear`, `selectedSkills`)
  - "`GET/PATCH /api/onboarding`"
  - "`GET/POST/DELETE /api/evidence`"
  - 8-step `/onboarding` workspace UI
affects:
  - prisma/schema.prisma
  - src/lib/validation.ts
  - src/app/api/onboarding/route.ts
  - src/app/api/evidence/route.ts
  - src/app/(onboarding)/onboarding/page.tsx
  - src/components/onboarding/OnboardingWizard.tsx
tech-stack:
  added: []
  patterns: [Row-level auth ownership, Zod http/https URL guard, 8-step persisted onboarding draft]
key-files:
  created:
    - prisma/migrations/20261205053328_phase2_onboarding_fields/migration.sql
    - src/app/api/onboarding/route.ts
    - src/app/api/evidence/route.ts
    - src/app/(onboarding)/onboarding/page.tsx
    - src/components/onboarding/OnboardingWizard.tsx
    - tests/onboarding.test.ts
  modified:
    - prisma/schema.prisma
    - src/lib/validation.ts
key-decisions:
  - Used `selectedSkills: String[] @default([])` alongside dedicated education/profile columns on `User` for typed draft persistence across `Save & Exit`.
metrics:
  completed: "2026-12-05"
  tests_passed: 13
  status: complete
---

# Phase 2 Plan 01: Onboarding Wizard & Evidence CRUD Summary

Implemented the persistent 8-step Capabl Onboarding flow (`ONBD-01`) and user-scoped Project & Certificate evidence management (`EVID-03`).

## What Changed
- Extended `User` in `prisma/schema.prisma` with `location`, `headline`, `educationInstitution`, `educationDegree`, `graduationYear`, and `selectedSkills` via migration `20261205053328_phase2_onboarding_fields`.
- Added `onboardingPatchSchema` and `evidenceCreateSchema` (strict `http`/`https` validation) in `src/lib/validation.ts`.
- Built `GET/PATCH /api/onboarding` and `GET/POST/DELETE /api/evidence` enforcing `session.user.id` ownership.
- Built `/onboarding` (`src/app/(onboarding)/onboarding/page.tsx` + `src/components/onboarding/OnboardingWizard.tsx`) adhering strictly to CAPABL's Luxury Editorial Enterprise tokens (`#0B0B0B`/`#171717`/`#292929` + `#C6B99F`).

## Verification
- `npx prisma validate && npx prisma generate`: exit 0
- `npx tsc --noEmit && npm run lint && npm run test && npm run build`: exit 0 (`3` test files, `13/13` tests passing; `0 design violations`).
