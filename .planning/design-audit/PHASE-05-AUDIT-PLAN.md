# CAPABL Complete Visual Redesign — Phase 5 End-to-End Audit Plan

**Phase:** Phase 5 — End-to-End Visual, Responsive, Accessibility, Functional, Performance & Security Sign-Off  
**Design System:** Editorial Intelligence & Precision Developer Craft (`DESIGN.md`, `DESIGN-TOKENS.md`, `src/lib/design/tokens.ts`)  
**Prerequisite State:** Phases 0, 1, 2, 3, and 4 verified (`PHASE-01`..`PHASE-04` summaries & `PASS` verdicts).

---

## 1. Complete Application Route & Component Inventory

### Public Routes (`5`)
1. `/` (`src/app/page.tsx` -> `LandingHero.tsx`): 9-section editorial product showcase, interactive Digital Twin preview, `<BlurText>`, `<ShinyText>`, `<LogoLoop>`, responsive collapsible mobile menu.
2. `/about-project` (`src/app/about-project/page.tsx` -> `ProjectOverviewPresentation.tsx`): Judge-facing problem/workflow/architecture presentation + tablet-safe `xl` navigation.
3. `/auth` (`src/app/(auth)/auth/page.tsx` -> `AuthView.tsx`): Email/password Sign In & Registration, Google/GitHub OAuth, TOTP 2FA verification & recovery codes, private Judge Demo access.
4. `/auth/reset` (`src/app/(auth)/auth/reset/page.tsx`): Single-use SHA-256 token password reset flow.
5. `/twin/[handle]` (`src/app/twin/[handle]/page.tsx` -> `PublicTwinProfileView.tsx`): Privacy-filtered sharable Digital Twin showcase (non-public handles return 404; resumes & PII excluded).

### Authenticated Workspace & Onboarding Routes (`9`)
6. `/onboarding` (`src/app/onboarding/page.tsx` -> `OnboardingWizard.tsx`): 8-step setup wizard (`Name & Target Role`, `Experience`, `Skills`, `Resume PDF/DOCX`, `GitHub OAuth Sync`, `Projects`, `Certificates`, `Review & Build Twin`) + Save & Exit.
7. `/dashboard` (`src/app/(workspace)/dashboard/page.tsx` -> `DashboardOverview.tsx`): Overview KPI Bento, Domain Coverage, `VerificationSplitBar`, `ReadinessRing`, `SkillGrowthChart`, `layoutId` evaluation ledger, Next Actions, Connected Work.
8. `/twin` (`src/app/(workspace)/twin/page.tsx` -> `DigitalTwinProfileView.tsx`): Central Digital Twin hub with dual gauges, `SkillRadarChart`, Provenance Explorer, `EvidenceSourceBreakdown`, and Activity Timeline.
9. `/assessments` (`src/app/(workspace)/assessments/page.tsx` -> `AssessmentsHub.tsx`): Coding challenges, 7 workplace scenarios + AI custom scenario generator, `3/3` readiness tracker, review modal, weighted rubric scorecard, Past Submissions.
10. `/arena` (`src/app/(workspace)/arena/page.tsx` -> `CodingArenaDiscovery.tsx` & `CodingArenaWorkspace.tsx`): Searchable 1,420+ runnable DSA Problem Bank (`MBPP`, `Codeforces TACO`, `Exercism`) + metadata-only `AtCoder` attribution; 3-pane resizable Monaco IDE, Focus Mode, Editor Settings, Run/Submit, AI Code Review.
11. `/interview` (`src/app/(workspace)/interview/page.tsx` -> `InterviewWorkspace.tsx`): Setup calibration, 5-turn Aria conversational loop, Web Speech mic + AudioContext equalizer + text fallback, countdown timer, 5-axis rubric scorecard.
12. `/analytics` (`src/app/(workspace)/analytics/page.tsx` -> `CareerAnalyticsView.tsx`): Weekly/monthly trajectories, Modality cards, Coding Arena & DSA Telemetry (`DifficultyDonutChart`, `DsaWeeklyCadenceChart`, `TopicPerformanceBars`), Domain Benchmarks, Strengths/Growth Areas, Export JSON.
13. `/roadmap` (`src/app/(workspace)/roadmap/page.tsx` -> `CareerRoadmapView.tsx`): Role & weekly pace calibration, `layoutId` skill gap filters, Motion `AnimatePresence` milestone accordions & task persistence.
14. `/settings` (`src/app/(workspace)/settings/page.tsx` -> `SettingsView.tsx`): Profile & Security (Password + 2FA QR/backup codes), Connected Accounts (GitHub OAuth + Resume), Privacy & Notifications, Appearance, Analytics export, Judge Demo Reset.

### Core API Endpoints (`32`)
- **Auth & Demo:** `/api/auth/[...nextauth]`, `/api/auth/register`, `/api/auth/forgot-password`, `/api/auth/reset-password`, `/api/auth/judge-demo`, `/api/demo/reset`
- **Onboarding, Evidence & Integrations:** `/api/onboarding`, `/api/evidence`, `/api/evidence/resume`, `/api/integrations/github`, `/api/jobs`, `/api/jobs/[id]`
- **Digital Twin, Analytics & Roadmap:** `/api/twin`, `/api/twin/recalculate`, `/api/twin/synthesize`, `/api/analytics`, `/api/roadmap`, `/api/roadmap/tasks`
- **Coding Arena & DSA:** `/api/arena`, `/api/arena/run`, `/api/arena/submit`, `/api/problems`, `/api/problems/[id]`, `/api/problems/run`, `/api/problems/submit`, `/api/problems/stats`, `/api/problems/topics`, `/api/problems/recommendations`, `/api/problems/recommendations/refresh`, `/api/problems/sync`
- **Assessments, Interview & Settings:** `/api/assessments`, `/api/assessments/workplace`, `/api/assessments/workplace/generate`, `/api/interview`, `/api/interview/start`, `/api/interview/turn`, `/api/interview/complete`, `/api/settings`, `/api/settings/2fa/{setup,verify,disable}`

---

## 2. Audit Findings to Remediate in Phase 5

1. **WCAG 2.2 AA Contrast Remainder (`54` UI `#707070` occurrences):**
   - `src/app/(auth)/auth/reset/page.tsx` (`1`), `src/components/brand/CapablLogo.tsx` (`1`), `src/components/arena/CodingArenaDiscovery.tsx` (`13`), `src/components/arena/CodingArenaWorkspace.tsx` (`19`), `src/components/onboarding/OnboardingWizard.tsx` (`20`) still contain legacy `#707070` (`3.40:1` vs `#171717`) muted classes. Lift all 54 to `#8E8C86` (`5.33:1` WCAG AA) — zero `#707070` left outside historical comment in `globals.css`.
2. **Keyboard Focus & Skip-Link Navigation (`AppShell.tsx`, `globals.css`, `CodingArenaWorkspace.tsx`):**
   - Add `<a href="#main-content">Skip to main content</a>` inside `AppShell.tsx` and `id="main-content"` on `<main>` (`max-w-[1440px]`).
   - Add clear `:focus-visible` rule in `globals.css` (`outline: 2px solid #c6b99f; outline-offset: 2px;`) and restore visible focus indicator on the fallback code editor `<textarea>` in `CodingArenaWorkspace.tsx`.
3. **Motion Test Warning Cleanup (`tests/phase3-dashboards-charts.test.ts`, `tests/phase4-interactive-suites.test.ts`):**
   - Strip Framer Motion-only props (`layoutId`, `variants`, `initial`, `animate`, `exit`, `transition`) in Vitest mock proxies so tests run with zero React unrecognized-DOM-prop stderr warnings.
4. **Honest Production Readiness Classification (`VERDICT` Check):**
   - Document external infrastructure readiness honestly across all 4 categories (**Fully operational**, **Operational with configured external credentials**, **Blocked by missing external infra (`SANDBOX_API_URL`, `ENCRYPTION_KEY`, `UPSTASH_REDIS_*`, `RESEND_API_KEY`, `CSP_ENFORCE`)**, and **Not implemented**) — setting Gravitas Phase 5 verdict accurately based on actual checks.
