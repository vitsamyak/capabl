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

**Coverage:**
- v1 requirements: 33 total
- Mapped to phases: 33
- Unmapped: 0 ✓

---
*Requirements defined: 2026-12-05*
*Last updated: 2026-12-05 after Phase 6 visual approval & project-wide audit*
