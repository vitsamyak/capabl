---
phase: CAPABL-02-onboarding-evidence-ingestion-pipeline
plan: "02"
subsystem: resume-parser-and-github-sync
tags: [pdf-parse, mammoth, octokit, github-oauth, security]
requires: ["02-01"]
provides:
  - Magic-byte-validated PDF/DOCX parser (`parseResumeBuffer`, `validateResumeFile`)
  - "`POST /api/evidence/resume`"
  - Conditional GitHub OAuth provider & Octokit sync/disconnect (`/api/integrations/github`)
  - Live Onboarding Steps 5-6 & Settings Integrations cards
affects:
  - package.json
  - next.config.ts
  - src/lib/parsers/resume.ts
  - src/app/api/evidence/resume/route.ts
  - src/lib/auth.ts
  - src/lib/github/sync.ts
  - src/app/api/integrations/github/route.ts
  - src/components/onboarding/OnboardingWizard.tsx
  - src/components/settings/SettingsView.tsx
  - src/app/(workspace)/settings/page.tsx
tech-stack:
  added: [pdf-parse, mammoth, "@octokit/rest"]
  patterns: [Magic-byte binary validation, server-only OAuth token handling, Settings & Onboarding integration parity]
key-files:
  created:
    - src/lib/parsers/resume.ts
    - src/app/api/evidence/resume/route.ts
    - src/lib/github/sync.ts
    - src/app/api/integrations/github/route.ts
    - tests/evidence-ingestion.test.ts
  modified:
    - package.json
    - next.config.ts
    - src/lib/auth.ts
    - src/components/onboarding/OnboardingWizard.tsx
    - src/components/settings/SettingsView.tsx
    - src/app/(workspace)/settings/page.tsx
key-decisions:
  - Used `pdf-parse` v2 `PDFParse` class API (`{ data: Uint8Array }`) with `serverExternalPackages: ["pdf-parse", "pdfjs-dist"]` in `next.config.ts`.
  - Redacted all OAuth tokens from `/api/integrations/github` responses and handled unconfigured OAuth keys gracefully.
metrics:
  completed: "2026-12-05"
  tests_passed: 18
  status: complete
---

# Phase 2 Plan 02: Resume Ingestion & GitHub Repository Telemetry Summary

Implemented server-validated PDF/DOCX resume ingestion (`EVID-01`) and GitHub OAuth + Octokit repository telemetry sync/disconnect (`EVID-02`).

## What Changed
- Built `src/lib/parsers/resume.ts` validating max file size (`10MB`), MIME type, and leading magic bytes (`%PDF-` for PDF; `PK\x03\x04` for DOCX), sanitizing extracted text (`<= 24,000` chars).
- Built `POST /api/evidence/resume` persisting sanitized `resume` `EvidenceArtifact` rows and updating `User.resumeFileName` / `User.resumeParsedAt`.
- Added conditional `GitHub` provider + `linkAccount` event hook in `src/lib/auth.ts`, `syncGitHubRepositories` in `src/lib/github/sync.ts`, and `POST`/`DELETE /api/integrations/github` without exposing `access_token` to client responses.
- Wired live Resume upload and GitHub OAuth/Resync/Disconnect actions in `OnboardingWizard.tsx` and `SettingsView.tsx`.

## Verification
- `npx tsc --noEmit && npm run lint && npm run test && npm run build`: exit 0 (`4` test files, `18/18` tests passing).
