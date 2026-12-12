# CAPABL ReactBits Extension & Component Inventory

**Phase:** 0 — Visual Redesign Audit & Planning
**Sources Verified:** [components.json](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/components.json) (`"@react-bits": "https://reactbits.dev/r/{name}.json"`), live `shadcn` MCP registry inspection (`1,294` registry items returned across `@react-bits`), and existing local files in `src/components/`.

---

## 1. Currently Installed ReactBits Components

| Local File | Registry ID | Runtime Dependency | Current Usage in CAPABL | Audit Assessment |
|---|---|---|---|---|
| [BlurText.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/BlurText.tsx) | `@react-bits/BlurText-TS-TW` | `motion/react` | Used once in [LandingHero.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/marketing/LandingHero.tsx#L353) | Well-aligned with Luxury Editorial tone (`MotionConfig reducedMotion="user"` built-in). Keep & extend cleanly to `/about-project` H1. |
| [CountUp.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/CountUp.tsx) | `@react-bits/CountUp-TS-TW` | `motion/react` | Used in `DashboardOverview`, `AssessmentsHub`, `CareerAnalyticsView`, `CareerRoadmapView`, `ReadinessRing` | Great for KPI telemetry (`reduced-motion` supported). Extend to `CodingArenaDiscovery` solve counts & `DigitalTwinProfileView` headline score. |
| [AnimatedContent.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/AnimatedContent.tsx) | `@react-bits/AnimatedContent-TS-TW` | **`gsap` + `ScrollTrigger`** | Used once in [CareerRoadmapView.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/roadmap/CareerRoadmapView.tsx#L238) | **Performance Red Flag:** Imports `gsap` solely for one `distance={14}` mount fade that `motion/react` already handles everywhere else. Recommend replacing with `motion/react` and dropping `gsap`! |

---

## 2. Categorized Inventory of Candidate `@react-bits` Components (`*-TS-TW`)

All items below are verified present in the configured `@react-bits` registry and compatible with TypeScript + Tailwind CSS (`TS-TW`). Only **high-craft, editorial-grade** candidates are selected; flashy/toy effects (`BlobCursor`, `PixelSnow`, `GhostCursor`, `ElectricBorder`, `GlitchText`, `CrystalizedBall`) are **explicitly rejected** as off-brand and harmful to readability.

### Category A — Text & Typographic Reveals
| Registry ID | Capability | Best Fit in CAPABL | Priority |
|---|---|---|---|
| `BlurText-TS-TW` *(installed)* | Soft-focus word/character entrance with `reducedMotion="user"` | `/` Hero headline, `/about-project` Hero & milestone statement headlines | **High (Keep)** |
| `SplitText-TS-TW` | Staggered word/line entrance (`motion/react` or `gsap` — verify runtime before adding!) | Marketing section kickers & `/auth` showcase headline | **Medium** (Only if `motion`-based or implement via `motion/react` directly) |
| `ShinyText-TS-TW` | Subtle directional metallic sheen across text | Editorial eyebrow kickers (`Turn Potential Into Proof.`, `Judge Overview`), champagne highlights | **High** (Pure CSS keyframes — zero JS weight) |
| `TrueFocus-TS-TW` | Focus-clarity spotlight shifting sequentially across key terms | `/` *"Resumes • GitHub • Code • Interviews"* or `/about-project` proof loop showcase | **Medium** (Landing/Overview only, never inside workspace reading flows) |

### Category B — Cards, Surfaces & Micro-Controls (High Usability Value)
| Registry ID | Capability | Best Fit in CAPABL | Priority |
|---|---|---|---|
| `SpotlightCard-TS-TW` | Subtle cursor-tracked border/radial illumination | **Landing** problem/feature cards, **Dashboard** KPI bento tiles, **Digital Twin** domain highlights, **Skill Assessments** scenario cards, **Coding Arena Discovery** Recommended Picks | **High** (Signature surface texture for `#171717` cards, tuned to subtle warm champagne `rgba(198,185,159,0.12)`) |
| `MagicBento-TS-TW` | Coordinated bento grid with subtle pointer edge light | `/about-project` module bento (`10` CAPABL capabilities) & `/dashboard` upper KPI + readiness mosaic | **Medium** (Must strip noisy click-waves & respect reduced motion) |
| `BorderGlow-TS-TW` | Soft directional perimeter highlight following cursor | Featured/selected focal cards ONLY: Daily Challenge banner, Active Interview Aria session panel, Auth right-rail Twin card | **Medium** (Use sparingly — max 1 per screen) |
| `Magnet-TS-TW` | Subtle spring cursor attraction on primary interactive buttons | Primary hero CTAs (`Build Your Digital Twin`, `Explore CAPABL`) | **Low / Optional** (Disable on touch & inside workspace forms/IDE) |
| `SpringCheck-TS-TW` | Satisfying spring SVG tick + strike-through animation | **Learning Plan (`/roadmap`)** milestone task completion checkboxes! | **High** (Directly reinforces task completion satisfaction) |
| `RubberSegment-TS-TW` / `GlideSelect-TS-TW` | Animated sliding pill segmented control & crisp dropdown | Navigation tabs across `/assessments`, `/analytics`, `/settings`, `/arena` discovery modes | **High** (Can also be implemented natively via `motion/react` `layoutId` pill to avoid adding extra deps) |

### Category C — Ambient Architectural Backgrounds (Marketing & Auth Only)
| Registry ID | Capability | Best Fit in CAPABL | Constraints |
|---|---|---|---|
| `DotGrid-TS-TW` / `CursorGrid-TS-TW` | Precision architectural dot/grid canvas | `/` Landing hero backdrop & `/auth` right showcase backdrop | Static/ultra-subtle in `#292929` / `#C6B99F` (`< 8%` opacity); **disable** on `/arena` IDE, `/assessments`, and `/interview` to preserve focus & CPU |
| `Waves-TS-TW` | Flowing monochrome line mesh | `/interview` Aria ambient listening backdrop or `/` bottom CTA strip | Only if throttled / canvas-paused when `prefers-reduced-motion` is enabled |
| `LogoLoop-TS-TW` | Smooth pausing horizontal stack/platform marquee | `/about-project` ecosystem integrations bar (`GitHub`, `TypeScript`, `Python`, `Go`, `PostgreSQL`, `Prisma`, `Monaco`, `Gemini`) paired with Simple Icons | Pause on hover + respect reduced motion |
| `GradualBlur-TS-TW` | Edge fade blur for scrollable lists/headers | Sticky workspace headers or long Coding Arena topic pills / timeline feeds | Very lightweight; enhances perceived depth cleanly |

---

## 3. Page-by-Page Mapping Matrix (Zero Bloat Policy)

| Page / Route | Approved ReactBits Candidates | Explicitly Excluded (Why) |
|---|---|---|
| **Landing (`/`)** | `BlurText` (existing), `ShinyText` (eyebrow), `SpotlightCard` (problem/feature/workflow bento), `CursorGrid` (subtle hero background), `GradualBlur` | `ElectricBorder`, `LiquidChrome`, `PixelTrail`, `BlobCursor` (off-brand neon/arcade tone) |
| **Project Overview (`/about-project`)** | `BlurText`, `LogoLoop` (tech & source strip), `SpotlightCard` (9-step workflow & module cards), `CountUp` | Heavy WebGL shaders (`FluidGlass`, `DomeGallery`) that slow mobile Safari |
| **Auth (`/auth`, `/auth/reset`)** | Subtle `DotGrid` behind right Twin proof card, `SpotlightCard` on showcase | Distracting cursor trails on login forms |
| **Onboarding (`/onboarding`)** | Stepper progress transitions (native `motion/react`), `SpringCheck` on selected skills/checklist | Heavy canvas backgrounds |
| **Dashboard (`/dashboard`)** | `CountUp` (existing KPIs), `SpotlightCard` (KPI & readiness summary cards) | Scroll-jacking or particle animations |
| **Digital Twin (`/twin`, `/twin/[handle]`)** | `SpotlightCard` (overall score + evidence cards), `CountUp` (overall & skill counts) | Animated background canvas behind dense evidence tables |
| **Skill Assessments (`/assessments`)** | `CountUp` (existing), `SpotlightCard` (scenario cards), sliding tab indicator | Cursor magnets on timed triage controls |
| **AI Interview (`/interview`)** | Subtle `ShinyText` ("Aria • Active Listening" status), refined audio bar visualizer (`motion`) | Background shaders while streaming turns & speech synthesis |
| **Coding Arena (`/arena`)** | **Discovery only:** `SpotlightCard` (Recommended Picks & Daily Challenge), `CountUp` (solved count), `GradualBlur`. **IDE Workspace (`/arena?problem=...`): ZERO ReactBits canvas/cursor effects** | **Strict Exclusion in IDE:** Zero cursor effects, spotlight mouse listeners, or GSAP wrappers around Monaco Editor to guarantee `0ms` typing latency |
| **Learning Plan (`/roadmap`)** | `CountUp` (weeks), `SpringCheck` (milestone task checkboxes), `SpotlightCard` (target readiness summary) | `AnimatedContent` (`gsap`) — replace with lightweight `motion/react` |
| **Analytics (`/analytics`)** | `CountUp` (existing KPI strip), `SpotlightCard` (stat cards) | Duplicate charting wrappers |
| **Navigation (`Sidebar`, `TopBar`)** | Native `motion/react` `layoutId` active pill + command search transition | `GooeyNav` or `Dock` (conflicts with clean enterprise rail) |

---

## 4. Dependency Consolidation Check

- **Zero duplicate animation stack:** Before adding any `@react-bits/*` file, inspect its imports! Any ReactBits item pulling `gsap` (`AnimatedContent`, potentially `SplitText`) or `three`/`ogl` should either be adapted cleanly onto `motion/react` (already installed `^12.43.0`) or skipped in favor of lightweight CSS / `motion/react` implementations.
- **Registry hygiene:** Keep `@react-bits` components under a dedicated folder (`src/components/reactbits/` or `src/components/ui/`) instead of scattering them in `src/components/` root.
