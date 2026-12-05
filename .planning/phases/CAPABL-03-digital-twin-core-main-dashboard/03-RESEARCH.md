# Phase 3: Digital Twin Core & Main Dashboard - Research

**Researched:** 2026-12-05
**Domain:** Deterministic Digital Twin competency scoring, Recharts Radar/Growth analytics, Overview Dashboard, My Digital Twin profile (`/twin`), and privacy-preserving public share (`/twin/[handle]`)
**Confidence:** HIGH

## User Constraints & Design Sources

Phase 3 implements `TWIN-01`, `TWIN-02`, `TWIN-03`, and `TWIN-04` using existing Prisma models (`User`, `DigitalTwin`, `Skill`, `TwinSkill`, `EvidenceArtifact`, `SkillEvidenceLink`, `Submission`, `InterviewSession`, `TwinActivityEvent`, `CareerRoadmap`) — **zero duplicate schema tables required**.

- **Design System:** `.planning/research/DESIGN.md` (Luxury Editorial Meets Professional Enterprise SaaS: `#0B0B0B` / `#111111` / `#171717` / `#1D1D1D`, `#292929` borders, `#F5F3EE` / `#999999` / `#707070` text, `#C6B99F` warm champagne accent, `#91A58C` sage, `#C6A56B` warning, `#C77D75` danger; zero bright blue or neon glows).
- **Layout Sources:** Google Stitch `skilltwin_main_dashboard/code.html` and `skilltwin_my_digital_twin/code.html`, translated to **CAPABL**.
- **MotionSites Inspiration:** `ascera-ai` (warm neutral/cream dark analytics contrast), `minimal-workflow-saas`, and `quantum-core` (quiet crisp data density, tabular numbers).
- **React Bits Components:** `CountUp-TS-TW` (`@react-bits/CountUp-TS-TW` via `components.json`) for animated numeric KPI readouts (`tabular-nums`).
- **Truthfulness Boundary:** All baseline and aggregated scores reflect actual ingested `EvidenceArtifact` + `TwinSkill` + `Submission` + `InterviewSession` records; recommendations and readiness metrics derive transparently from real missing/unverified skills, and every Twin profile carries the non-accreditation notice.

## Architectural Decisions

| Concern | Decision | Rationale |
|---------|----------|-----------|
| **Data Model** | Reuse existing Phase 1/2 Prisma tables (`DigitalTwin`, `TwinSkill`, `SkillEvidenceLink`, `EvidenceArtifact`, `TwinActivityEvent`, `Submission`, `InterviewSession`) | Avoids schema bloat and keeps Phase 4–6 assessments feeding the exact same Twin ledger |
| **Twin Synthesis & Domain Scoring (`TWIN-01`)** | Create `src/lib/twin/engine.ts` (`computeTwinSnapshot`, `buildDomainAverages`, `computeGrowthSeries`, `recalculateDigitalTwin`) | Centralizes deterministic domain scoring across the 6 canonical domains (`Frontend`, `Backend`, `Systems`, `Cloud & DevOps`, `AI & Data`, `Architecture`), readiness %, and strength/gap detection |
| **Charts (`TWIN-02`, `TWIN-03`)** | Install `recharts` for `SkillRadarChart` (`RadarChart` + `AreaChart` growth toggle) and `SkillGrowthMiniChart` (`BarChart`/`AreaChart`) | Real responsive SVG charts replacing static HTML placeholders while styled in `#C6B99F` + `#91A58C` + `#292929` |
| **Public Privacy Boundary (`TWIN-04`)** | `/twin/[handle]` loads strictly via safe explicit Prisma `select` omitting `email`, `passwordHash`, `location`, `resumeParsedAt`, raw `extractedText`, and `Account` tokens; returns `notFound()` when `!user.isPublic` | Guarantees zero PII or private resume text leaks even if user enables public profile |

## Security & Privacy Checkpoints

1. **`T-03-01` Authenticated Twin APIs:** `GET /api/twin` and `POST /api/twin/recalculate` require valid `auth()` session and scope every query strictly to `userId: session.user.id`.
2. **`T-03-02` Public Twin `/twin/[handle]` Isolation:** Only queries `where: { publicHandle: handle, isPublic: true }`; never selects or serializes `email`, `passwordHash`, `twoFactorEnabled`, `resume.metadata.extractedText`, or `Account` rows. Returns HTTP 404 (`notFound()`) when private or unknown handle.
