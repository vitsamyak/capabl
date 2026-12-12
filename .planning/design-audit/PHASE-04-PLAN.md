# CAPABL Complete Visual Redesign — Phase 4 Implementation Plan

**Phase:** Phase 4 — Interactive Practice & AI Suites  
**Target Routes:** `/arena` (Workspace IDE), `/assessments`, `/interview`, `/settings`  
**Design System:** Editorial Intelligence & Precision Developer Craft (`DESIGN.md`, `DESIGN-TOKENS.md`, `src/lib/design/tokens.ts`)  
**Prerequisite State:** Phases 0, 1, 2, and 3 verified and documented (`PHASE-03-SUMMARY.md`).

---

## 1. Pre-Implementation Audit: Verified Capabilities vs Unsupported Boundaries

| Surface | Verified Backend & UI Capabilities | Explicitly Unsupported (Never Fabricate) |
|---|---|---|
| **Coding Arena Workspace** (`/arena?problem=<slug>` & `?challenge=<slug>`) | Self-hosted `monaco-editor@0.58.0` (`/monaco/vs`), 4 languages (`typescript`, `javascript`, `python` remote, `go` remote), Focus Mode + `Escape`, resizable 3-pane desktop layout (`30/40/30` stored in `localStorage`), Problem/Submissions/Next Picks/Extra Practice tabs, Sample vs Hidden test summary (`+N hidden`), `stdout`/`stderr`, `execution.durationMs`, AI code review + unavailable `503` guard, metadata-only AtCoder block | Sandbox memory usage metrics (KB/MB), server-stored coding hints, local Python/Go execution when remote sandbox is off |
| **Skill Assessments** (`/assessments`) | Coding challenges linking to `/arena?challenge=<slug>`, 7 seeded Workplace Task Simulations + AI custom scenario generator (`/api/assessments/workplace/generate`), 3-field structured engineering response (min 20 chars/field), weighted rubric grading (`/api/assessments/workplace`), persisted `Submission` history with expandable rubric criteria breakdown | Multiple-choice quizzes or live countdown timers for workplace simulations (show real `estimatedMinutes` only) |
| **AI Interview** (`/interview`) | Target role, category, difficulty, duration setup (`POST /api/interview/start`), 5-turn Aria conversational loop (`POST /api/interview/turn`), completion scorecard (`POST /api/interview/complete`: overall, technical knowledge, problem-solving, communication, clarity, accuracy, strengths, improvements, next steps), live countdown timer, Web Speech voice capture + AudioContext visualizer + SpeechSynthesis Read Aloud, session history | Video streaming or fake real-time voice tone metrics |
| **Settings** (`/settings`) | Personal profile (`name`, `targetRole`, `bio`), password change, TOTP 2FA setup/QR/verify/one-time `recoveryCodes`/disable, GitHub OAuth link/sync/private-code consent/disconnect, Resume PDF/DOCX upload, notifications, public handle & visibility toggle, saved accent preference, Judge Demo workspace isolation & reset (`/api/demo/reset`) | Self-serve permanent account deletion for non-demo accounts |

---

## 2. Shared Interaction Components (`src/components/ui/WorkspaceInteractions.tsx`)

Create a focused set of reusable Phase 4 primitives atop Phase 1 UI tokens (`Card`, `Badge`, `Button`, `@base-ui/react` `Dialog`):
- **`ConfirmActionDialog`**: Accessible modal confirmation dialog wrapping Phase 1 `Dialog` (used cleanly for starter-code reset, disconnecting GitHub, and resetting Judge Demo workspace).
- **`AiStatusBadge`**: Consistent status chip distinguishing live AI output (`AI Review (model)` / `Live AI`) from unavailable states without hiding fallback limits.
- **`WorkspacePanelHeader`**: Standardized top chrome bar for split workspaces (icon, title, right status/controls, WCAG `#8E8C86` subtitles).

---

## 3. Target Suite Redesigns

1. **Coding Arena Workspace (`src/components/arena/CodingArenaWorkspace.tsx`) + Metadata (`src/app/(workspace)/arena/page.tsx`)**
   - Add **Editor Settings popover** (font size `12px–15px`, tab size `2`/`4`, word wrap toggle, minimap toggle persisted in `localStorage`).
   - Add **Keyboard Shortcuts**: `Cmd/Ctrl + Enter` (Run Sample Tests), `Cmd/Ctrl + Shift + Enter` (Submit & Save Score), `Cmd/Ctrl + .` (Focus Mode), cleanly documented inside editor toolbar tooltip/popover.
   - Add **Starter Code Reset Confirmation** (`ConfirmActionDialog`) and `beforeunload` dirty-state protection when code differs from starter/last saved draft.
   - Add **Mobile/Tablet Panel Switcher** (`Problem` / `Editor` / `Test Output`) below `lg` breakpoint so small viewports never suffer endless vertical stacking or cramped Monaco panes, while desktop maintains exact `30/40/30` resizable splits + Focus Mode.
   - Surface actual execution runtime (`execution.durationMs`) cleanly when returned by sandbox; show explicit hidden-test masking (`+N hidden test cases...`) and `#8E8C86` contrast across all panels.
   - Preserve 100% of Wave 5 test strings and Monaco single-instance mount behavior (zero animation wrappers around Monaco container!).

2. **Skill Assessments (`src/components/assessments/AssessmentsHub.tsx`) + Metadata (`src/app/(workspace)/assessments/page.tsx`)**
   - Redesign with `SectionHeading`, KPI `InteractiveCard` + `CountUp` strip, `layoutId` filter tabs (`All`, `Coding Challenges`, `Work Scenarios`, `History`), challenge cards with estimated duration + domain badges.
   - Upgrade Workplace Simulations into a structured **Brief & Rubric** -> **Guided 3-Step Response** (`Main Fix`, `Trade-offs`, `Rollout Plan` with readiness progress meter + Pre-Submission Review `ConfirmActionDialog`) -> **Assessment Results** (`ReadinessRing`, weighted criteria progress bars, Strengths/Improvements lists, Recommended Next Steps links).
   - Upgrade Past Submissions table with `Badge` status chips and smooth `AnimatePresence` detail inspection.

3. **AI Interview Workspace (`src/components/interview/InterviewWorkspace.tsx`) + Metadata (`src/app/(workspace)/interview/page.tsx`)**
   - Upgrade **Setup Calibration Card** (`InteractiveCard`) with role/category/difficulty/duration controls and clear starting CTA.
   - Upgrade **Active Interview Panel** with visual 5-turn progress indicator, accessible Voice/Text mode controls, `Ctrl/Cmd + Enter` shortcut on answer composer, AudioContext equalizer bars, and `AnimatePresence` transcript bubbles.
   - Upgrade **Feedback & Results Rail** (`ReadinessRing`, `AiStatusBadge`, 5-axis rubric bars, Strengths/Improvements, Next Steps CTAs, Session History selector).

4. **Settings Experience (`src/components/settings/SettingsView.tsx`) + Metadata (`src/app/(workspace)/settings/page.tsx`)**
   - Organize into logical, clean sections accessible via `layoutId` filter tabs (`All`, `Profile & Security`, `Connected Accounts`, `Privacy & Notifications`, `Workspace & Appearance`).
   - Add dirty-state tracking + **Cancel Changes** reset on Personal Profile form (`Save Profile` / `Discard`).
   - Add explicit `ConfirmActionDialog` before disconnecting/revoking GitHub OAuth or resetting Judge Demo workspace.
   - Use official `BrandIcon` (`github`), Phase 1 `InteractiveCard`/`Card`/`Badge`/`Dialog`, and WCAG `#8E8C86` muted labels. Never expose secret keys or tokens.

---

## 4. Verification & Acceptance Gate

- `npx prisma validate`, `npx tsc --noEmit`, `npm run lint`, `npm run test` (existing suites + new `tests/phase4-interactive-suites.test.ts` covering Coding Arena Workspace, Assessments, AI Interview, and Settings + auth/privacy/plain-English copy), and `npm run build`.
- Live HTTP/SSR checks across `/arena`, `/assessments`, `/interview`, and `/settings` (both unauthenticated `307` and authenticated Judge Demo `200`).
- **STOP cleanly after Phase 4** with updated `.planning/ROADMAP.md`, `.planning/STATE.md`, `.planning/research/DESIGN.md`, `PHASE-04-SUMMARY.md`, Gravitas `verdict.json`, and visual interactive preview showcase awaiting human approval.
