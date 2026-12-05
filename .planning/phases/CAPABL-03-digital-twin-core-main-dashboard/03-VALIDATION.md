---
phase: "3"
slug: "digital-twin-core-main-dashboard"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-05"
---

# Phase 3 — Validation Strategy

> Validation & Gravitas verification contract for Phase 3 (`TWIN-01`, `TWIN-02`, `TWIN-03`, `TWIN-04`).

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `5.1.2` |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npx tsc --noEmit && npm run test` |
| **Full suite command** | `npx tsc --noEmit && npm run lint && npm run test && npm run build` |

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|--------|
| 03-01-01 | 01 | 1 | TWIN-01 | T-03-01 | Deterministic Twin engine computes bounded `0..100` domain, overall, and readiness scores linked to `EvidenceArtifact` rows | unit | `npm run test` | ⬜ pending |
| 03-01-02 | 01 | 1 | TWIN-01 | T-03-01 | `GET /api/twin` & `POST /api/twin/recalculate` require auth (`401`) and scope strictly to `session.user.id` | integration | `npm run test` | ⬜ pending |
| 03-02-01 | 02 | 2 | TWIN-02 | — | Main Dashboard `/dashboard` renders 4 KPIs, alignment banner, skill distribution, recommendations, filterable table, and readiness ring using real DB data | unit + build | `npm run build` | ⬜ pending |
| 03-03-01 | 03 | 3 | TWIN-03 | — | My Digital Twin `/twin` renders Recharts Radar/Growth toggle, 6 domains, filterable Evidence-Backed Skills ledger, portfolio, and activity feed | build | `npm run build` | ⬜ pending |
| 03-03-02 | 03 | 3 | TWIN-04 | T-03-02 | `/twin/[handle]` omits private PII (`email`, `passwordHash`, raw resume `extractedText`), returns 404 when `!isPublic`, and shows non-accreditation notice | integration | `npm run test` | ⬜ pending |

---

## Validation Sign-Off

- [ ] Deterministic scoring, domain aggregation, and `recalculate` endpoint pass tests
- [ ] Security check verifies zero PII / resume text leakage on `/twin/[handle]`
- [ ] Zero legacy brand or electric-blue style tokens across `src/`
- [ ] `nyquist_compliant: true` updated upon completion
