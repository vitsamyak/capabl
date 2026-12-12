# Phase 11 Research & Architecture Audit — Intelligent DSA Question Bank & Personalized Coding Recommendations

**Date:** 2026-12-06  
**Status:** Complete (Pre-implementation audit & source feasibility verified live)

---

## 1. Existing Architecture Audit Findings

1. **Prisma Schema (`prisma/schema.prisma`):**
   - Existing coding models: `AssessmentChallenge` (slug, ownerUserId, title, kind, difficulty, prompt, constraints Json, testCases Json, starterCode Json), `Submission` (userId, challengeId, language, code, passedCount, totalCount, codeQualityScore, timeComplexity, spaceComplexity, aiFeedback, aiReviewStatus, aiProvider, aiModel, rubricBreakdown, provider, status), and `ExternalProblemCatalog` (cached Codeforces metadata-only catalog with 12h TTL).
   - Gap: No normalized question bank table supporting `>= 1,000` searchable/paginated problems, 25-topic taxonomy join tables (`ProblemTopic`), source attribution registry (`ProblemSource`), resumable ingestion tracking (`ProblemSyncJob`), per-user solve/streak progress (`UserProblemProgress`), DSA submissions (`ProblemSubmission`), or persisted personalized recommendations (`ProblemRecommendation`).
   - Reusability strategy: Keep `AssessmentChallenge` and `Submission` intact for curated workplace simulations and existing challenges so Phase 4–10 workflows remain 100% backwards-compatible; update `recalculateDigitalTwin()` (`src/lib/twin/engine.ts`), `analytics/engine.ts`, and `resetJudgeWorkspace()` (`src/lib/demo/workspace.ts`) to incorporate `ProblemSubmission` and clean DSA state on Judge Demo reset.

2. **Coding Sandbox (`src/lib/sandbox/runner.ts` & `docker/sandbox-runner/server.mjs`):**
   - Currently supports expression-based `SandboxTestCase[]` (`{ id, name, expression, expected, hidden }`) over TypeScript/JavaScript (`node --permission --disallow-code-generation-from-strings --max-old-space-size=64`) locally in dev when `ALLOW_LOCAL_SANDBOX="true"`, and TypeScript/JavaScript/Python/Go remotely when `SANDBOX_API_URL` is configured.
   - Gap: Open competitive programming / DSA datasets (`Codeforces`, `AtCoder`, `CodeChef`, `Aizu`, `TACO-verified`) supply test cases either as `stdin` / `expectedStdout` pairs OR `fn_name` call arguments + expected return values, rather than CAPABL-specific inline JS expressions.
   - Solution in Wave 2: Extend `SandboxTestCase` cleanly with optional `kind: "expression" | "stdio" | "function"`, `stdin`, `expectedStdout`, `fnName`, `args`, and extend `buildNodeHarness()` + `docker/sandbox-runner/server.mjs` to support in-memory virtual `stdin`/output normalization and function invocation inside existing security constraints (no filesystem/network access).

3. **AI Code Evaluation (`src/lib/ai/evaluate-submission.ts`):**
   - Already implements `<untrusted_candidate_submission>` prompt-injection isolation, `runStructuredGemini()`, `codeQualityScore`, `timeComplexity`, `spaceComplexity`, `aiReviewStatus: "completed" | "unavailable"`, and honest `503`/unavailable behavior without fake scores. Reused directly for `ProblemSubmission` code quality evaluation.

4. **Coding Arena UI (`src/components/arena/CodingArenaWorkspace.tsx` & `src/app/(workspace)/arena/page.tsx`):**
   - Currently loads all `coding` `AssessmentChallenge` rows and 18 cached Codeforces metadata links into a fixed 3-pane Monaco workspace with Focus Mode, localStorage 30/40/30 layout resizing (`src/lib/arena/layout.ts`), Console Output, and Test Cases panel.
   - Needs a discovery hub (`Recommended For You`, `All Problems`, `Topic Explorer`, `Daily Challenge`, `Recently Added`, `Random Problem`, filters, search, pagination, streak/progress summary) seamlessly linking into the enhanced 3-pane problem-solving workspace (`/arena?problem=<slug>`).

5. **Evidence & Digital Twin (`src/lib/twin/engine.ts`, `EvidenceArtifact`, `TwinSkill`, `User`):**
   - Resume data lives in `EvidenceArtifact` (`type: "resume"`, `metadata.structured` + skill links) and `User.selectedSkills` / `User.targetRole`.
   - GitHub data lives in `Account` (`provider: "github"`), `User.githubUsername`, `User.githubPrivateCodeConsent`, and `EvidenceArtifact` (`type: "github_repo"`, `metadata.languagesBreakdown`, `metadata.frameworks`, `metadata.complexitySignals`, `metadata.summary`).
   - Recommendation engine can cleanly combine these alongside `TwinSkill` proficiency/confidence and `ProblemSubmission` / `UserProblemProgress` coding history while strictly honoring `Account (provider: "github")` connection status + privacy consent and never equating GitHub commit/repo counts with proven DSA ability.

---

## 2. Live-Verified Legitimate Open Problem Sources

Checked directly over HTTPS on `2026-12-06`:

1. **`likaixin/TACO-verified` (Hugging Face Datasets Server — MIT License):**
   - Endpoint: `https://datasets-server.huggingface.co/rows?dataset=likaixin/TACO-verified&config=default&split=train&offset=<offset>&length=<limit>`
   - Verified scale: **12,898** problems with verified executable `inputs`/`outputs` test suites (`EASY`: 5,506, `MEDIUM`: 1,393, `MEDIUM_HARD`: 1,898, `HARD`: 1,358, `UNKNOWN_DIFFICULTY`: 2,137).
   - Non-LeetCode sources verified inside dataset: `codeforces` (4,648), `codechef` (2,691), `codewars` (2,075), `atcoder` (1,072), `aizu` (930), `hackerrank` (703), `hackerearth` (215), `geeksforgeeks` (4).
   - **Compliance safeguard:** Strict source allowlist explicitly **excludes `leetcode`** (`source !== "leetcode"`) and validates non-empty description + parseable executable `inputs`/`outputs` before marking any problem runnable (`isRunnable: true`).
2. **Official Codeforces Public API (`https://codeforces.com/api/problemset.problems`):**
   - Used with mandatory `>= 2.1s` rate limiter to map canonical contest/problem IDs (`contestId-index`) to authoritative **titles**, numerical **Elo ratings** (`<= 1100` -> `Easy`, `1200..1700` -> `Medium`), official **tags**, and `problemStatistics.solvedCount` acceptance/solve telemetry.
   - Any Codeforces catalog rows without matched executable descriptions/tests stay strictly marked `isRunnable: false, metadataOnly: true` and are never surfaced as runnable inside-Capabl problems.
3. **AtCoder Problems Open Dataset (`https://kenkoooo.com/atcoder/resources/problems.json` & `problem-models.json` — MIT License):**
   - Verified HTTP 200 JSON endpoints providing canonical AtCoder problem titles and calibrated difficulty ratings to resolve missing titles and calibrate difficulty accurately.

---

## 3. Dependencies & Migration Requirements

- **NPM Dependencies:** None newly required unless helpful — `node:crypto`, existing `@prisma/client`, `zod`, `@octokit/rest`, `@monaco-editor/react`, `lucide-react`, `recharts`, `@google/genai`, and `fetch` handle HuggingFace pagination, Codeforces API, AtCoder JSON, Prisma persistence, sandbox execution, and UI cleanly with zero unnecessary bloat.
- **Database Migration:** Additive Prisma migration `add_phase11_dsa_question_bank` introducing 7 indexed models (`ProblemSource`, `Problem`, `ProblemTopic`, `UserProblemProgress`, `ProblemSubmission`, `ProblemRecommendation`, `ProblemSyncJob`) + relation fields on `User`.
- **Execution Scripts / Seed:** Resumable CLI + API ingestion pipeline (`ProblemSyncJob`) to populate and verify `>= 600 Easy` and `>= 400 Medium` runnable problems (`>= 1,000` total) idempotently in PostgreSQL.

---

## 4. Mandatory Governance & Integrity Guardrails (Conditional Approval Amendments)

1. **Sandbox Security:** In production (`NODE_ENV === "production"`), user code MUST NEVER run inside the local Node.js `--permission` process. All production execution MUST route to an isolated remote execution container (`SANDBOX_API_URL` + `SANDBOX_API_SECRET`) enforcing `networkEnabled: false`, CPU/memory/time/PID/output caps, and per-job isolation, failing closed (`503` / `sandbox_unavailable`) when unavailable.
2. **Question Quality & Counting Rule:** Strictly enforce separation between `metadataOnly: true` (`isRunnable: false`) and runnable (`isRunnable: true`) records. A problem counts toward the `>= 1,000` Easy/Medium target **only** when it possesses: (a) complete usable statement, (b) valid parsed test cases, (c) supported execution harness (`stdio` / `function` / `expression`) with starter code, (d) verified source attribution, and (e) verified redistribution license (`licenseVerified: true`).
3. **Dataset & Per-Source License Verification:** An umbrella Hugging Face dataset license (e.g., MIT on dataset tooling/curation) does NOT automatically grant redistribution rights for underlying problem texts from third-party judges. Wave 2 MUST explicitly audit each upstream source's redistribution terms before ingestion, store `licenseName`, `licenseUrl`, `redistributionAllowed`, `attributionText`, and `termsCheckedAt` on `ProblemSource`, and **exclude any source or problem whose redistribution permissions are unclear or restrictive**.
4. **Recommendation Integrity:** GitHub repository activity informs technology/language familiarity only and never independently establishes algorithmic DSA proficiency; verified coding submissions and CAPABL assessments serve as primary DSA proficiency evidence. Deterministic recommendations must operate cleanly without Gemini.
5. **Digital Twin Integrity:** Opening, browsing, or failed attempts on problems must never raise proficiency scores; only meaningful verified assessment evidence updates `TwinSkill` scores and `TwinActivityEvent`.
