---
phase: "6"
slug: "career-roadmap-continuous-loop-verification-hardening"
status: verified-automated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-05"
---

# Phase 6 — Validation Strategy

> Validation & Gravitas verification contract for Phase 6 (`ROAD-01`, `ROAD-02`, `SYNC-01`).

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|--------|
| 06-01-01 | 01 | 1 | ROAD-01, ROAD-02 | T-06-01 | `computeSkillGapAnalysis` & Gemini/fallback roadmap generator sanitize `<untrusted_candidate_submission>` role/skill context and validate roadmap JSON strictly via Zod | unit | `npm run test` | ✅ green (7/7) |
| 06-01-02 | 01 | 1 | SYNC-01 | T-06-02 | Evidence CRUD, Resume upload, GitHub sync/disconnect, and Settings `targetRole` changes trigger continuous `recalculateDigitalTwin` + `syncCareerRoadmapForUser` | unit + integration + live E2E | `npm run test` | ✅ green (15/15 + E2E) |
| 06-02-01 | 02 | 2 | ROAD-01, ROAD-02, SYNC-01 | T-06-03 | `/api/roadmap` and `/api/roadmap/tasks` enforce `401` auth, check `milestone.roadmap.userId === session.user.id` (`404` otherwise), persist checkbox state, transition milestone status, and recalculate Twin | integration + live E2E | `npm run test` | ✅ green (7/7 + E2E) |
| 06-03-01 | 03 | 3 | ROAD-01, ROAD-02, SYNC-01 | — | `/roadmap` renders Role/Pace selector, ReadinessRing, `All`/`Missing`/`Acquired` filters, expandable milestone accordions, persistent checkboxes, zero `#4055ff`/`animate-ping`/legacy strings, and full cross-phase E2E passes | build + live E2E | `npm run build` | ✅ green (61/61 Vitest + 35/35 build + E2E) |
