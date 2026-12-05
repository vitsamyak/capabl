# Pitfalls Research

**Domain:** AI-Powered Professional Digital Twin & Assessment Platform (**CAPABL**)
**Researched:** 2026-12-05
**Confidence:** HIGH

## Critical Pitfalls

### Pitfall 1: Unsandboxed Code Execution in Coding Arena
**What goes wrong:** Running candidate JavaScript/Python/Go code via `eval`, `vm`, or `child_process` inside the Next.js API server exposes the host filesystem, environment variables (`GEMINI_API_KEY`, `DATABASE_URL`), and network.
**Why it happens:** Rapid hackathon/MVP shortcuts prioritize fast "Run Code" wiring over execution boundaries.
**How to avoid:** Route execution through a dedicated sandbox service (isolated Docker/Firecracker runner, Judge0, or browser-side WASM worker for supported languages) with zero secret access and hard CPU/memory/time limits.
**Phase to address:** Phase 4 (Coding Arena & Workplace Task Simulations).

### Pitfall 2: Hallucinated or Uncalibrated AI Skill Scores
**What goes wrong:** Asking an LLM to "rate the user 0–100" directly produces inconsistent, inflated scores that fluctuate wildly between runs and have no link to actual evidence.
**Why it happens:** Mixing unstructured LLM estimation with core profile metrics instead of separating evidence extraction from deterministic scoring.
**How to avoid:** Use Gemini with strict Zod-validated structured outputs to extract *verifiable claims & rubric sub-scores*, then compute overall Digital Twin scores and Readiness % via deterministic weighted formulas in TypeScript (`src/lib/twin/`).
**Phase to address:** Phase 2 & Phase 3 (Evidence Ingestion & Digital Twin Core).

### Pitfall 3: Misrepresenting AI Evaluations as Accredited Certifications
**What goes wrong:** "Verified" badges or "Certifications" phrasing misleads users or recruiters into believing Capabl grants accredited credentials.
**Why it happens:** Ambiguous UI copy on Twin badges and achievement cards.
**How to avoid:** Explicitly label platform outputs as "Evidence-Backed AI Evaluation" / "Capabl Verified Evidence", distinguish user-uploaded third-party certificates (e.g., AWS) from Capabl assessments, and display a clear non-accreditation notice on public Twin profiles and exports.
**Phase to address:** Phase 1, Phase 3, and Phase 6 (Verification & Hardening).

### Pitfall 4: Design Drift & Legacy Naming Leakage
**What goes wrong:** UI diverges from the Google Stitch dark obsidian system (e.g., generic light gradients, inconsistent card borders, mismatched sidebar widths) or retains the legacy archive name in visible UI/titles.
**Why it happens:** Implementing pages ad-hoc without referencing `.planning/DESIGN-SYSTEM.md` and `UI-SPEC.md`.
**How to avoid:** Lock Tailwind tokens, Manrope/Inter/JetBrains Mono fonts, `#080808`/`#131313`/`#1C1B1B`/`#4055FF` surfaces, and **CAPABL** ("Turn Potential Into Proof.") branding in Phase 1 before building downstream pages.
**Phase to address:** Phase 1 (Foundation & Design System).

### Pitfall 5: React Bits / Monaco / Recharts SSR Hydration Mismatches
**What goes wrong:** Browser-only libraries (`@monaco-editor/react`, Recharts responsive containers, Web Audio mic recording in AI Interview) crash during Next.js SSR or cause hydration warnings.
**Why it happens:** Importing DOM/window-dependent components into Server Components without `"use client"` and dynamic imports (`ssr: false` where required).
**How to avoid:** Isolate Monaco Editor, Recharts wrappers, and Web Audio / speech capture into dedicated `"use client"` components loaded via `next/dynamic(..., { ssr: false })` with matching dark skeleton fallbacks.
**Phase to address:** Phase 3, Phase 4, Phase 5.

### Pitfall 6: Dual State Divergence Between GSD and Gravitas
**What goes wrong:** Maintaining separate roadmaps or conflicting task lists in `.planning/` and `.gravitas/` causes future sessions to lose track of truth.
**Why it happens:** Treating Gravitas as a second project tracker instead of a per-task execution/verification contract runtime.
**How to avoid:** Keep `.planning/` (GSD) as the **single** source of truth for roadmap, requirements, and session state; generate Gravitas contracts (`contract.json`) scoped strictly to active execution tasks and write verification verdicts back into GSD `SUMMARY.md` / `VERIFICATION.md` / `STATE.md`.
**Phase to address:** All phases (documented in `GEMINI.md` and `STATE.md`).

---
*Researched: 2026-12-05*
