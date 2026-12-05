---
phase: "5"
slug: "ai-interview-simulation-career-analytics"
status: verified-automated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-05"
---

# Phase 5 — Validation Strategy

> Validation & Gravitas verification contract for Phase 5 (`INTV-01`, `INTV-02`, `ANLY-01`).

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|--------|
| 05-01-01 | 01 | 1 | INTV-01, INTV-02 | T-05-01 | Candidate interview turns wrapped in `<untrusted_candidate_submission>` delimiters; rubric output Zod-validated `0..100` | unit | `npm run test` | ✅ green (6/6) |
| 05-01-02 | 01 | 1 | INTV-01, INTV-02 | T-05-02 | `/api/interview/*` routes enforce `401`, validate `sessionId` ownership (`userId: session.user.id`), persist `InterviewSession`/`InterviewTurn`, and recalculate `DigitalTwin` | integration + live E2E | `npm run test` | ✅ green (6/6 + E2E) |
| 05-02-01 | 02 | 2 | INTV-01, INTV-02 | — | `/interview` UI renders Aria workspace, optional Web Speech mic fallback, transcript, and Evaluation Summary cleanly | build + SSR | `npm run build` | ✅ green (`200` SSR) |
| 05-03-01 | 03 | 3 | ANLY-01 | T-05-03 | `buildCareerAnalytics` & `/api/analytics` enforce `401`, compute real DB trajectories/benchmarks without fabricated metrics | unit + integration + live E2E | `npm run test` | ✅ green (3/3 + E2E) |
| 05-03-02 | 03 | 3 | ANLY-01 | — | `/analytics` renders Weekly/Monthly AreaChart, grouped P75 BarChart, strengths/gaps, history, recommendations, and Export Report | build + SSR | `npm run build` | ✅ green (`200` SSR) |
