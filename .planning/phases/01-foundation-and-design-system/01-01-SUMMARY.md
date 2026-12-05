---
phase: 01-foundation-and-design-system
plan: 01
subsystem: infra
tags: [nextjs, typescript, tailwind, shadcn, react-bits, prisma, postgresql, appshell]
requires: []
provides:
  - Next.js 16 App Router + TypeScript strict + Tailwind v4 foundation with Capabl design tokens
  - shadcn/ui + @react-bits registry configured in components.json and BlurText installed
  - PostgreSQL Prisma schema (20261205051221_init) migrated to local capabl database
  - Responsive AppShell (240px/72px/mobile drawer Sidebar + 64px TopBar)
affects: [01-02, phase-02, phase-03, phase-04, phase-05, phase-06]
tech-stack:
  added: [next@16.5.0, react@19.3.1, prisma@6.19.3, next-auth@beta, zod, framer-motion, motion, lucide-react, vitest]
  patterns: [Tailwind v4 @theme inline Stitch tokens, PrismaClient singleton, Responsive AppShell]
key-files:
  created: [package.json, components.json, prisma/schema.prisma, src/lib/db.ts, src/components/layout/AppShell.tsx, src/components/layout/Sidebar.tsx, src/components/layout/TopBar.tsx, src/components/BlurText.tsx]
  modified: [src/app/globals.css, src/app/layout.tsx, .gitignore]
key-decisions:
  - "Pinned Prisma v6 (^6.19.3) for standard schema/DATABASE_URL compatibility"
  - "Fixed React 19 eslint-plugin-react-hooks errors in third-party BlurText.tsx without weakening lint rules"
requirements-completed: [FND-01, FND-02, FND-04]
duration: 6min
completed: 2026-12-05
status: complete
---

# Phase 1 Plan 01: Foundation, Prisma Schema & App Shell Summary

**Bootstrapped Next.js 16 + TypeScript + Tailwind v4 + shadcn/ui (`@react-bits`), migrated the Capabl PostgreSQL Prisma schema, and built the responsive 240px/72px/drawer `AppShell`.**

## Accomplishments
- Scaffolded Next.js 16.5.0 + React 19.3.1 + TypeScript strict + ESLint + Vitest config without modifying `design.zip` or `designImage.jpg`.
- Configured `components.json` with `"@react-bits": "https://reactbits.dev/r/{name}.json"`, verified live `@react-bits` discovery via `shadcn` MCP, and installed `@react-bits/BlurText-TS-TW` (adapted for React 19 strict hooks lint).
- Defined and migrated `prisma/schema.prisma` (`20261205051221_init`) against local PostgreSQL 17 `capabl` database (`User`, `Account`, `Session`, `DigitalTwin`, `Skill`, `TwinSkill`, `EvidenceArtifact`, `SkillEvidenceLink`, `AssessmentChallenge`, `Submission`, `InterviewSession`, `InterviewTurn`, `CareerRoadmap`, `RoadmapMilestone`, `MilestoneTask`, `TwinActivityEvent`).
- Built `Sidebar.tsx`, `TopBar.tsx`, and `AppShell.tsx` preserving the Google Stitch dark obsidian geometry and **CAPABL** branding.

## Verification
- `npx prisma validate` — exited 0
- `npx prisma migrate dev --name init` — applied `20261205051221_init` and generated Prisma Client v6.19.3
- `npx tsc --noEmit` — exited 0
- `npm run lint` — exited 0
- Gravitas verdict (Plan 01-01): `VERDICT: PASS`
