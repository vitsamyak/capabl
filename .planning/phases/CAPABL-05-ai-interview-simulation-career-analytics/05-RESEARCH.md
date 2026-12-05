# Phase 5: AI Interview Simulation & Career Analytics - Research

**Researched:** 2026-12-05
**Domain:** Adaptive multi-turn AI technical interview ("Aria"), optional browser SpeechRecognition capture, structured rubric scoring, and Recharts longitudinal Career Analytics
**Confidence:** HIGH

## Codebase & Schema Alignment

- **Database Schema:** `InterviewSession`, `InterviewTurn`, `Submission`, `DigitalTwin`, `TwinSkill`, `EvidenceArtifact`, and `TwinActivityEvent` are already present in `prisma/schema.prisma`. Zero database migrations are needed.
- **Auth & Middleware:** `/interview/:path*` and `/analytics/:path*` are already protected in `src/middleware.ts`, and API routes follow `auth()` (`@/lib/auth`) returning HTTP `401` when unauthenticated and scoping all queries strictly to `session.user.id`.
- **Visual System:** Google Stitch `skilltwin_ai_interview/code.html` and `skilltwin_skill_analytics/code.html` translated to **CAPABL** under `.planning/research/DESIGN.md` (`#0B0B0B`/`#171717`/`#292929` + `#C6B99F`/`#91A58C`/`#C6A56B`). MotionSites reference: `atlas-lab` & `ascera-ai` dark editorial analytics layout.

## Technical Architecture (`INTV-01`, `INTV-02`, `ANLY-01`)

1. **Adaptive Multi-Turn Interview Engine (`src/lib/ai/interview-engine.ts`):**
   - Generates adaptive opening & follow-up interview turns ("Aria — AI Principal Architect") conditioned on `targetRole`, `difficulty` (`Medium`, `Hard`, `Staff`), `category` (`System Design`, `Backend & APIs`, `Frontend Architecture`, `Behavioral & Leadership`), and prior `InterviewTurn` history.
   - All candidate transcript responses are sanitized and enclosed inside `<untrusted_candidate_submission>` XML tags before passing to `@google/genai` (`gemini-2.5-flash`), preventing prompt-injected rubric overrides.
   - Final completion evaluation validates outputs with Zod (`overallScore`, `technicalAccuracy`, `communicationScore`, `problemSolvingScore`, `strengths`, `improvements`, `recommendedSteps`).
   - When `GEMINI_API_KEY` is unset, runs an honest deterministic follow-up bank + depth/keyword rubric scorer (`provider: "deterministic-fallback"`) synced directly into `TwinSkill`, `TwinActivityEvent`, and `recalculateDigitalTwin`.
2. **Optional Browser Voice Capture (`INTV-02`):**
   - Uses browser `SpeechRecognition` / `webkitSpeechRecognition` progressively when supported by Chromium browsers, streaming interim/final spoken text into the live candidate draft box, while keeping a first-class keyboard composer so every browser works seamlessly without mic errors.
3. **Longitudinal Career Analytics Engine (`src/lib/analytics/engine.ts`):**
   - Computes Weekly & Monthly growth curves from real `TwinActivityEvent` history, weighted Assessment Performance across Coding Arena + Workplace Simulations + AI Interviews + Project Evidence, P75 Role Benchmark comparison across canonical domains, Core Strengths, Growth Areas, and Historical Performance Log.
   - Never fabricates scores when a category has `0` runs (`0` / `"No runs yet"`).
