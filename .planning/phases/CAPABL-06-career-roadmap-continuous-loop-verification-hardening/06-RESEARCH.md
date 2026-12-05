# Phase 6: Career Roadmap, Continuous Loop & Verification Hardening - Research

**Researched:** 2026-12-05
**Domain:** Role-calibrated Skill Gap Analysis (`ROAD-01`), Interactive Career Roadmap & Milestone Timeline (`ROAD-02`), and Continuous Digital Twin & Roadmap Synchronization (`SYNC-01`)
**Confidence:** HIGH

## Existing Architecture & Gap Audit

1. **Database Schema (`prisma/schema.prisma`):**
   - `CareerRoadmap` (`userId`, `targetRole`, `estimatedWeeks`, `weeklyHours`), `RoadmapMilestone` (`roadmapId`, `orderIndex`, `timeframe`, `title`, `description`, `status`, `resources`), and `MilestoneTask` (`milestoneId`, `title`, `completed`) are already present and migrated in PostgreSQL 17. Zero schema migration is needed.
2. **Middleware & Navigation (`src/middleware.ts`, `src/components/layout/Sidebar.tsx`):**
   - `/roadmap/:path*` is already protected in Edge middleware (`src/middleware.ts`), and `Sidebar.tsx` already links `Learning Roadmap` -> `/roadmap`.
3. **Continuous Synchronization Audit (`SYNC-01`):**
   - Codebase search (`grep -rn "recalculateDigitalTwin" src/`) confirmed `recalculateDigitalTwin(userId)` is currently called on:
     - `POST /api/arena/submit`
     - `POST /api/assessments/workplace`
     - `POST /api/interview/complete`
     - `POST /api/twin/recalculate`
   - **Gaps identified to close in Phase 6 (`06-01`):**
     - `POST` / `DELETE /api/evidence` does not currently trigger `recalculateDigitalTwin(userId)` or log `TwinActivityEvent`.
     - `POST /api/evidence/resume` does not currently trigger `recalculateDigitalTwin(userId)` or log `TwinActivityEvent`.
     - `POST` / `DELETE /api/integrations/github` does not currently trigger `recalculateDigitalTwin(userId)` or log `TwinActivityEvent`.
     - `PATCH /api/settings` (when `targetRole` changes) does not update the active `DigitalTwin.targetRole` / `CareerRoadmap.targetRole` or call `recalculateDigitalTwin(userId)`.
     - Closing these 4 mutation routes ensures **every** evidence, repository, resume, settings, assessment, arena, interview, and milestone update triggers continuous Twin & Roadmap synchronization (`SYNC-01`).
4. **Visual & Library Alignment:**
   - Google Stitch `stitch_skilltwin_digital_twin_platform/skilltwin_career_roadmap/code.html` defines the 12-column `/roadmap` bento (Top Role Selector + Timeline Strip `8 cols` + Readiness Gauge `4 cols`, followed by Skill Gap Analysis `4 cols` + Connected Milestone Timeline `8 cols`).
   - MotionSites `find_designs` matches (`apex-program-accordion`, `rocket-faq`) reinforce dark charcoal expandable curriculum accordions with checklist lessons.
   - `shadcn` `@react-bits` registry is configured (`components.json`) with `CountUp.tsx` installed and `@react-bits/AnimatedContent-TS-TW` available for restrained section reveals.
