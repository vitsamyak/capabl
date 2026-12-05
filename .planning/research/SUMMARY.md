# Project Research Summary

**Project:** CAPABL — *Turn Potential Into Proof.*
**Domain:** AI-Powered Professional Digital Twin & Career Readiness Platform
**Researched:** 2026-12-05
**Confidence:** HIGH (grounded in supplied Google Stitch archive and stated architecture stack)

## Executive Summary

**Capabl** transforms scattered career artifacts (resumes, GitHub repositories, projects, certificates) and dynamic technical evaluations (practical coding challenges, workplace task simulations, and AI-led technical interviews) into an evidence-backed Professional Digital Twin. Unlike generic resume builders or static quiz sites, Capabl ties every skill score to verifiable artifact provenance, benchmarks the user against target engineering roles, identifies skill gaps, and generates an actionable learning roadmap that updates continuously as new evidence arrives.

The visual identity and 10-screen user experience are already defined in the Google Stitch design archive (`design.zip`, inspired by `designImage.jpg`): a corporate dark-minimalist analytical workspace built on obsidian/charcoal tonal stepping (`#080808`–`#131313`–`#1C1B1B`), crisp low-contrast 1px hairlines, electric cobalt (`#4055FF`) primary CTAs, `Manrope` + `Inter` + `JetBrains Mono` typography with `tabular-nums`, and a persistent `240px` collapsible left sidebar with a `64px` top utility bar.

## Key Findings

### Recommended Stack
- **Frontend & App:** Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, React Bits (`@react-bits`), Recharts, Monaco Editor.
- **Backend & Data:** Node.js (`v26.12.1` verified locally), PostgreSQL, Prisma ORM.
- **AI & Integrations:** Google Gemini API (structured JSON extraction, interview simulation, rubric grading, roadmap generation), GitHub OAuth & REST/GraphQL API, PDF/DOCX resume parser, isolated coding sandbox.

### Expected Features (12 Capabilities Across 10 Screens)
- **Table stakes:** Auth & Settings, 8-step Onboarding, Resume analysis, GitHub sync, Project/Certificate linking, AI skill extraction, Digital Twin profile & Main Dashboard, Coding Arena, Workplace Task simulations, AI Interview simulation, Skill Gap & Readiness evaluation, Learning Roadmap, and Continuous Profile updates.
- **Critical boundary:** All scores and badges are **AI-assisted, evidence-backed platform evaluations**, never formally accredited certifications.

### Critical Pitfalls to Avoid
1. Unsandboxed execution of Coding Arena submissions.
2. Uncalibrated/hallucinated LLM scores detached from deterministic formulas and evidence provenance.
3. Ambiguous accreditation claims.
4. Visual drift away from the Google Stitch dark obsidian system or leakage of legacy naming.
5. Next.js SSR hydration errors with Monaco Editor, Recharts, or audio/mic APIs.
6. Conflicting project state between GSD and Gravitas.

## Implications for Roadmap (6 Vertical Phases)

1. **Phase 1: Foundation, Design System & Authentication** — Scaffold Next.js + TS + Tailwind + shadcn/ui + React Bits tokens, PostgreSQL/Prisma core schema, shared App Shell, Landing Page, Auth (Email + Google), and Settings foundation.
2. **Phase 2: Onboarding & Evidence Ingestion Pipeline** — Build the 8-step Onboarding wizard, PDF/DOCX Resume Analysis, GitHub OAuth & repo sync, Project/Certificate linking, and Gemini-backed AI Skill Extraction.
3. **Phase 3: Digital Twin Core & Main Dashboard** — Implement deterministic Twin synthesis/versioning, Main Dashboard (KPI tiles, Career Readiness ring, Skill Growth, Recommended Actions, Recent Results), My Digital Twin (Skill Radar/Growth toggle, Evidence-Backed Skills table, Portfolio, Activity, public share toggle).
4. **Phase 4: Coding Arena & Workplace Task Simulations** — Integrate Monaco Editor split-pane arena, isolated code execution sandbox, deterministic test-case runner, AI code-quality feedback, and scenario-based Workplace Task simulations feeding Continuous Twin Updates.
5. **Phase 5: AI Interview Simulation & Career Analytics** — Build adaptive AI Interview workspace ("Aria", role/difficulty config, live transcription, voice/text input, rubric telemetry) and Career Analytics (weekly/monthly trend chart, P75 industry benchmarks, strengths/growth areas, exportable report).
6. **Phase 6: Career Roadmap, Continuous Loop & Verification Hardening** — Implement Skill Gap Analysis, interactive expandable Career Roadmap with milestone task persistence, full end-to-end Continuous Profile Update loop, security/accessibility/performance hardening, and Gravitas + GSD full milestone verification.

---
*Researched: 2026-12-05*
