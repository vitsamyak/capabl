# Requirements: CAPABL

**Defined:** 2026-12-05
**Core Value:** Transform unverified potential into measurable, artifact-linked proof of engineering and professional capability.

> **Evaluation Boundary:** All Capabl scores, Twin badges, and readiness metrics are AI-assisted, evidence-backed platform evaluations and must never be represented as formally accredited certifications.

## v1 Requirements

### Foundation & Design System
- [x] **FND-01**: Next.js App Router + TypeScript (strict) + Tailwind CSS + shadcn/ui + Framer Motion + React Bits foundation initialized matching `.planning/research/DESIGN.md` (`#0B0B0B`/`#171717` charcoal surfaces, `#292929` borders, `#C6B99F` warm champagne accent, `Manrope`/`Inter`/`JetBrains Mono` typography)
- [x] **FND-02**: PostgreSQL database and Prisma schema modeled and migrated for users, Digital Twins, skills, evidence artifacts, coding challenges, interview sessions, analytics events, and career roadmaps
- [x] **FND-03**: Public Landing Page implemented matching Stitch Landing reference with **CAPABL** ("Turn Potential Into Proof.") branding, interactive Twin preview, workflow steps, capabilities bento, and CTA routing
- [x] **FND-04**: Responsive authenticated App Shell (`240px` sidebar expanded, `72px` tablet rail, mobile slide-over drawer, `64px` top search/utility bar) shared across all workspace routes

### Authentication & Account Settings
- [x] **AUTH-01**: User can sign up, sign in, and reset password with email/password or Google OAuth on the Authentication page
- [x] **AUTH-02**: Authenticated session persists across browser refreshes with protected workspace route middleware
- [x] **AUTH-03**: User can update personal profile (avatar, name, target role, bio), password, 2FA status, notification toggles, public Twin visibility (`capabl.ai/twin/[handle]`), and appearance preferences in Settings

### Onboarding & Evidence Ingestion
- [x] **ONBD-01**: User can complete the 8-step Onboarding flow (Personal Info, Education, Target Role, Technical Skills, Resume Upload, GitHub Connection, Projects & Certificates, Generate Digital Twin) with `Save & Exit` progress persistence
- [x] **EVID-01**: User can upload PDF or DOCX resumes (validated MIME type, max `10MB`) and parse structured education, experience, and skill claims
- [x] **EVID-02**: User can connect, resync, and disconnect a GitHub account via OAuth to index repositories, languages, and commit telemetry
- [x] **EVID-03**: User can add and manage project portfolio entries and third-party certificate metadata as traceable evidence artifacts
- [x] **EVID-04**: Gemini AI skill-extraction pipeline maps parsed resume, GitHub, and project/certificate artifacts into normalized skills with Zod-validated structured outputs and prompt-injection delimiters

### Professional Digital Twin & Main Dashboard
- [x] **TWIN-01**: Platform synthesizes and versions a user's Professional Digital Twin (`DigitalTwin` + `TwinSkill` provenance links) combining deterministic scoring with extracted evidence
- [x] **TWIN-02**: Main Dashboard (`Overview`) displays personalized greeting, 4 KPI tiles, target role alignment banner, skill distribution bars, recommended actions, filterable recent assessment results, Career Readiness ring, Skill Growth chart, and achievements
- [x] **TWIN-03**: My Digital Twin page renders interactive Skill Radar & Growth toggle (Recharts), 6 technical skill categories, filterable Evidence-Backed Skills provenance table, Project Portfolio & Certifications, and Digital Twin Activity feed
- [x] **TWIN-04**: When public visibility is enabled in Settings, shareable `/twin/[handle]` route exposes verified Twin competencies and project evidence without leaking private PII or raw resume files, and displays a clear non-accreditation disclaimer

### Practical Coding Assessments & Workplace Simulations
- [ ] **ARENA-01**: Coding Arena renders split-pane problem brief (requirements, examples, constraints), multi-language Monaco Editor (`TypeScript`, `Python`, etc.), session timer, and auto-save indicator
- [ ] **ARENA-02**: Candidate submissions execute inside an isolated sandbox (zero host process/env/network access, strict CPU/timeout caps) against deterministic test cases with pass/fail and complexity metrics
- [ ] **ARENA-03**: Gemini evaluation produces structured code-quality score (`0–100`) and actionable AI Twin Feedback persisted to the submission record
- [ ] **WORK-01**: Skill Assessment hub supports scenario-based Workplace Task Simulations (architecture trade-offs, debugging, PR/system review) graded against structured Gemini rubrics

### AI Interview Simulation & Skill Analytics
- [x] **INTV-01**: User can configure and run an adaptive multi-turn AI technical/system-design interview ("Aria") with role, difficulty, duration, and category parameters
- [x] **INTV-02**: AI Interview workspace captures text and optional browser voice responses with live transcription log and generates structured rubric scores (`Technical Accuracy`, `Communication`, `Problem-Solving`), strengths, improvement areas, and next steps
- [x] **ANLY-01**: Career Analytics page renders Weekly/Monthly Overall Skill Growth chart, weighted Assessment Performance breakdown, Skill-wise Competency bars, Industry Benchmark Comparison (vs. target role P75), Core Strengths, Growth Areas, Historical Log, AI Recommendations, and report export

### Career Roadmap, Gap Analysis & Continuous Updates
- [x] **ROAD-01**: Skill Gap Analysis computes current vs. target role benchmark percentages with `All`, `Missing`, and `Acquired` filters
- [x] **ROAD-02**: Career Roadmap renders role selector, estimated timeline/pace stats, Readiness Score ring, and expandable week-by-week milestone accordions with persistent task checkboxes and curated learning resources
- [x] **SYNC-01**: Continuous Skill Profile Update pipeline automatically recalculates Twin scores, readiness %, skill gaps, and activity feed events whenever Coding Arena, Workplace Task, AI Interview, Resume, or GitHub evidence is updated

### Production Hardening & Launch Readiness
- [ ] **HARD-01**: Production coding assessments execute strictly inside an authenticated, network-disabled remote ephemeral container/microVM sandbox (`SANDBOX_API_URL` + `SANDBOX_API_SECRET`) enforcing CPU, memory, timeout, output, and concurrency caps, with local `spawnSync` disabled in production *(Client fail-closed enforcement + `docker/sandbox-runner/` blueprint complete; external hosted sandbox deployment pending)*
- [x] **HARD-02**: Distributed IP + user-scoped API rate limiting (Redis primary with durable PostgreSQL fallback) protects auth, resume upload, AI inference, interview, and sandbox routes with consistent `429` + `Retry-After` responses
- [x] **HARD-03**: Application security hardening enforces HTTP security headers & Monaco-compatible CSP, origin/CSRF protections, server upload/secrets hygiene, and AES-256-GCM encryption for stored OAuth tokens
- [x] **HARD-04**: Authentication hardening delivers single-use, time-limited Password Reset flow and enforced RFC 6238 TOTP Two-Factor Authentication with recovery codes; no DB boolean claims un-enforced security
- [x] **HARD-05**: Safe non-breaking `npm audit` dependency remediations + documented Prisma v6 CLI risk handling + migration of `src/middleware.ts` to Next.js 16 `src/proxy.ts`
- [x] **HARD-06**: Production infrastructure readiness: startup env validation, secret-redacting logger, complete `.env.example` (with `SANDBOX_API_URL`, `SANDBOX_API_SECRET`, etc.), `prisma migrate deploy` & backup/rollback runbooks
- [ ] **HARD-07**: Final product & visual verification closes pending Phase 4 `04-03` (`/assessments` Workplace Task Simulations Hub) gate and verifies all Phases 1–7 cleanly without regressions *(Awaiting human visual verification)*

### Phase 10: Real Intelligence & Plain English Transformation
- [x] **COPY-01**: Centralized Plain English copy dictionary and friendly error formatter (`src/lib/copy/plain-english.ts`) eliminates enterprise jargon and strips internal infra/env strings across all screens
- [x] **COPY-02**: Every user-facing screen (Landing, Auth, Reset, Onboarding, Dashboard, Digital Twin, Public Twin, Assessments, Coding Arena, AI Interview, Career Analytics, Career Roadmap, Settings, App Shell) is rewritten in clear, simple English while preserving the approved Luxury Editorial dark visual design
- [x] **UX-01**: Non-functional and misleading UI controls (TopBar search/notifications, Sidebar fake 12% readiness floor, Settings non-awaited password save & hardcoded `capabl.ai` public URL, empty reset-token check) are fixed cleanly
- [x] **AI-01**: Unified Gemini AI gateway (`src/lib/ai/client.ts`) supports configurable `GEMINI_MODEL`, timeouts, Zod structured outputs, and HTTP `503` service-unavailable UI notices without fabricating deterministic fallback scores
- [x] **AI-02**: Uploaded PDF/DOCX resumes extract structured experience, education, projects, and skill evidence quotes via AI with an editable review-before-save workflow and deletion support
- [x] **AI-03**: AI Skill Extraction links normalized skills directly to supporting evidence artifacts with confidence scores and plain-English explanations, separating claimed/inferred vs tested proof
- [x] **AI-04**: Digital Twin engine eliminates synthetic `+2` chart deltas and fake unsynced timestamps, exposing transparent plain-English calculation breakdowns
- [x] **GH-01**: GitHub OAuth supports revocable tokens (`DELETE /api/integrations/github` upstream revocation), honest unconfigured-OAuth states, and strict non-exposure of secrets
- [x] **GH-02**: GitHub sync respects API rate limits, handles pagination, and performs conditional `If-None-Match` (`304`) and per-repo incremental synchronization
- [x] **GH-03**: Repository inspection gathers language byte distributions, commit cadence/areas (explicitly never equating commit count with skill level), README, manifests, and consent/secret-filtered source excerpts cleanly
- [x] **GH-04**: Gemini generates concise plain-English repository summaries, tool/framework lists, and cited skill evidence linked into automatic Digital Twin recalculation
- [x] **INTV-03**: Adaptive AI Interview ("Aria") generates tailored openings from user Twin context and probes specific prior candidate answers dynamically rather than canned follow-up templates
- [x] **INTV-04**: Completed AI interviews persist and grade all 6 categories (Technical Knowledge, Problem-Solving, Communication, Clarity, Accuracy, Improvements) plus clear AI-feedback attribution
- [x] **INTV-05**: AI Interview enforces countdown alerts, zero-answer confirmation guards, Web Audio live mic feedback with text fallback, and session-switch state reset with HTTP `503` retry recovery
- [x] **ARENA-04**: Coding Arena provides Easy, Medium, and Hard original problems with complete multi-language test harnesses running across TypeScript, JavaScript, Python, and Go inside the isolated remote sandbox
- [x] **ARENA-05**: Official Codeforces API (`problemset.problems`) integration caches rate-limited (`>=2.1s`) problem recommendations cleanly without unauthorized scraping
- [x] **ARENA-06**: Coding Arena displays live `stdout`/`stderr` console output, distinguishes Run Sample Tests vs Submit Solution, enforces fail-closed remote sandbox execution in production, and separates real sandbox test output from `aiReviewStatus="unavailable"` states cleanly
- [x] **WORK-02**: Workplace Task Simulations cover all 7 core engineering scenarios and support AI-generated custom scenarios scoped strictly per user (`ownerUserId`)
- [x] **WORK-03**: Workplace submissions grade strictly via Gemini rubrics (HTTP `503` when unavailable) and persist full criterion-level scores and feedback for inspection
- [x] **ANLY-02**: Career Analytics computes every chart and KPI directly from real persisted activities with explicit plain-English calculation formulas
- [x] **ANLY-03**: Empty accounts render true empty states across Analytics charts and growth areas without fake `55+` floors, synthetic points, or static mock P75 baselines
- [x] **ROAD-03**: Career Roadmap supports any custom target role via live Gemini gap-calibrated milestone planning synced against completed tasks and assessments
- [x] **ROAD-04**: Career Roadmap requires explicit confirmation before replacing an active roadmap with checked tasks and degrades honestly (`503`) if AI is unavailable
- [x] **SYNC-02**: PostgreSQL `BackgroundJob` queue and `/api/jobs/[id]` routes execute slow GitHub, Resume, Twin, and Roadmap operations asynchronously via adaptive client polling (zero unnecessary WebSockets)
- [x] **SYNC-03**: Stale-Twin tracking (`User.evidenceUpdatedAt > DigitalTwin.lastSyncedAt`) surfaces honest refresh indicators across Dashboard, Twin, Analytics, Roadmap, and TopBar notifications

## v2 Requirements

- **V2-01**: Recruiter / Hiring Manager multi-tenant workspace for comparing anonymized or shared Capabl Digital Twins
- **V2-02**: Real-time WebRTC bidirectional voice streaming for AI Interview simulation
- **V2-03**: Additional repository integrations (GitLab, Bitbucket) and live deployment webhook verification
- **V2-04**: Team skill-matrix benchmarking for engineering organizations

## Out of Scope

| Feature | Reason |
|---------|--------|
| Formally accredited degrees or proctored third-party certifications | Capabl provides AI-assisted, evidence-backed evaluations only; misrepresenting them violates truthfulness & compliance constraints |
| Native iOS/Android mobile apps | Web-first responsive app (Desktop, Tablet rail, Mobile drawer) covers v1.0 |
| Unsandboxed `eval` / `child_process` execution in Next.js API routes | Unacceptable RCE and secret-exfiltration risk |
| Paid subscription billing / Stripe checkout | Deferred until core Digital Twin & assessment loops are validated |

### Phase 11: Intelligent DSA Question Bank & Personalized Coding Recommendations

- [x] **DSA-01** (`Wave 1`): Prisma schema (`ProblemSource` with verified `licenseName`/`licenseUrl`/`redistributionAllowed`/`attributionText`/`termsCheckedAt`, `Problem` with `isRunnable`/`metadataOnly`/`licenseVerified`/`harnessType`, `ProblemTopic`, `UserProblemProgress`, `ProblemSubmission`, `ProblemRecommendation`, `ProblemSyncJob`) + Canonical 25-topic taxonomy (`Arrays` through `Intervals`, multi-tag support).
- [x] **DSA-02** (`Wave 2`): Legitimate open-source question ingestion gated by explicit **per-source license & redistribution audit**, excluding unclear/restricted sources or scraped LeetCode content, preserving attribution & license metadata, and populating `968` Easy and `452` Medium (`1,420` total) genuinely runnable problems.
- [x] **DSA-03** (`Wave 2`): Strict Question Quality & Non-Fabrication gate: distinguish `metadataOnly` (`isRunnable: false`) from runnable problems (`isRunnable: true`); count toward the 1,000-problem target **only** when a problem has a complete usable statement, valid test data, supported execution harness, verified source attribution, and verified redistribution license; never expose hidden test cases to browsers.
- [x] **DSA-04** (`Wave 2`): Production-grade Sandbox Security (`stdio`, `function`, `expression` harnesses): production (`NODE_ENV === "production"`) NEVER executes arbitrary user code via local Node `--permission` runner and **requires** an isolated remote execution container (`SANDBOX_API_URL` + `SANDBOX_API_SECRET`) enforcing network isolation, CPU/memory/time/PID/output caps, per-job isolation, and fail-closed `503` behavior when unavailable.
- [x] **REC-01** (`Wave 3`): Evidence-aware signal collection across Resume, connected+consented GitHub (`Account` connected + `githubPrivateCodeConsent`), `TwinSkill`, and `ProblemSubmission`/`UserProblemProgress` coding history.
- [x] **REC-02** (`Wave 3`): Deterministic priority recommendation engine scoring skill gaps, target role relevance, weak topics (repeated failures / low pass rates), progressive difficulty fit, and repetition avoidance — works completely without Gemini.
- [x] **REC-03** (`Wave 3`): Explicit Recommendation Integrity discipline: GitHub activity and repo languages inform technology familiarity only and **must not** independently establish or inflate DSA algorithmic proficiency; verified coding submissions and CAPABL assessments serve as stronger proficiency evidence; every recommendation returns `whyRecommended`, `targetSkill`, `currentProficiency`, `expectedDifficulty`, and `learningObjective`.
- [x] **REC-04** (`Wave 3`): Optional Gemini enhancement refining natural-language coaching/learning objectives while preserving honest `aiStatus`/`provider`/`model` provenance.
- [x] **ARENA-07** (`Wave 4`): Paginated, filterable `/api/problems`, `/api/problems/topics`, `/api/problems/[id]`, `/api/problems/run`, `/api/problems/submit`, `/api/problems/recommendations`, `/api/problems/recommendations/refresh`, `/api/problems/stats`, and access-controlled `/api/problems/sync` APIs with fail-closed remote sandbox checks and hidden-test redaction.
- [x] **ARENA-08** (`Wave 5`): Luxury Editorial Coding Arena Discovery Hub (`Recommended For You`, `All Problems`, `Topic Explorer`, `Daily Challenge`, `Recently Added`, `Random Problem`, filters, acceptance rate only when backed by real source data, progress summary strip).
- [x] **ARENA-09** (`Wave 5`): Detailed Problem-Solving Workspace preserving Monaco Editor, Focus Mode, resizable 3-pane layout, language switcher, Console Output, Submission History tab, and Next Recommended drawer.
- [x] **PROG-01** (`Wave 4/5`): Progress & telemetry persistence (total solved, Easy/Medium counts, per-topic proficiency, submission pass rate, current streak, weekly activity, weakest topics, trend over time).
- [x] **PROG-02** (`Wave 4`): Digital Twin Integrity: opening a problem, running sample checks, or failed attempts **never** increase proficiency; only meaningful verified assessment evidence (`ProblemSubmission` meeting verified pass criteria) may update DSA-related `TwinSkill` scores and `TwinActivityEvent`.
- [x] **VERIFY-11** (`Wave 6`): Complete Phase 11 automated + live codebase/DB verification (`1,420` runnable `968` Easy / `452` Medium, fail-closed prod guard, GitHub & Twin non-inflation tests, `38/38` Vitest suites / `173/173` tests, `52/52` built routes, `11-VERIFICATION.md`). Production remote sandbox deployment explicitly reported as `BLOCKED` until `SANDBOX_API_URL` infra is provisioned.

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FND-01 | Phase 1 | Complete |
| FND-02 | Phase 1 | Complete |
| FND-03 | Phase 1 | Complete |
| FND-04 | Phase 1 | Complete |
| AUTH-01 | Phase 1 | Complete |
| AUTH-02 | Phase 1 | Complete |
| AUTH-03 | Phase 1 | Complete |
| ONBD-01 | Phase 2 | Complete |
| EVID-01 | Phase 2 | Complete |
| EVID-02 | Phase 2 | Complete |
| EVID-03 | Phase 2 | Complete |
| EVID-04 | Phase 2 | Complete |
| TWIN-01 | Phase 3 | Complete |
| TWIN-02 | Phase 3 | Complete |
| TWIN-03 | Phase 3 | Complete |
| TWIN-04 | Phase 3 | Complete |
| ARENA-01 | Phase 4 | Pending |
| ARENA-02 | Phase 4 | Pending |
| ARENA-03 | Phase 4 | Pending |
| WORK-01 | Phase 4 | Pending |
| INTV-01 | Phase 5 | Complete |
| INTV-02 | Phase 5 | Complete |
| ANLY-01 | Phase 5 | Complete |
| ROAD-01 | Phase 6 | Complete |
| ROAD-02 | Phase 6 | Complete |
| SYNC-01 | Phase 6 | Complete |
| HARD-01 | Phase 7 | Client/Spec Complete (Hosted Sandbox Pending) |
| HARD-02 | Phase 7 | Complete |
| HARD-03 | Phase 7 | Complete |
| HARD-04 | Phase 7 | Complete |
| HARD-05 | Phase 7 | Complete |
| HARD-06 | Phase 7 | Complete |
| HARD-07 | Phase 7 | Pending (Human Check) |
| COPY-01 | Phase 10 | Complete |
| COPY-02 | Phase 10 | Complete |
| UX-01 | Phase 10 | Complete |
| AI-01 | Phase 10 | Complete |
| AI-02 | Phase 10 | Complete |
| AI-03 | Phase 10 | Complete |
| AI-04 | Phase 10 | Complete |
| GH-01 | Phase 10 | Complete (OAuth External Verification Pending Creds) |
| GH-02 | Phase 10 | Complete |
| GH-03 | Phase 10 | Complete |
| GH-04 | Phase 10 | Complete |
| INTV-03 | Phase 10 | Complete |
| INTV-04 | Phase 10 | Complete |
| INTV-05 | Phase 10 | Complete |
| ARENA-04 | Phase 10 | Complete |
| ARENA-05 | Phase 10 | Complete |
| ARENA-06 | Phase 10 | Complete (Hosted Python/Go Sandbox Pending) |
| WORK-02 | Phase 10 | Complete |
| WORK-03 | Phase 10 | Complete |
| ANLY-02 | Phase 10 | Complete |
| ANLY-03 | Phase 10 | Complete |
| ROAD-03 | Phase 10 | Complete |
| ROAD-04 | Phase 10 | Complete |
| SYNC-02 | Phase 10 | Complete |
| SYNC-03 | Phase 10 | Complete |
| DSA-01 | Phase 11 | Complete |
| DSA-02 | Phase 11 | Complete |
| DSA-03 | Phase 11 | Complete |
| DSA-04 | Phase 11 | Complete |
| REC-01 | Phase 11 | Complete |
| REC-02 | Phase 11 | Complete |
| REC-03 | Phase 11 | Complete |
| REC-04 | Phase 11 | Complete |
| ARENA-07 | Phase 11 | Complete |
| ARENA-08 | Phase 11 | Complete |
| ARENA-09 | Phase 11 | Complete |
| PROG-01 | Phase 11 | Complete |
| PROG-02 | Phase 11 | Complete |
| VERIFY-11 | Phase 11 | Complete (Local PASS / Prod Env BLOCKED) |

**Coverage:**
- Total tracked requirements: 72 (33 v1 + 25 Phase 10 + 14 Phase 11)
- Mapped to phases: 72
- Unmapped: 0 ✓

---
*Requirements defined: 2026-12-05*
*Last updated: 2026-12-06 after Phase 11 Wave 6 audit (Codebase PASS / Prod Remote Sandbox BLOCKED on external infra)*
