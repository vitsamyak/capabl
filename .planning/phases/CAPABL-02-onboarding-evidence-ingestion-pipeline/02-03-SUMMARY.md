---
phase: CAPABL-02-onboarding-evidence-ingestion-pipeline
plan: "03"
subsystem: ai-skill-extraction-and-twin-synthesis
tags: [gemini, genai, zod, prompt-injection, digital-twin]
requires: ["02-01", "02-02"]
provides:
  - Prompt-injection-hardened skill extraction service (`extractSkillsFromEvidence`, `extractedSkillsSchema`)
  - Transactional baseline synthesis endpoint (`POST /api/twin/synthesize`)
  - Step 8 Onboarding completion & Dashboard baseline skills readout
affects:
  - package.json
  - src/lib/ai/extract-skills.ts
  - src/app/api/twin/synthesize/route.ts
  - src/app/(workspace)/dashboard/page.tsx
  - src/app/(auth)/auth/page.tsx
  - tests/skill-extraction.test.ts
tech-stack:
  added: ["@google/genai"]
  patterns: ["<untrusted_artifact_data> delimiters", "Zod schema clamping", "Deterministic fallback when GEMINI_API_KEY is unset", "Prisma $transaction Twin upsert"]
key-files:
  created:
    - src/lib/ai/extract-skills.ts
    - src/app/api/twin/synthesize/route.ts
    - tests/skill-extraction.test.ts
  modified:
    - package.json
    - src/app/(workspace)/dashboard/page.tsx
    - src/app/(auth)/auth/page.tsx
key-decisions:
  - Enclosed untrusted artifact content inside `<untrusted_artifact_data>` with explicit closing-tag sanitization (`[redacted-tag]`) and strict Zod clamping (`0..100` integer score, `0..1` confidence).
  - Kept baseline extracted skills labeled `"Inferred"` / `"Unverified"` rather than `"Verified"` until practically assessed in Phase 4+.
metrics:
  completed: "2026-12-05"
  tests_passed: 23
  status: awaiting_human_verification
---

# Phase 2 Plan 03: AI Skill Extraction & Digital Twin Baseline Synthesis Summary

Implemented the prompt-injection-hardened Gemini skill extraction service (`EVID-04`), transactional `POST /api/twin/synthesize` pipeline, Step 8 Onboarding completion flow, and Dashboard baseline skills readout.

## What Changed
- Installed `@google/genai` and implemented `src/lib/ai/extract-skills.ts` (`extractedSkillsSchema`, `buildSkillExtractionPrompt`, `extractSkillsDeterministically`, `extractSkillsFromEvidence`).
- Implemented `POST /api/twin/synthesize` upserting `Skill`, `TwinSkill`, `SkillEvidenceLink`, active `DigitalTwin`, `User.onboardingCompleted = true`, and `TwinActivityEvent` inside `db.$transaction`.
- Updated `src/app/(workspace)/dashboard/page.tsx` to display Twin readiness score, artifact count, GitHub link status, Onboarding CTA, and top baseline skills.
- Updated `src/app/(auth)/auth/page.tsx` default post-registration routing to `/onboarding` when no explicit `callbackUrl` is provided.
- Added `tests/skill-extraction.test.ts` (5 tests covering Zod clamping, delimiter injection neutralization, deterministic fallback, 401 unauth, and transactional DB synthesis).

## Verification
- `npx tsc --noEmit && npm run lint && npm run test && npm run build`: exit 0 (`5` test files, `23/23` tests passing).
- Live Next.js + PostgreSQL runtime smoke check: verified unauth `401`, `/onboarding` `200`, `PATCH /api/onboarding`, `POST /api/evidence`, spoofed PDF `400`, and `POST /api/twin/synthesize` (`overallScore: 64`, `readinessScore: 66`).
- **Pending:** Blocking human verification (`02-03` Task 3) of `/onboarding` interactive steps 1–8 and visual fidelity.
