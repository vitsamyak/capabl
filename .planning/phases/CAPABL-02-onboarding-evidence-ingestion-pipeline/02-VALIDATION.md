---
phase: "2"
slug: "onboarding-evidence-ingestion-pipeline"
status: draft
nyquist_compliant: false
wave_0_complete: false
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
| **Estimated runtime** | ~15 seconds |

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|--------|
| 02-01-01 | 01 | 1 | ONBD-01 | T-02-01 | Authenticated ownership on `GET/PATCH /api/onboarding` | integration | `npm run test` | ⬜ pending |
| 02-01-02 | 01 | 1 | EVID-03 | T-02-02 | Project/cert URLs & inputs Zod-validated and scoped to `userId` | integration | `npm run test` | ⬜ pending |
| 02-01-03 | 01 | 1 | ONBD-01 | — | 8-step Onboarding UI builds and persists `Save & Exit` | build | `npm run build` | ⬜ pending |
| 02-02-01 | 02 | 2 | EVID-01 | T-02-03 | Reject >10MB or spoofed MIME/magic-bytes; extract PDF/DOCX text safely | unit + integration | `npm run test` | ⬜ pending |
| 02-02-02 | 02 | 2 | EVID-02 | T-02-04 | GitHub OAuth tokens never leaked to client; sync/disconnect scoped to `userId` | integration | `npm run test` | ⬜ pending |
| 02-03-01 | 03 | 3 | EVID-04 | T-02-05 | Untrusted text wrapped in injection delimiters; Gemini output Zod-validated & clamped `0..100` | unit + integration | `npm run test` | ⬜ pending |
| 02-03-02 | 03 | 3 | EVID-04 | — | `Skill`, `TwinSkill`, and `SkillEvidenceLink` rows created transactionally | integration + build | `npx tsc --noEmit && npm run build` | ⬜ pending |

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| End-to-end 8-step Onboarding UI visual polish & drag-and-drop UX | ONBD-01, EVID-01 | Visual layout & interactive step transitions | Run `npm run dev`, sign in, visit `/onboarding`, step 1–8 with resume upload and verify `#0B0B0B`/`#171717`/`#C6B99F` fidelity |
| Live GitHub OAuth redirect & Gemini extraction (when keys configured) | EVID-02, EVID-04 | External OAuth & API credentials | Configure `GITHUB_CLIENT_ID`/`GEMINI_API_KEY` in `.env` and trigger GitHub sync + Twin generation |

---

## Validation Sign-Off

- [ ] All tasks have automated verify steps
- [ ] Security checks cover file spoofing, token protection, and prompt injection
- [ ] `nyquist_compliant: true` set after Phase 2 execution

**Approval:** pending Phase 2 execution
