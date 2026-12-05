# Phase 2: Onboarding & Evidence Ingestion Pipeline - Research

**Researched:** 2026-12-05
**Domain:** Multi-step onboarding state, PDF/DOCX parsing, GitHub OAuth & repository telemetry, and Gemini structured AI skill extraction
**Confidence:** HIGH

## User Constraints

No separate `CONTEXT.md` exists; Phase 2 honors all locked project decisions in `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md` (`ONBD-01`, `EVID-01`–`EVID-04`), `.planning/research/DESIGN.md`, and `GEMINI.md`:
- Brand: **CAPABL** (*Turn Potential Into Proof.*)
- Visual system: Luxury Editorial Meets Professional Enterprise SaaS (`#0B0B0B` / `#111111` / `#171717` / `#1D1D1D`, `#292929` borders, `#C6B99F` champagne accent, `#91A58C` sage, `#C6A56B` warning, `#C77D75` danger).
- Security: Strict MIME + magic-byte file validation (`<= 10MB`), encrypted/protected OAuth tokens, and prompt-injection delimiters + Zod output validation for untrusted resume/GitHub text.
- Truthfulness: AI-extracted baseline skills are evidence-linked evaluations, never formal accreditations.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| 8-step Onboarding UI & `Save & Exit` draft state | Browser/Client + Next.js App Router | PostgreSQL (`User.onboardingStep`, profile JSON) | Client manages immediate step transitions while API persists progress reliably across sessions |
| Resume PDF/DOCX validation & text extraction | Next.js API Route (Node.js runtime) | PostgreSQL (`EvidenceArtifact`) | File size, MIME/magic-byte validation, and text extraction must run server-side; never trust client extensions |
| GitHub OAuth & repository/commit sync | Next.js API Route + `@octokit/rest` | PostgreSQL (`Account`, `EvidenceArtifact`) | OAuth exchange and access-token storage stay server-side with row-level `userId` checks |
| Project & Certificate evidence CRUD | Next.js API Route | PostgreSQL (`EvidenceArtifact`) | Direct structured CRUD scoped strictly to `session.user.id` |
| AI Skill Extraction & Baseline Twin Synthesis | Next.js Server Service (`@google/genai` + `zod`) | PostgreSQL (`Skill`, `TwinSkill`, `SkillEvidenceLink`, `DigitalTwin`) | Server wraps untrusted text in isolation delimiters, validates Gemini JSON via Zod, and creates atomic DB links |

## Summary

Phase 2 transforms an empty user account into a populated, evidence-backed Capabl Digital Twin (`v1.0`). Rather than building fragile client-only wizards or trusting raw LLM prose, the pipeline splits into three clean stages: (1) an 8-step persistent Onboarding wizard (`ONBD-01`) with manual project/certificate evidence entry (`EVID-03`), (2) deterministic server-side ingestion of PDF/DOCX resumes (`EVID-01`) and GitHub repository telemetry (`EVID-02`), and (3) a Zod-validated Gemini extraction service (`EVID-04`) that maps all artifacts into `Skill`, `TwinSkill`, and `SkillEvidenceLink` records.

**Primary recommendation:** Implement deterministic ingestion and fallback normalization first so Onboarding (`Save & Exit`, resume text extraction, GitHub metadata, and manual evidence) works end-to-end even when `GEMINI_API_KEY` or `GITHUB_CLIENT_ID` is absent in local dev, with full Gemini structured synthesis active whenever credentials are present.

## Standard Stack (Planned for Phase 2 Execution)

| Library | Purpose | Why Standard |
|---------|---------|--------------|
| `@google/genai` | Gemini structured JSON skill extraction (`responseSchema`) | Official Google Gemini SDK supporting strict schema-constrained outputs |
| `@octokit/rest` | GitHub repository, language breakdown, and commit count indexing | Official typed GitHub REST client with pagination & rate-limit headers |
| `pdf-parse` | PDF text extraction in Node.js | Lightweight server-side text extraction without spawning external binaries |
| `mammoth` | DOCX text extraction (`extractRawText`) | Reliable pure-JS `.docx` parser without shell dependencies |
| `zod` (already installed) | Request, file metadata, and Gemini output validation | Already standardized across Phase 1 API routes |

## Security & Pitfall Mitigations

1. **File Upload Spoofing (`EVID-01`):** Check both `file.size <= 10 * 1024 * 1024` and leading magic bytes (`%PDF-` for PDF; `PK\x03\x04` ZIP signature for DOCX) before invoking parsers. Strip/truncate extracted text before passing to Gemini (`max 24,000 chars`) and store only sanitized metadata + extracted summary (not raw executable uploads).
2. **Prompt Injection (`EVID-04`):** Untrusted text from resumes and GitHub READMEs must be enclosed in explicit `<untrusted_artifact_data>` delimiters with system instructions forbidding score overrides, and parsed strictly through Zod (`score` clamped `0..100`, `confidence` `0..1`, `skillName` sanitized).
3. **GitHub Token Handling (`EVID-02`):** Store GitHub OAuth token in `Account` scoped to `userId`, never return `access_token` in API responses or client props, and provide clean disconnect/resync actions on both Onboarding Step 6 and Settings.
4. **Prisma Schema Extensions Needed:** Add `location`, `headline`, `educationInstitution`, `educationDegree`, `selectedSkills` (or `onboardingDraft` JSON) on `User` if needed so all 8 Onboarding steps persist cleanly across `Save & Exit`.
