# CAPABL Motion & Interaction Architecture Inventory

**Phase:** 0 — Visual Redesign Audit & Planning
**Files Inspected:** [package.json](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/package.json), [globals.css](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/app/globals.css), [AnimatedContent.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/AnimatedContent.tsx), [BlurText.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/BlurText.tsx), [CountUp.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/CountUp.tsx), all `motion/react` usages across `src/components/`, and `motionsites` MCP section references.

---

## 1. Current Motion Stack Audit

- **Installed packages in `package.json`:**
  1. `motion` (`^12.43.0`) — active runtime used across `12` files (`15` `<motion.*>` blocks).
  2. `framer-motion` (`^15.0.1`) — **installed in dependencies with `0` imports** across `src/`! Dead weight to remove.
  3. `gsap` (`^3.15.1`) — **used in only 1 file** ([AnimatedContent.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/AnimatedContent.tsx)) solely for `CareerRoadmapView.tsx`'s initial wrapper slide.
  4. `tw-animate-css` (`^1.4.0`) — imported in `globals.css`, barely utilized.
- **Current Motion Reality:** Across almost every workspace view (`DashboardOverview`, `DigitalTwinProfileView`, `AssessmentsHub`, `InterviewWorkspace`, `CareerAnalyticsView`, `CareerRoadmapView`, `OnboardingWizard`), `<motion.div>` appears **only once** wrapping the entire page root (`initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}`). As a result:
  - Cards inside bento grids do not stagger cleanly.
  - Segmented tabs jump abruptly instead of gliding a shared indicator (`layoutId`).
  - Milestone accordions in `CareerRoadmapView` and mobile nav drawers in `LandingHero` snap open/closed with `AnimatePresence` missing.
  - Interactive charts have static container transitions.
  - Navigation active states in `Sidebar` switch statically without sliding rail feedback.

---

## 2. Motion Opportunities Mapped by Interaction & Utility

Every proposed motion must earn its keep by clarifying spatial hierarchy, feedback, or continuity. We explicitly separate **Usability-Enhancing Motion** from **Decorative / Cinematic Polish**:

### A. Usability-Enhancing Animations (Functional Feedback)
| Motion Pattern | Target File(s) & Interactions | Mechanism (`motion/react`) | Why It Improves Usability |
|---|---|---|---|
| **Active Nav Rail (`layoutId`)** | [Sidebar.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/layout/Sidebar.tsx) active item pill & left accent bar | `<motion.span layoutId="sidebar-active-indicator" transition={{ type: "spring", stiffness: 380, damping: 32 }} />` | Anchors spatial orientation when navigating between the 8 workspace routes |
| **Segmented Tab Pill (`layoutId`)** | `CodingArenaDiscovery` mode tabs, `AssessmentsHub` tabs, `SettingsView` category switcher, `SkillRadarChart` Radar/Growth toggle | Shared `layoutId` pill highlight (`#C6B99F`) | Shows continuity between adjacent filter views instead of harsh binary repaint |
| **Accordion & Drawer Reveals** | `CareerRoadmapView` milestone accordions, `LandingHero` mobile drawer, `TopBar` notifications & search popovers | `<AnimatePresence initial={false}>` + smooth `height`/`opacity` spring | Prevents abrupt layout snaps and helps users track expanding details |
| **Onboarding Step Flow** | `OnboardingWizard` Steps `1 → 8` | Directional slide (`±16px` horizontal fade via `AnimatePresence mode="wait"`) | Reinforces forward/backward progression mentally across 8 setup steps |
| **Task Completion & Sync State Transitions** | `CareerRoadmapView` milestone checkboxes, `IntegrationSyncBanner` lifecycle (`idle -> connecting -> syncing -> completed`) | Morphing check stroke + smooth `ProgressBar` spring | Gives instant confirmation when state persists to PostgreSQL |
| **Tactile Press & Focus Feedback** | `Button` primitive ([button.tsx](file:///Users/samyakvikasgedam/My%20Files/COLLEGE/Hackathon%20Dev/HackSparks/src/components/ui/button.tsx)) | `whileTap={{ scale: 0.98 }}` / crisp `150ms` border highlight | Immediate tactile confirmation on interactive controls |

### B. Cinematic / Editorial Storytelling Effects (Marketing & Showcase)
| Motion Pattern | Target Route / Element | Mechanism | Discipline / Guardrails |
|---|---|---|---|
| **Hero Typography Reveal** | `/` & `/about-project` H1 | Existing `BlurText` (`stagger`, `MotionConfig reducedMotion="user"`) | Runs once on initial hero mount (`viewport={{ once: true }}`) |
| **Scroll-Triggered Section & Card Stagger** | `/` Problem/Workflow/Features sections & `/about-project` 9-step journey; Workspace KPI bento strips | `variants` with `staggerChildren: 0.045`, `y: 12 -> 0`, easing `[0.22, 1, 0.36, 1]` | `viewport={{ once: true, amount: 0.15 }}` so scrolled content stays visible and never re-hides |
| **Sticky Storytelling Split** | `/about-project` ("Before CAPABL vs Unified Digital Twin" & 9-step Workflow pipeline) | `lg:sticky lg:top-24` right Twin summary card tracking left vertical step cards + subtle `useScroll`/`useTransform` progress rail | Works cleanly on CSS sticky + subtle scroll progress line; zero scroll-jacking |
| **Subtle Hero Parallax & Ambient Depth** | `/` Hero Digital Twin card & `/about-project` architectural diagram | Gentle `useScroll` Y-parallax (`±14px` max) on desktop only | Disabled under `prefers-reduced-motion` and mobile `< lg` |
| **Live Interview Aria Audio Visualizer** | `InterviewWorkspace` (`Aria` speaking/listening card) | Smooth multi-bar spring scale tied to TTS/mic activity (`animate={{ scaleY }}`) | Signals conversational turn state visually |
| **Interactive Chart & Ring Entrance** | `ReadinessRing` SVG arc + `SkillRadarChart` / `GrowthAreaChart` | `motion.circle` `pathLength` spring (`0 -> ratio`) + custom tooltip enter transition | Makes score changes tangible on recalc/synthesis |

### C. Explicitly Prohibited Effects
- Zero scroll-jacking or hijacked native scrollbars.
- Zero continuous bouncing/floating idle loops on workspace cards or buttons.
- Zero animations inside the `CodingArenaWorkspace` code editor, diff/test output scroll pane, or splitter drag handler (`!draggingHandle` guard preserved!).

---

## 3. Unified Motion Token Specification (`src/lib/motion/tokens.ts` Planned)

Standardize all `motion/react` animations behind shared tokens wrapped in a **root `<MotionConfig reducedMotion="user">`**:
- **`EDITORIAL_EASE`**: `[0.22, 1, 0.36, 1]` (crisp deceleration, zero overshoot).
- **`FAST_UI`**: `{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }` (tabs, popovers, button states).
- **`CARD_ENTER`**: `{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }` (`y: 10 -> 0`).
- **`SPRING_INDICATOR`**: `{ type: "spring", stiffness: 420, damping: 34 }` (`layoutId` nav & tab pills).
- **`STAGGER_CONTAINER`**: `staggerChildren: 0.04` (capped at `<= 240ms` total reveal so fast users never wait for animations).
