---
phase: "2"
slug: "onboarding-evidence-ingestion-pipeline"
status: closed_with_manual_visual_note
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-05"
---

# Phase 2 — Validation Strategy

> Per-phase validation & Gravitas verification contract for Onboarding & Evidence Ingestion (`ONBD-01`, `EVID-01`–`EVID-04`).

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `5.1.2` |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npx tsc --noEmit && npm run test` |
| **Full suite command** | `npx tsc --noEmit && npm run lint && npm run build && npm run test` |
| **Estimated runtime** | ~10 seconds |

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|--------|
| 02-01-01 | 01 | 1 | ONBD-01 | T-02-01 | Authenticated ownership on `GET/PATCH /api/onboarding` | integration + live E2E | `npm run test` | ✅ passed |
| 02-01-02 | 01 | 1 | EVID-03 | T-02-02 | Project/cert URLs & inputs Zod-validated and scoped to `userId` | integration + live E2E | `npm run test` | ✅ passed |
| 02-01-03 | 01 | 1 | ONBD-01 | — | 8-step Onboarding UI builds and persists `Save & Exit` | build + live E2E | `npm run build` | ✅ passed |
| 02-02-01 | 02 | 2 | EVID-01 | T-02-03 | Reject >10MB or spoofed MIME/magic-bytes; extract PDF/DOCX text safely | unit + live E2E (real PDF & DOCX) | `npm run test` | ✅ passed |
| 02-02-02 | 02 | 2 | EVID-02 | T-02-04 | GitHub OAuth tokens never leaked to client; sync/disconnect scoped to `userId` | integration + live E2E | `npm run test` | ✅ passed |
| 02-03-01 | 03 | 3 | EVID-04 | T-02-05 | Untrusted text wrapped in injection delimiters; Gemini output Zod-validated & clamped `0..100` | unit + integration | `npm run test` | ✅ passed |
| 02-03-02 | 03 | 3 | EVID-04 | — | `Skill`, `TwinSkill`, and `SkillEvidenceLink` rows created transactionally | integration + live E2E | `npx tsc --noEmit && npm run build` | ✅ passed |

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions | Status |
|----------|-------------|------------|-------------------|--------|
| End-to-end 8-step Onboarding UI visual polish & drag-and-drop UX in Chrome | ONBD-01, EVID-01 | Chrome `DevToolsActivePort` unavailable to automated browser subagent | Open `http://localhost:3000/onboarding` in Chrome after `npm run dev` and step through 1–8 | ⏳ human visual check remaining |
| Live GitHub OAuth redirect & live Gemini API inference | EVID-02, EVID-04 | Optional external OAuth & API credentials (`UNSET` in `.env`) | Set `GITHUB_CLIENT_ID`/`SECRET` & `GEMINI_API_KEY` in `.env` and trigger GitHub connect + Twin synthesis | ⏳ env-dependent |

---

## Validation Sign-Off

- [x] All tasks have automated verify steps + live PostgreSQL E2E runtime validation
- [x] Security checks cover file spoofing, cross-tenant ownership, token protection, and prompt injection
- [x] `nyquist_compliant: true`
- [x] Phase 2 Gravitas contracts (`phase-02-01`, `phase-02-02`, `phase-02-03`) recorded with `VERDICT: PASS`

**Approval:** Automated & functional verification passed 2026-12-05 (human Chrome visual check & optional external OAuth/Gemini credentials explicitly noted)
