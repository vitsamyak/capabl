---
phase: "5"
slug: "ai-interview-simulation-career-analytics"
status: draft
shadcn_initialized: true
preset: "capabl-editorial-enterprise"
created: "2026-12-05"
---

# Phase 5 — UI Design Contract

> Visual & interaction contract for `/interview` and `/analytics` under `.planning/research/DESIGN.md`.

---

## Visual Tokens & Libraries

| Property | Value |
|----------|-------|
| Surfaces & Borders | `#0B0B0B` canvas, `#111111` sidebar, `#171717` cards, `#1D1D1D` secondary controls, `#292929` borders |
| Text & Semantic Colors | `#F5F3EE` ivory, `#999999` secondary, `#707070` muted, `#C6B99F` champagne, `#91A58C` sage, `#C6A56B` warning, `#C77D75` end-session/danger |
| Charts & Motion | `recharts` (`AreaChart`, `BarChart` grouped vs benchmark), `CountUp`, `motion/react` subtle transitions, `lucide-react` (`strokeWidth={1.6}`) |
| Strict Color Guardrail | **Zero** `#4055FF`, cyan, purple, `animate-ping` neon rings, or legacy archive naming |

---

## Screen 1: AI Interview (`/interview`) — Stitch 8/4 Split

1. **Setup & Control Bar:** Target Role selector, Difficulty (`Medium`, `Hard`, `Staff`), Duration (`15m`, `30m`, `45m`), Category (`System Design`, `Backend & APIs`, `Frontend Architecture`, `Behavioral & Leadership`), and `Start New Interview` primary CTA (`#C6B99F`).
2. **Active Interview Workspace (`lg:col-span-8`):**
   - Session header: Aria monogram badge (`#1D1D1D`, border `#C6B99F`), status pill (`Live` / `Completed`), turn counter (`Turn X of 5`), tabular countdown timer, and `Complete & Grade` / `End Interview` action (`Button variant="destructive"`).
   - `Current Prompt` card displaying Aria's latest adaptive question.
   - `Response Composer & Optional Voice` bar: optional microphone toggle button (gracefully disabled/noted if Web Speech API unavailable in browser), restrained muted `#C6B99F` visualizer bars when actively recording, textarea response composer, and `Send Response` CTA.
   - `Live Transcription` log scrolling cleanly through `Aria` and `You` turns.
3. **Evaluation Summary Panel (`lg:col-span-4`):**
   - `ReadinessRing` (`overallScore` / `100` once completed, or `In Progress`).
   - 3 Progress Bars: `Technical Accuracy`, `Communication Score`, `Problem-Solving Score`.
   - `Strengths` (`#91A58C`), `Areas of Improvement` (`#C6A56B`), and `Recommended Next Steps` linking to `/arena` or `/roadmap`, plus past interview sessions switcher and non-accreditation disclaimer.

---

## Screen 2: Career Analytics (`/analytics`) — Stitch 12-Column Bento

1. **Header:** `Skill Analytics`, Target Role subtitle, and `Export Report` secondary button (downloads sanitized JSON telemetry snapshot).
2. **Row 1:** `Overall Skill Growth` (`lg:col-span-8`) with `Weekly` / `Monthly` segmented toggle + Recharts `AreaChart` (`#C6B99F`) AND `Assessment Performance` (`lg:col-span-4`) weighted mode cards (`Coding Arena`, `Workplace Tasks`, `AI Interview`, `Evidence Audits`).
3. **Row 2:** `Skill-wise Competency` horizontal bars (`lg:col-span-6`) AND `Industry Benchmark Comparison` (`lg:col-span-6`) Recharts grouped `BarChart` (`You` `#C6B99F` vs `P75 Benchmark` `#4A4A4A`).
4. **Row 3:** `Core Strengths` (`lg:col-span-6`, `#91A58C`) AND `Growth Areas` (`lg:col-span-6`, `#C6A56B`).
5. **Row 4:** `Historical Performance Log` (`lg:col-span-7`) AND `AI Recommendations` (`lg:col-span-5`) + non-accreditation notice.
