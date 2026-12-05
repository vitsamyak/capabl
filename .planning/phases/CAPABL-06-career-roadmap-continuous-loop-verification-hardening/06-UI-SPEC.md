---
phase: "6"
slug: "career-roadmap-continuous-loop-verification-hardening"
status: draft
shadcn_initialized: true
preset: "capabl-editorial-enterprise"
created: "2026-12-05"
---

# Phase 6 — UI Design Contract

> Visual & interaction contract for `/roadmap` preserving `stitch_skilltwin_digital_twin_platform/skilltwin_career_roadmap/code.html` under `.planning/research/DESIGN.md`.

---

## Visual Tokens & Motion References

| Property | Value |
|----------|-------|
| Surfaces & Borders | `#0B0B0B` canvas, `#111111` sidebar & inner cards, `#171717` bento cards, `#1D1D1D` subtle controls, `#292929` borders |
| Text & Semantic Colors | `#F5F3EE` ivory, `#999999` secondary, `#707070` muted, `#C6B99F` champagne, `#91A58C` verified/completed sage, `#C6A56B` partial/in-progress amber, `#C77D75` missing/gap terracotta |
| Component & Motion References | Stitch `skilltwin_career_roadmap/code.html`, MotionSites `apex-program-accordion` & `rocket-faq` expandable checklist modules, React Bits `CountUp` & `@react-bits/AnimatedContent-TS-TW`, `ReadinessRing`, `ProgressBar`, `lucide-react` (`strokeWidth={1.6}`) |
| Strict Color Guardrail | **Zero** `#4055FF`, neon blue/cyan/purple, pill bloat, `animate-ping`, or legacy archive names |

---

## Screen: Career Roadmap & Skill Gap Analysis (`/roadmap`)

1. **Row 1 — Role Calibration Hero (`lg:col-span-8`) + Readiness Ring (`lg:col-span-4`):**
   - Left (`8 cols`): Badge (`Adaptive Path` + last synced timestamp), `Career Roadmap` heading, subtitle, Target Job Role selector (`Senior Full-Stack Engineer`, `Staff Platform Engineer`, `AI Systems Architect`, `Backend Distributed Systems Engineer`), Weekly Pace selector (`4`, `8`, `12`, `16 hrs / week`), and `Regenerate Path` secondary button.
   - Timeline Summary Strip (`3 cols`): `Estimated Timeline` (`X Weeks`), `Milestones` (`completed of total Completed`), and `Weekly Pace` (`X hrs / week`).
   - Right (`4 cols`): `<ReadinessRing value={readinessScore} suffix="%" label="Match" />` plus distance copy (`{100 - readinessScore}% away from target readiness`).
2. **Row 2 — Skill Gap Analysis (`lg:col-span-4`) + Interactive Milestone Timeline (`lg:col-span-8`):**
   - Left (`4 cols` — `ROAD-01`): Header (`Skill Gap Analysis`, gap count badge in `#C77D75`), filter tabs (`All`, `Missing`, `Acquired`), and compact skill gap cards displaying skill name, status tag (`Verified` `#91A58C`, `Partial` `#C6A56B`, `Missing` `#C77D75`), `<ProgressBar>`, and `Current: X%` vs `Target: Y%`.
   - Right (`8 cols` — `ROAD-02`): `Interactive Milestone Timeline` header + overall task completion `%` `<ProgressBar>`, connected vertical timeline (`border-l-2 border-[#292929]`), and expandable milestone accordion cards (In-Progress expanded by default; smooth height/opacity transitions):
     - Status node (`#91A58C` completed, `#C6B99F` in_progress, `#292929` upcoming)
     - Header: `timeframe`, status badge, milestone title, `done / total tasks`, chevron indicator
     - Body: milestone description, interactive persistent task checkboxes (`PATCH /api/roadmap/tasks`), curated external/study resource pills, and deep links to `/arena`, `/assessments`, `/interview`, plus CAPABL non-accreditation evaluation disclaimer.
