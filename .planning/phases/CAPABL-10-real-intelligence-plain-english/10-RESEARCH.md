# Phase 10 Research: Real Intelligence & Plain English Transformation

**Status:** Planning & Research Complete (Awaiting Human Approval before Implementation)
**Date:** 2026-12-05
**Scope:** Transform CAPABL from seeded prototypes and heuristic fallbacks into a real AI-powered, evidence-backed platform rewritten in clear, simple English while preserving the approved visual design system and isolated Judge Demo workspaces.

---

## 1. Executive Audit: Current Prototype & Dummy/Fallback Inventory

Inspecting every engine, API route, schema table, and UI surface revealed **38 concrete locations** where CAPABL currently relies on deterministic heuristics, hardcoded baselines, silent fallbacks, decorative/non-functional UI elements, or enterprise jargon:

### A. AI & Deterministic Fallbacks (`src/lib/ai/*`, `src/lib/roadmap/*`)
1. **Hardcoded Deprecated Model String (`"gemini-2.5-flash"`):** Used in `src/lib/ai/extract-skills.ts:259`, `src/lib/ai/evaluate-submission.ts:175,239`, `src/lib/ai/interview-engine.ts:318,371,579`, and `src/lib/roadmap/engine.ts:483`. Google deprecated `gemini-2.5-flash` in favor of current Gemini Flash generations; relying on automatic legacy routing without a configurable `GEMINI_MODEL` env var risks breaking changes.
2. **Skill Extraction Fallback (`src/lib/ai/extract-skills.ts:157-241, 246-300`):** Silently runs `extractSkillsDeterministically()` (substring matching + baseline formula `54 + count*10` capped at `82`, `"Declared only"` = `36`) on missing key or Gemini error.
3. **Coding Review Fallback (`src/lib/ai/evaluate-submission.ts:77-155, 166-200`):** Silently scores code quality with regex checks (`/\b(Map|Set)\b/` and nested-loop regex) emitting `"O(1) / O(N) est."` and leaked internal string `"Heuristic static analysis (GEMINI_API_KEY unset): ..."`.
4. **Workplace Rubric Fallback (`src/lib/ai/evaluate-submission.ts:261-314`):** Silently grades scenarios via word count (`words / 45 * 45`) + fixed keyword substring matches in `challenge.testCases`, leaking `"Deterministic rubric evaluation (GEMINI_API_KEY unset): ..."` even on transient runtime errors.
5. **Interview Canned Openings & Keyword Scoring (`src/lib/ai/interview-engine.ts:154-280, 307-398, 401-555`):**
   - Fixed `OPENING_PROMPTS` lookup table (`154-190`) and keyword-matching `buildAdaptiveDeterministicFollowUp` (`192-280`).
   - `deterministicEvaluateInterview` computes `Technical Accuracy`, `Communication`, `Problem Solving` (`25..95`) from word counts and domain keyword density.
   - `src/app/api/interview/complete/route.ts:83` hardcodes `provider: "deterministic-fallback" as const` when re-reading an already-completed interview, masking real Gemini evaluations.
6. **Career Roadmap Hardcoded Roles & Fallback (`src/lib/roadmap/engine.ts:116-278, 381-511`):**
   - `ROLE_BLUEPRINTS` only defines 4 roles (`Senior Full-Stack Engineer`, `Staff Platform Engineer`, `AI Systems Architect`, `Backend Distributed Systems Engineer`). Arbitrary target roles fall back via keyword regex or default to `Senior Full-Stack Engineer`.
   - `buildDeterministicRoadmapDraft` emits static template tasks whenever Gemini is unavailable, and `CareerRoadmapView.tsx` never surfaces `provider`.

### B. GitHub & Resume Ingestion (`src/lib/github/*`, `src/lib/parsers/*`)
7. **Shallow GitHub Sync (`src/lib/github/sync.ts:20-54`):** Fetches only `visibility: "public"`, `per_page: 12`, slicing top 8 non-fork repos with shallow metadata (`name`, `description`, `language`, `stars`, `forks`, `topics`). **Does NOT** paginate, inspect language byte distributions, analyze commit cadence/authors, read `README.md` or dependency manifests, inspect source snippets, summarize projects with AI, cache ETags (`If-None-Match`), track rate limits, or revoke tokens upstream on disconnect.
8. **Unstructured Resume Ingestion (`src/lib/parsers/resume.ts:104-149`, `/api/evidence/resume/route.ts:60-101`):** Extracts plain raw text (`preview` 400 chars) only. Does not extract structured experience, education, projects, or skill claims; provides no user review/correction step; silently overwrites prior resume artifact; lacks a delete/remove button in `OnboardingWizard.tsx` Step 5.

### C. Digital Twin, Analytics & Assessments (`src/lib/twin/*`, `src/lib/analytics/*`, `src/lib/assessments/*`, `src/lib/sandbox/*`)
9. **Synthetic Growth Points (`src/lib/twin/engine.ts:280-314`):** `buildGrowthSeries` injects a synthetic `+2` delta whenever an event's `scoreDelta` is `null`, `<= 0`, or `> 25`, producing fabricated upward movement.
10. **Misleading Unsynced Twin Defaults (`src/lib/twin/engine.ts:548-564, 791-798`):** Missing `targetRole` defaults to `"Senior Full-Stack Engineer"`, missing twin defaults `lastSyncedAt` to `new Date()` (showing an empty user as synced right now).
11. **Arbitrary Analytics Formulas & Benchmarks (`src/lib/analytics/engine.ts:91-107, 169-187, 371-428`):**
    - `getRoleP75Baseline` (`74`–`82` + `±6`/`-8` title regex) pretends to be `"Industry P75 Benchmarks"`.
    - `assessmentModes` advertises `weightPercent: 35 / 25 / 25 / 15`, which does not match `computeOverallAndReadiness` (`twin/engine.ts:208-220`).
    - `evidenceScore` awards minimum `55/100` for any unverified artifact (`(verified/total)*40 + 55`).
    - `buildTrajectorySeries` drops negative deltas.
12. **Coding Arena Incomplete Language Harnesses (`src/lib/assessments/catalog.ts:100-294`, `src/lib/sandbox/runner.ts:420-433`):**
    - UI offers `Python (Remote Sandbox)` and `Go (Remote Sandbox)`, yet dev fallback rejects Python/Go cleanly while `rate-limiter-bucket` Python/Go starters omit required methods and `testCases[].expression` strings are JavaScript snippets that cannot execute natively in Python/Go runners.
    - No legitimate external problem catalog integration (e.g., official Codeforces API) exists yet.
    - Production sandbox (`SANDBOX_API_URL`) fails closed properly, but hosted container deployment is still pending outside local repo.
13. **Workplace Scenarios Static Only (`src/lib/assessments/catalog.ts:297-483`):** Only 3 static scenarios exist; no AI scenario generator tailored to user target role or weak Twin skills, and rubric criterion scores are thrown away (`Submission` only stores `codeQualityScore` int & `aiFeedback` string, losing `criteriaScores`, `strengths`, `improvements` after refresh!).

### D. Broken / Non-Functional / Misleading UI Elements
14. **Decorative Search & Notifications (`TopBar.tsx:31-52`):** Search input is uncontrolled with no handler/results; Notifications bell button does nothing on click.
15. **Hardcoded Sidebar Readiness Floor (`Sidebar.tsx:228-239`):** Renders `Math.max(12, readiness)` (fake 12% bar on empty accounts), hardcoded `"Active"` green dot, and fallback `"Senior Full-Stack Engineer"`.
16. **Non-Functional Appearance & Notification Controls (`SettingsView.tsx:920-980, 1091-1133`):** `accentColor` updates DB but CSS hardcodes `#C6B99F`; Dark Mode badge has no toggle; notification toggles have no email/digest dispatcher; password save doesn't `await` server response before clearing & closing the form (`L508-516`); public link hardcodes `https://capabl.ai/twin/...` instead of origin (`L167-170`); resume `<input>` fails to reset value on error (`L865-871`).
17. **Interview UI Glitches (`InterviewWorkspace.tsx:164-171, 532-554, 619, 886`):** Countdown timer stops at `00:00` with no prompt; `"Turn X of 5"` denominator is arbitrary; mic equalizer bars are static CSS heights (`[10,16,12,18,11]`); clicking `"End & Grade"` with 0 answers immediately assigns `0/100` without confirmation; switching past sessions doesn't clear stale errors/drafts.
18. **Roadmap Destructive Auto-Wipe (`CareerRoadmapView.tsx:225-256`):** Changing role/pace dropdowns immediately deletes all existing milestones & checked tasks without confirmation; `lastSyncedAt` uses client `new Date()` when toggling tasks.
19. **Landing & Auth Polish (`LandingHero.tsx`, `AuthView.tsx`, `reset/page.tsx`):** Non-clickable bento cards with arrow hover states, plain `<p>` footer links, `"Keep me signed in"` checkbox unused in `AuthView.tsx`, missing Google OAuth loading/error `?error=` handling, hardcoded hero scores (`94%`, `91%`) without `"Sample Preview"` badge, and `reset/page.tsx` lacks upfront invalid-token feedback.
20. **Missing Async Job Visibility:** Long operations (GitHub indexing, resume extraction, AI synthesis, roadmap regeneration) block a single HTTP request with no persisted job status, progress steps, or stale-vs-fresh indicator.

---

## 2. External Service & Credential Audit

*Credential values are never logged or exposed. Status below reflects `.env` presence check on 2026-12-05.*

| Integration | Env Vars | Local `.env` Status | Live API Possible Today? | Rate Limits | Pricing / Cost Notes | Privacy & Security Boundary | Failure & Unavailable State |
|---|---|---|---|---|---|---|---|
| **Google Gemini API (`@google/genai`)** | `GEMINI_API_KEY`, *(add `GEMINI_MODEL`)* | `GEMINI_API_KEY`: **SET** | **Yes** *(must update deprecated `gemini-2.5-flash` to active Flash model)* | Free tier ~10 RPM / ~250k TPM; Paid Tier 1+ scales via project quotas | Pay-per-1M input/output tokens (Flash tiers low-cost; structured JSON reduces output tokens) | Never send raw OAuth tokens or entire private repos; sanitize candidate text in XML tags | Return HTTP `503` + `"AI analysis is temporarily unavailable. Try again in a moment."` — **never fabricate scores** |
| **GitHub OAuth & REST API (`@octokit/rest`)** | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, *(optional `ENCRYPTION_KEY` for at-rest OAuth tokens)* | **UNSET** | **No** (until Client ID/Secret set; public unauth limited to 60 req/hr) | **5,000 req/hr** authenticated; `304 Not Modified` ETag responses cost **0 quota** | Free for standard OAuth Apps & REST API | Encrypt OAuth tokens with AES-256-GCM; request `read:user user:email public_repo` (optional opt-in `repo`); send only bounded README/manifest/excerpt snippets to Gemini | Disable `"Connect GitHub"` with plain-English message; keep manual project addition open; handle `403`/`429` rate-limit reset timestamps cleanly |
| **Google OAuth** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | **UNSET** | **No** | Standard Google Identity OAuth quotas | Free | NextAuth adapter encrypts tokens via `encryptSecret` | Hide or disable Google button cleanly / surface clear `?error=` banner when OAuth fails |
| **Remote Code Sandbox (`docker/sandbox-runner/`)** | `SANDBOX_API_URL`, `SANDBOX_API_SECRET` (`ALLOW_LOCAL_SANDBOX` dev-only) | Remote: **UNSET** (`ALLOW_LOCAL_SANDBOX=SET` in dev) | Dev JS/TS: **Yes**; Prod / Python / Go: **No** until hosted container service deployed | Internal concurrency limit (`MAX_CONCURRENT_REMOTE_RUNS = 8`) + `5000ms` timeout | Hosting cost for lightweight ephemeral container service (Cloud Run / Fly / VPS Docker) | Production **must** fail closed (`503`); `--network=none`, `--read-only`, UID `10001`, `--cap-drop=ALL`, HMAC-SHA256 | Show `"Code runner is temporarily unavailable"` (`503` / `422`) rather than executing code in Next.js server |
| **Codeforces Public API** | None required (public endpoints) | N/A | **Yes** (`https://codeforces.com/api/problemset.problems`) | Official limit: max **1 request per 2 seconds** (`status: FAILED`, `Call limit exceeded` if faster) | Free public API | Cache problem catalog locally in PostgreSQL (`>= 6h` TTL); only link external statements / practice links, **never scrape copyrighted LeetCode/third-party HTML** | Serve cached catalog or original CAPABL executable problems cleanly if Codeforces API times out |
| **Transactional Email (Resend)** | `RESEND_API_KEY`, `EMAIL_FROM` | **UNSET** (`NODE_ENV=development` uses dev preview) | **No** (in prod) | Resend free tier ~100 emails/day | Free dev tier / paid tiers above quota | Single-use SHA-256 reset tokens (`30 min` TTL); invalidate prior sessions cleanly | Return `503` cleanly if prod email credentials missing; preserve dev-only preview strictly in `development` |
| **Distributed Rate Limiting (Upstash)** | `RATE_LIMIT_BACKEND`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash: **UNSET** (PostgreSQL fallback active) | Postgres: **Yes**; Upstash: **No** | Configurable per tier | Upstash generous free/pay-as-you-go REST tier | Atomic `RateLimitBucket` SQL fallback prevents race bypass | Explicit `429` + `Retry-After` headers; startup env check enforces valid prod config |
| **PostgreSQL Database** | `DATABASE_URL` | **SET** | **Yes** | Managed connection pooling recommended in prod | Local Postgres 17 free; Managed DB ~$15+/mo | Separate user/workspace `userId` scoping on every query | Clear error screen + health check failure |

---

## 3. Complete Target Architecture (Phase 10)

### 3.1 Adjusted Wave Architecture & Dependencies
Waves are ordered cleanly by technical dependency so every downstream intelligence engine builds on a unified, non-fabricating AI gateway:

```
Wave 1 (10-01): Plain English Copy System & UI Transformation (0 DB changes; sets shared UX/copy layer)
   │
   ▼
Wave 2 (10-02): Unified Gemini AI Gateway, Structured Resume Review & Transparent Twin Engine
   │
   ├──► Wave 3 (10-03): Real GitHub Repository Intelligence (OAuth revocation, pagination, ETag, bounded code/manifest analysis, AI summaries)
   ├──► Wave 4 (10-04): Interactive Adaptive AI Interview (Aria 6-category evaluation, mic/audio visualizer, strict empty-turn guard)
   ├──► Wave 5 (10-05): Real Coding Arena (Multi-language runner Python/Go/JS/TS, Codeforces API sync, AI code quality review)
   └──► Wave 6 (10-06): Real AI Workplace Simulations (Custom role-generated + curated scenarios, full persisted rubric breakdown)
           │
           ▼
Wave 7 (10-07): Real Analytics & Adaptive Career Roadmap (Formula-documented metrics, custom target roles, safe confirmation)
           │
           ▼
Wave 8 (10-08): Background Job Queue & Live Status Polling (PostgreSQL BackgroundJob, async GitHub/Resume/Twin/Roadmap jobs)
           │
           ▼
Wave 9 (10-09): Full Integration, Security Hardening, Judge Sandbox Isolation & Final Plain-English Regression Audit
```

### 3.2 GitHub Repository Intelligence Pipeline (Objective 1)
1. **OAuth & Revocation:** Scopes `read:user user:email public_repo` (optional `repo` upgrade if user explicitly opts into private analysis). `DELETE /api/integrations/github` decrypts token, calls GitHub OAuth `DELETE /applications/{client_id}/grant` / `/token` if OAuth keys exist, removes local `Account` + `github_repo` artifacts, and recalculates Digital Twin.
2. **Quota & Incremental Sync:** Store `githubEtag` and per-repo `pushedAt` / `lastAnalyzedSha` in `GitHubRepoAnalysis` (or `EvidenceArtifact.metadata`). Pass `If-None-Match` so unchanged calls return `304 Not Modified` (0 quota cost). Inspect `x-ratelimit-remaining` before fan-out; pause gracefully with retry timestamp if `< 50`.
3. **Bounded Ingestion (Privacy & Cost Guardrail):**
   - Step 1: Paginate up to 30 owned/contributed non-fork repos sorted by `pushed`.
   - Step 2: Rank top 10 most relevant/active repos using recency, language diversity, description, and non-trivial file tree (explicitly **never equating commit count alone with engineering skill**).
   - Step 3: For changed repos only, fetch `/languages` bytes, recent commits (`per_page: 20` dates/messages — zero raw diffs of secrets), `README.md` (<= 6KB), dependency manifests (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `requirements.txt`, `Dockerfile`), and at most **2–3 small representative non-secret source files** (filtered against `.env`, `key`, `secret`, `pem`, `id_rsa`, truncated <= 4KB each; skipped cleanly for private repos if user toggles metadata-only mode).
   - Step 4: Prompt Gemini with sanitized bounded summary inside `<untrusted_artifact_data>` to produce concise project summaries, identified frameworks/tools, and **strictly evidence-cited skill mappings** (`repoName + file/manifest`) linked via `SkillEvidenceLink`.

### 3.3 Real AI Gateway & Honest Unavailable Behavior (Objective 2)
- Introduce `src/lib/ai/client.ts`:
  - Reads `GEMINI_API_KEY` and `GEMINI_MODEL` (configurable env var, defaulting to active non-deprecated Flash model; never hardcoding retired endpoints silently).
  - Runs strict `AbortSignal.timeout(20_000)` + Zod validation + `<untrusted_artifact_data>` / `<untrusted_candidate_submission>` prompt-injection delimiters.
  - Typed outcome `{ ok: true, data, model } | { ok: false, code, userMessage, retryable }` mapped to **HTTP `503`** (`Service Unavailable`) across AI endpoints.
  - **UI Unavailable Pattern:** Shared `<AiUnavailableAlert />` displays plain-English messaging (*"AI analysis is temporarily unavailable. Your work is saved—try again in a moment."*) without inventing fake scores.
- **Resume Review-Before-Save:** Parse PDF/DOCX -> Gemini extracts `{ summary, experience[], education[], projects[], skillsWithQuotes[] }` -> stored as `pending_review` draft until user reviews/edits/confirms -> approved skills & evidence link into Digital Twin.
- **Digital Twin Transparency:** Every skill distinguishes `Declared` (self-reported), `Inferred` (backed by Resume / GitHub analysis), and `Verified` (proven by passed Coding Challenge / graded Simulation / AI Interview). Dashboard & Twin detail cards show an exact plain-English formula popover explaining how `Overall Score` and `Role Readiness` are calculated.

### 3.4 Coding Arena & Legitimate External Sources (Objective 4)
- Maintain Capabl's curated executable challenges (`Easy`, `Medium`, `Hard`) expanded across core engineering topics (`lru-cache-ttl`, `rate-limiter-bucket`, `dependency-cycle-detector`, plus Easy warmups & multi-language I/O test harnesses so `TypeScript`, `JavaScript`, `Python`, and `Go` run identically in `docker/sandbox-runner/`).
- **External Catalog (`Codeforces API`):** Sync public problem metadata (`contestId`, `index`, `name`, `rating`, `tags`) from `https://codeforces.com/api/problemset.problems` throttled cleanly at `>= 2,100ms` between requests and cached in a `ExternalProblemCatalog` PostgreSQL table (`refresh TTL 12h`). Present curated problem recommendations aligned to user skill gaps with outbound Codeforces links clearly labeled *"External Practice Problem (Codeforces)"*—never scraping copyrighted LeetCode/Codeforces HTML or claiming an official LeetCode API!

### 3.5 Plain English Content Strategy (Objective 7)
Create `src/lib/copy/plain-english.ts` + enforce these language rules across all 18 UI components & API error messages:
- Replace academic/enterprise jargon:
  - *"Evidence-backed capability summary"* -> *"Your skills based on your work"*
  - *"Career Readiness"* -> *"How ready you are for your target job"*
  - *"Skill Velocity"* -> *"How your skills are improving"*
  - *"Verified Competencies"* -> *"Skills supported by your work"*
  - *"Artifact Ingestion"* -> *"Add your projects and certificates"*
  - *"Synthesize Digital Twin"* -> *"Build Your Digital Twin"*
  - *"Role Alignment"* -> *"How well your skills match the job"*
  - *"Professional Capability Graph"* -> *"Your Skills Overview"*
  - *"Continuous Skill Intelligence"* -> *"Keep Your Skills Updated"*
  - *"Longitudinal Telemetry"* -> *"Your Progress Over Time"*
  - *"P75 Industry Benchmark Comparison"* -> *"How You Compare to Strong Candidates"*
- Scrub **all** leaked internal terms (`GEMINI_API_KEY unset`, `Magic-byte validated`, `Wave 3`, `database state`, `SANDBOX_API_URL`, `ALLOW_LOCAL_SANDBOX`, `TOTP`, `.env`) from end-user UI strings.
- Replace dead UI buttons (`TopBar` notifications/search, `LandingHero` footer `<p>` / fake-link bento arrows) with working routes/popovers or honest clean markup.

### 3.6 Background Jobs & Polling Architecture (Objective 8)
- Add `BackgroundJob` Prisma model (`id`, `userId`, `kind`, `status`, `progress`, `message`, `payload`, `result`, `error`, `createdAt`, `updatedAt`, `completedAt`) + `/api/jobs` and `/api/jobs/[id]`.
- Keep architecture **polling-based (`1500ms` interval while active jobs exist)** rather than WebSockets, adhering cleanly to Next.js App Router runtime boundaries without persistent socket servers.
- Track stale states via `user.evidenceUpdatedAt > twin.lastSyncedAt` to show *"New work added — click Update Twin to refresh your scores."*

---

## 4. Production-Readiness Blockers (Verified & Tracked)
1. Deploy external hardened runner (`docker/sandbox-runner/`) and set `SANDBOX_API_URL` + `SANDBOX_API_SECRET`.
2. Configure live `GITHUB_CLIENT_ID` & `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`, `ENCRYPTION_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, and `UPSTASH_REDIS_REST_*` in production.
3. Migrate hardcoded `"gemini-2.5-flash"` references cleanly via Wave 2 AI Gateway (`GEMINI_MODEL`) and verify live response against `.env` key.
4. Close remaining human visual verification checkpoints (`04-03` `/assessments`, `07-06` CSP enforcement switch, `09-03` multi-browser Judge isolation, plus Phase 10 regression).
