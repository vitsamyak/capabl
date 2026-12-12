"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BrainCircuit,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Cpu,
  Database,
  FileText,
  FolderGit2,
  GitBranch,
  GraduationCap,
  Layers,
  Lock,
  Map as MapIcon,
  Mic,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
} from "lucide-react";
import BlurText from "@/components/BlurText";
import FoldText from "@/components/FoldText";
import ScrollFloat from "@/components/ScrollFloat";
import ScrollReveal from "@/components/ScrollReveal";
import CountUp from "@/components/CountUp";
import LogoLoop from "@/components/LogoLoop";
import ShinyText from "@/components/ShinyText";
import { AmbientGradientBackground } from "@/components/backgrounds/AmbientGradientBackground";
import { SectionTransition } from "@/components/backgrounds/SectionTransition";
import { BrandIcon } from "@/components/brand/BrandIcons";
import {
  PublicHeader,
  type PublicNavItem,
} from "@/components/marketing/PublicHeader";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { ProgressBar } from "@/components/ui/progress";
import {
  DisplayHeading,
  EditorialText,
  EyebrowLabel,
} from "@/components/ui/Typography";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_VIEWPORT,
} from "@/lib/motion/tokens";
import { staggerContainer, staggerItem } from "@/lib/motion/variants";
import { cn } from "@/lib/utils";

const SCATTERED_PLATFORMS = [
  { label: "Resumes", detail: "Static PDF/DOCX claims", icon: FileText },
  { label: "GitHub Repositories", detail: "Commits & codebases", icon: GitBranch },
  { label: "Certificates", detail: "PDF links & courses", icon: Award },
  { label: "Projects", detail: "Live apps & demos", icon: FolderGit2 },
  { label: "Coding Platforms", detail: "Algorithmic practice", icon: Code2 },
  { label: "Interviews", detail: "Design & trade-offs", icon: Mic },
  { label: "Skill Assessments", detail: "Practical benchmarks", icon: ClipboardCheck },
] as const;

const WORKFLOW_STAGES = [
  {
    phase: "Stage 01 — Collect Evidence",
    steps: [
      {
        num: "01",
        title: "Create Your Profile",
        desc: "Set your target engineering role, skills, and learning baseline in structured onboarding.",
        route: "/onboarding",
      },
      {
        num: "02",
        title: "Upload Your Resume",
        desc: "Parse PDF or DOCX resumes securely on the server and review extracted experience before saving.",
        route: "/onboarding?step=5",
      },
      {
        num: "03",
        title: "Connect GitHub With Consent",
        desc: "Link your GitHub account via OAuth with explicit opt-in before inspecting private code snippets.",
        route: "/settings",
      },
      {
        num: "04",
        title: "Extract Skills, Projects & Experience",
        desc: "Normalize structured resume claims, project portfolios, and repository manifests.",
        route: "/twin",
      },
    ],
  },
  {
    phase: "Stage 02 — Verify Capabilities",
    steps: [
      {
        num: "05",
        title: "Build Professional Digital Twin",
        desc: "Synthesize domain mastery and job-readiness scores linked directly to traceable evidence.",
        route: "/dashboard",
      },
      {
        num: "06",
        title: "Assessments & AI Interviews",
        desc: "Solve workplace scenarios and complete multi-turn technical interviews with Aria.",
        route: "/assessments",
      },
      {
        num: "07",
        title: "Practice Through Coding Arena",
        desc: "Write and run code inside the 3-pane Monaco workspace against sample and hidden test suites.",
        route: "/arena",
      },
    ],
  },
  {
    phase: "Stage 03 — Guide & Evolve",
    steps: [
      {
        num: "08",
        title: "Personalized Career & DSA Picks",
        desc: "Receive weak-topic coding recommendations and a role-calibrated weekly study roadmap.",
        route: "/roadmap",
      },
      {
        num: "09",
        title: "Continuously Update Twin",
        desc: "Verified assessment passes and synced work trigger score recalculation via tracked jobs.",
        route: "/analytics",
      },
    ],
  },
] as const;

interface FeatureModule {
  id: string;
  name: string;
  route: string;
  tag: string;
  icon: typeof BrainCircuit;
  whatItDoes: string;
  howItWorks: string;
  valueProvided: string;
  previewTitle: string;
  previewBadge: string;
  previewItems: Array<{ label: string; meta: string; status: string }>;
}

const CORE_FEATURES: FeatureModule[] = [
  {
    id: "digital-twin",
    name: "Professional Digital Twin",
    route: "/twin",
    tag: "Core Identity",
    icon: BrainCircuit,
    whatItDoes:
      "Unifies domain scores, job readiness, skill provenance, and verified evidence into one structured technical profile.",
    howItWorks:
      "Aggregates skills across six domains, links each skill to evidence artifacts and assessments, and distinguishes Verified, Inferred, and Unverified states.",
    valueProvided:
      "Replaces vague bullet points with an auditable skill map and optional public share link.",
    previewTitle: "Digital Twin Ledger",
    previewBadge: "6 Domains • Evidence Linked",
    previewItems: [
      { label: "Algorithms & Data Structures", meta: "Coding submission pass", status: "Verified" },
      { label: "Distributed Backend Design", meta: "Aria technical interview", status: "Verified" },
      { label: "TypeScript & Next.js", meta: "GitHub repository evidence", status: "Inferred" },
    ],
  },
  {
    id: "resume-intel",
    name: "Resume Intelligence",
    route: "/onboarding",
    tag: "Evidence Ingestion",
    icon: FileText,
    whatItDoes:
      "Extracts education, roles, projects, and skill claims from PDF or DOCX resumes cleanly.",
    howItWorks:
      "Validates file signatures on the server, extracts text with pdf-parse/mammoth, structures claims via Gemini JSON schemas, and requires human review before saving.",
    valueProvided:
      "Converts unstructured CV documents into editable, transparent skill evidence without blind auto-claims.",
    previewTitle: "Resume Review Workflow",
    previewBadge: "PDF / DOCX • Human Reviewed",
    previewItems: [
      { label: "Experience & Education", meta: "Structured role history", status: "Extracted" },
      { label: "Skill Evidence Quotes", meta: "Matched to source lines", status: "Pending Review" },
      { label: "AI Availability Guard", meta: "Explicit status on outage", status: "Active" },
    ],
  },
  {
    id: "github-intel",
    name: "GitHub Intelligence",
    route: "/settings",
    tag: "Code Context",
    icon: GitBranch,
    whatItDoes:
      "Imports repository languages, manifests, commit activity, and optional private code summaries.",
    howItWorks:
      "Uses GitHub OAuth and Octokit with ETag caching and per-repository consent controls; defaults private repositories to metadata-only sync unless opted in.",
    valueProvided:
      "Captures real project context and technology familiarity while respecting developer privacy boundaries.",
    previewTitle: "Consented Repository Sync",
    previewBadge: "OAuth + ETag Cached",
    previewItems: [
      { label: "Language Breakdown", meta: "Public & consented repos", status: "Synced" },
      { label: "Private Code Snippets", meta: "Requires explicit opt-in", status: "Consent Gated" },
      { label: "DSA Proficiency Rule", meta: "Does not inflate algorithm rank", status: "Enforced" },
    ],
  },
  {
    id: "assessments",
    name: "Skill Assessments",
    route: "/assessments",
    tag: "Applied Testing",
    icon: ClipboardCheck,
    whatItDoes:
      "Presents practical coding benchmarks and AI-generated real-world workplace engineering scenarios.",
    howItWorks:
      "Serves seeded coding challenges plus custom stakeholder scenarios across bug fixes, PR reviews, schema design, and architecture, graded against explicit rubrics.",
    valueProvided:
      "Tests decision-making, debugging, and trade-offs rather than rote trivia.",
    previewTitle: "Workplace Simulations Hub",
    previewBadge: "Rubric Graded",
    previewItems: [
      { label: "Debug API Latency Spike", meta: "Backend • Incident mitigation", status: "Ready" },
      { label: "Custom Scenario Generator", meta: "Tailored by role & difficulty", status: "Active" },
      { label: "Rubric Breakdown", meta: "3 weighted criteria scores", status: "Evaluated" },
    ],
  },
  {
    id: "ai-interview",
    name: "AI Interview",
    route: "/interview",
    tag: "Adaptive Dialogue",
    icon: Mic,
    whatItDoes:
      "Runs a 5-turn technical and architectural conversation with Aria, adjusting follow-up questions to candidate answers.",
    howItWorks:
      "Uses structured Gemini schemas with explicit timeout handling to ask contextual follow-ups and score clarity, problem solving, and technical depth.",
    valueProvided:
      "Simulates live engineering interviews while recording reasoned feedback directly into the Digital Twin.",
    previewTitle: "Aria Technical Interview",
    previewBadge: "5-Turn Adaptive Session",
    previewItems: [
      { label: "Contextual Follow-Ups", meta: "Responds to design choices", status: "Live Engine" },
      { label: "Work Persistence", meta: "Turns saved on transient outage", status: "Protected" },
      { label: "Score Attribution", meta: "Logs provider & model status", status: "Auditable" },
    ],
  },
  {
    id: "coding-arena",
    name: "Coding Arena",
    route: "/arena",
    tag: "IDE & Execution",
    icon: Code2,
    whatItDoes:
      "Provides a full problem bank discovery hub and a 3-pane resizable Monaco IDE for solving algorithmic problems.",
    howItWorks:
      "Supports TypeScript, JavaScript, Python, and Go, runs visible sample tests separately from hidden grading suites, and masks hidden test inputs/outputs in responses.",
    valueProvided:
      "Gives learners an authentic practice environment linked directly to verified skill updates.",
    previewTitle: "3-Pane Coding Workspace",
    previewBadge: "Monaco 0.58 + Focus Mode",
    previewItems: [
      { label: "Sample Test Runner", meta: "Visible cases without mutating score", status: "Interactive" },
      { label: "Hidden Grading Suite", meta: "Masked failures • Pass-only Twin sync", status: "Protected" },
      { label: "Production Sandbox Rule", meta: "Fails safely until remote runner configured", status: "Fail-Closed" },
    ],
  },
  {
    id: "dsa-recs",
    name: "Personalized DSA Recommendations",
    route: "/arena",
    tag: "Targeted Practice",
    icon: Sparkles,
    whatItDoes:
      "Recommends Easy and Medium problems tailored to weak topics, role relevance, and engineering background.",
    howItWorks:
      "Combines deterministic scoring across verified coding history, Digital Twin skills, resume context, and consented GitHub stack with plain-English explanations.",
    valueProvided:
      "Shows exactly why each problem was picked and avoids recommending problems based solely on GitHub commit activity.",
    previewTitle: "Recommendation Explainability",
    previewBadge: "Deterministic + Optional AI",
    previewItems: [
      { label: "Weak-Topic Targeting", meta: "Flags low pass rates with >=2 runs", status: "Active" },
      { label: "Easy-to-Medium Ramp", meta: "Progressive difficulty fit", status: "Active" },
      { label: "Cache Invalidation", meta: "Refreshes after submissions", status: "Real-Time" },
    ],
  },
  {
    id: "roadmap",
    name: "Career Roadmap",
    route: "/roadmap",
    tag: "Skill Closure",
    icon: MapIcon,
    whatItDoes:
      "Builds an interactive weekly milestone plan targeting missing skills for a user's chosen role.",
    howItWorks:
      "Runs skill gap analysis comparing Twin domains against role targets and maps concrete tasks linked back to Arena and Assessment practice.",
    valueProvided:
      "Turns score gaps into an actionable week-by-week schedule instead of overwhelming generic advice.",
    previewTitle: "Weekly Study Plan",
    previewBadge: "Role-Calibrated",
    previewItems: [
      { label: "Skill Gap Detection", meta: "Missing vs acquired targets", status: "Mapped" },
      { label: "Task Completion Tracking", meta: "Updates readiness timeline", status: "Interactive" },
      { label: "Confirmation Guard", meta: "Protects completed progress", status: "Safe" },
    ],
  },
  {
    id: "analytics",
    name: "Progress & Analytics",
    route: "/analytics",
    tag: "Growth Trends",
    icon: BarChart3,
    whatItDoes:
      "Visualizes domain benchmarks, submission accuracy, streaks, and growth trends across assessments.",
    howItWorks:
      "Aggregates persisted Digital Twin history, coding problem attempts, workplace rubric scores, and interview metrics cleanly in Recharts views.",
    valueProvided:
      "Helps students track measurable progress over time rather than guessing readiness.",
    previewTitle: "Skill & Accuracy Analytics",
    previewBadge: "Database Aggregated",
    previewItems: [
      { label: "7-Day Practice Cadence", meta: "Daily solved & run activity", status: "Tracked" },
      { label: "Mode Averages", meta: "Coding, scenarios, interviews", status: "Computed" },
      { label: "Topic Breakdown", meta: "Canonical DSA topic accuracy", status: "Synced" },
    ],
  },
  {
    id: "sync-jobs",
    name: "Continuous Evidence Synchronization",
    route: "/settings",
    tag: "Resilient Sync",
    icon: RefreshCw,
    whatItDoes:
      "Tracks per-integration sync lifecycles independently across GitHub, Resume, Digital Twin, Roadmap, and Coding Picks.",
    howItWorks:
      "Uses deduplicated background jobs with real step progress, AbortController timeouts, retry controls, and session resumption across page reloads.",
    valueProvided:
      "Keeps profiles accurate as new evidence arrives without blocking unrelated workflows or fabricating progress bars.",
    previewTitle: "Per-Platform Sync Lifecycle",
    previewBadge: "Connecting → Syncing → Completed",
    previewItems: [
      { label: "Independent Locks", meta: "GitHub sync never blocks Resume", status: "Isolated" },
      { label: "Prior-Data Retention", meta: "Failed retries preserve saved data", status: "Protected" },
      { label: "Job Status Polling", meta: "Real backend step percentages", status: "No Fake %" },
    ],
  },
];

const EVIDENCE_TIERS = [
  {
    tier: "Tier 1 — Strongest Proof",
    title: "Verified Assessments & Passing Submissions",
    confidence: "Highest Weight",
    tone: "sage" as const,
    detail:
      "Completed Coding Arena test suites (including hidden cases), workplace scenario rubrics, and evaluated Aria interviews directly raise Verified skill proficiency.",
  },
  {
    tier: "Tier 2 — Contextual Evidence",
    title: "Approved Resume & Consented GitHub Analysis",
    confidence: "Medium Weight (Inferred)",
    tone: "champagne" as const,
    detail:
      "Structured work history and repository technology stacks inform framework familiarity and domain context without falsely claiming DSA algorithmic mastery.",
  },
  {
    tier: "Tier 3 — Baseline Context",
    title: "Self-Declared Target Role & Selected Skills",
    confidence: "Starting Signal (Unverified)",
    tone: "neutral" as const,
    detail:
      "Used to calibrate onboarding, roadmap goals, and initial recommendation relevance until backed by practical evidence.",
  },
] as const;

const AI_CAPABILITIES = [
  {
    title: "Resume Extraction & Structuring",
    module: "src/lib/ai/resume-extractor.ts",
    desc: "Extracts normalized education, job experience, project summaries, and quoted skill claims from uploaded resumes.",
  },
  {
    title: "Evidence-Based Skill Analysis",
    module: "src/lib/ai/extract-skills.ts",
    desc: "Sanitizes untrusted candidate text and maps artifact evidence to canonical skill domains with explicit provenance.",
  },
  {
    title: "GitHub Repository Intelligence",
    module: "src/lib/github/analyze.ts",
    desc: "Summarizes frameworks and engineering focus from synced repository manifests and consented code excerpts.",
  },
  {
    title: "Adaptive AI Interviews (Aria)",
    module: "src/lib/ai/interview-engine.ts",
    desc: "Conducts multi-turn technical interviews and generates structured communication, problem-solving, and depth scores.",
  },
  {
    title: "Personalized Career & Coding Picks",
    module: "src/lib/dsa/recommendations.ts",
    desc: "Pairs deterministic scoring with optional Gemini objective refinement for weak-topic coding recommendations.",
  },
  {
    title: "Workplace Task Simulations",
    module: "src/lib/ai/workplace-generator.ts",
    desc: "Generates custom stakeholder engineering scenarios and evaluates written architecture responses against rubrics.",
  },
] as const;

const ARCHITECTURE_LAYERS = [
  {
    layer: "Frontend & Presentation",
    icon: Layers,
    items: [
      "Next.js 16.5 App Router & React 19",
      "TypeScript 5 + Tailwind CSS 4",
      "Unified Motion (motion/react) micro-interactions",
      "Recharts radar & growth visualizations",
      "Self-hosted Monaco Editor 0.58.0",
    ],
  },
  {
    layer: "Backend, Auth & Security",
    icon: Lock,
    items: [
      "Strict server-only database boundary",
      "Auth.js v5 (Credentials, Google & GitHub OAuth)",
      "Anti-replay TOTP 2FA & SHA-256 token resets",
      "Origin CSRF validation & rate limiting",
      "Isolated cookie-bound Judge Demo sandboxes",
    ],
  },
  {
    layer: "Data, AI & Domain Engines",
    icon: Cpu,
    items: [
      "PostgreSQL + Prisma ORM (28 normalized models)",
      "Google Gemini API (@google/genai) + Zod schemas",
      "Octokit GitHub REST client & PDF/DOCX parsers",
      "BackgroundJob tracker (/api/jobs polling)",
      "1,420 verified open DSA problems across 22 active topics",
    ],
  },
] as const;

const STACK_LOGOS = [
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="nextjs" size={16} tone="champagne" />
        Next.js 16.5
      </span>
    ),
    title: "Next.js 16.5",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="react" size={16} tone="champagne" />
        React 19
      </span>
    ),
    title: "React 19",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="typescript" size={16} tone="champagne" />
        TypeScript 5
      </span>
    ),
    title: "TypeScript 5",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="postgresql" size={16} tone="champagne" />
        PostgreSQL
      </span>
    ),
    title: "PostgreSQL",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="prisma" size={16} tone="champagne" />
        Prisma ORM
      </span>
    ),
    title: "Prisma ORM",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="gemini" size={16} tone="champagne" />
        Gemini API
      </span>
    ),
    title: "Google Gemini",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="github" size={16} tone="champagne" />
        GitHub OAuth
      </span>
    ),
    title: "GitHub OAuth",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="docker" size={16} tone="champagne" />
        Sandbox Worker
      </span>
    ),
    title: "Docker Sandbox",
  },
];

const PRODUCT_DESTINATIONS = [
  {
    name: "Dashboard",
    href: "/dashboard",
    desc: "Overall readiness score, recent evaluations, and profile sync overview.",
    icon: Activity,
  },
  {
    name: "Digital Twin",
    href: "/twin",
    desc: "6-domain radar chart, verified skill ledger, and artifact links.",
    icon: BrainCircuit,
  },
  {
    name: "Skill Assessments",
    href: "/assessments",
    desc: "Workplace engineering scenarios and custom rubric grading.",
    icon: ClipboardCheck,
  },
  {
    name: "AI Interview",
    href: "/interview",
    desc: "Interactive 5-turn technical interview with Aria and instant rubric review.",
    icon: Mic,
  },
  {
    name: "Coding Arena",
    href: "/arena",
    desc: "Personalized DSA discovery hub and 3-pane Monaco problem workspace.",
    icon: Code2,
  },
  {
    name: "Learning Plan",
    href: "/roadmap",
    desc: "Skill gap breakdown and weekly milestone checklist tailored to your role.",
    icon: MapIcon,
  },
] as const;

const OVERVIEW_NAV_ITEMS: PublicNavItem[] = [
  { href: "#problem", label: "Problem", type: "anchor" },
  { href: "#solution", label: "Solution", type: "anchor" },
  { href: "#workflow", label: "Workflow", type: "anchor" },
  { href: "#features", label: "Features", type: "anchor" },
  { href: "#verification", label: "AI & Verification", type: "anchor" },
  { href: "#architecture", label: "Architecture", type: "anchor" },
  { href: "#impact", label: "Impact", type: "anchor" },
];

const OVERVIEW_SECTION_IDS = [
  "problem",
  "solution",
  "workflow",
  "features",
  "verification",
  "architecture",
  "impact",
];

export function ProjectOverviewPresentation() {
  const [selectedFeatureId, setSelectedFeatureId] = useState(
    CORE_FEATURES[0].id
  );

  const activeFeature =
    CORE_FEATURES.find((f) => f.id === selectedFeatureId) ?? CORE_FEATURES[0];
  const ActiveFeatureIcon = activeFeature.icon;

  return (
    <div className="min-h-screen bg-transparent text-[#F5F3EE]">
      <PublicHeader
        navItems={OVERVIEW_NAV_ITEMS}
        trackedSectionIds={OVERVIEW_SECTION_IDS}
        badgeLabel="Project Overview"
        secondaryAction={{ label: "Back to Home", href: "/" }}
        primaryAction={{
          label: "Explore CAPABL",
          href: "/auth",
          showArrow: true,
        }}
        breakpoint="xl"
        mobileToggleLabel="Toggle overview navigation"
        layoutIdPrefix="overview-nav"
      />

      <main>
        {/* SECTION 1: Hero Introduction */}
        <section className="relative -mt-16 overflow-hidden pt-16">
          <AmbientGradientBackground position="split" intensity="medium" />

          <div className="relative mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: MOTION_EASE.editorial }}
              className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end"
            >
              <div className="space-y-5 lg:col-span-8">
                <div className="inline-flex items-center gap-2 rounded-md border border-[#292929] bg-[#141414]/90 px-3 py-1.5 backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C6B99F]" />
                  <ShinyText
                    text="CAPABL | Project Overview • Turn Potential Into Proof."
                    color="#C6B99F"
                    shineColor="#F5F3EE"
                    speed={5}
                    trigger="loop"
                    delay={2.5}
                    className="font-mono text-[11px] uppercase tracking-[0.1em]"
                  />
                </div>

                <DisplayHeading as="h1" size="xl" className="text-[#F5F3EE]">
                  <span className="sr-only">
                    Your Skills Deserve More Than a Resume.
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-flex flex-wrap items-baseline gap-x-3.5 gap-y-1"
                  >
                    <BlurText
                      as="span"
                      text="Your Skills Deserve"
                      delay={28}
                      animateBy="words"
                      direction="top"
                      trigger="load"
                      className="inline-flex flex-wrap font-display"
                    />
                    <EditorialText tone="champagne" className="inline-block">
                      More Than a Resume.
                    </EditorialText>
                  </span>
                </DisplayHeading>

                <p className="type-body-lg max-w-3xl text-[#999999]">
                  CAPABL is an AI-powered Professional Digital Twin platform
                  that brings together a person&apos;s skills, projects,
                  experience, assessments, and coding performance to create a
                  continuously evolving, evidence-backed representation of their
                  professional capabilities.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/auth"
                    className={cn(buttonVariants({ variant: "default", size: "lg" }))}
                  >
                    <span>Launch Product Demo / Sign In</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                  </Link>
                  <a
                    href="#architecture"
                    className={cn(
                      buttonVariants({ variant: "champagne-outline", size: "lg" })
                    )}
                  >
                    <span>Inspect System Architecture</span>
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:col-span-4">
                <InteractiveCard padding="sm">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8E8C86]">
                    Data Model
                  </span>
                  <p className="mt-1.5 font-display text-xl font-semibold text-[#F5F3EE] tabular-nums">
                    <CountUp to={28} duration={0.6} suffix=" Models" />
                  </p>
                  <p className="mt-1 text-xs text-[#999999]">
                    Normalized PostgreSQL + Prisma schema
                  </p>
                </InteractiveCard>
                <InteractiveCard padding="sm" featured>
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#C6B99F]">
                    Question Bank
                  </span>
                  <p className="mt-1.5 font-display text-xl font-semibold text-[#C6B99F] tabular-nums">
                    <CountUp to={1420} duration={0.7} separator="," suffix=" Runnable" />
                  </p>
                  <p className="mt-1 text-xs text-[#999999]">
                    License-audited Easy &amp; Medium DSA suite
                  </p>
                </InteractiveCard>
                <InteractiveCard padding="sm">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8E8C86]">
                    AI Transparency
                  </span>
                  <p className="mt-1.5 font-display text-xl font-semibold text-[#F5F3EE]">
                    Honest Status
                  </p>
                  <p className="mt-1 text-xs text-[#999999]">
                    Explicit provenance; zero silent fake scores
                  </p>
                </InteractiveCard>
                <InteractiveCard padding="sm">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8E8C86]">
                    Judge Access
                  </span>
                  <p className="mt-1.5 font-display text-xl font-semibold text-[#91A58C]">
                    Private Sandbox
                  </p>
                  <p className="mt-1 text-xs text-[#999999]">
                    Isolated per-browser demo workspaces
                  </p>
                </InteractiveCard>
              </div>
            </motion.div>
          </div>
        </section>

        <SectionTransition tone="champagne" />

        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          {/* SECTION 2: The Problem (Sticky Split Storytelling Diagram) */}
          <section id="problem" className="scroll-mt-20 py-16 lg:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="space-y-4 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
                <EyebrowLabel>01 • Fragmented Identity</EyebrowLabel>
                <ScrollFloat
                  as="h2"
                  effect="float"
                  splitBy="words"
                  distance={18}
                  textClassName="type-h2 font-display font-semibold text-[#F5F3EE]"
                >
                  The Problem: Evidence Is Scattered Everywhere
                </ScrollFloat>
                <ScrollReveal
                  as="p"
                  mode="enter"
                  splitBy="words"
                  effect="fade"
                  enableBlur
                  blurStrength={2}
                  baseOpacity={0.28}
                  duration={0.5}
                  stagger={0.015}
                  textClassName="type-body font-sans font-normal text-[#999999]"
                >
                  When a student applies for an engineering role, their real work is spread across disconnected tools. Recruiters still see a one-page summary of claims, making it hard to separate surface keywords from practical engineering ability.
                </ScrollReveal>
                <ul className="space-y-2.5 pt-2 text-sm text-[#D8D4CC]">
                  <li className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A56B]" strokeWidth={1.6} />
                    <span>
                      Resumes list skills without proof of how code or systems were built.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A56B]" strokeWidth={1.6} />
                    <span>
                      Certificates show completion, not how someone handles debugging or trade-offs.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A56B]" strokeWidth={1.6} />
                    <span>
                      Evaluating GitHub activity, coding practice, and interview readiness requires checking separate platforms manually.
                    </span>
                  </li>
                </ul>
              </div>

              <Card variant="default" padding="lg" className="lg:col-span-7">
                <div className="flex items-center justify-between border-b border-[#292929] pb-4">
                  <span className="font-mono text-xs uppercase tracking-[0.08em] text-[#999999]">
                    Before CAPABL vs Unified Digital Twin
                  </span>
                  <Badge variant="code">7 Disconnected Signals</Badge>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {SCATTERED_PLATFORMS.map((source) => {
                    const Icon = source.icon;
                    return (
                      <div
                        key={source.label}
                        className="rounded-lg border border-dashed border-[#292929] bg-[#111111] p-3.5 transition-colors hover:border-[#3A3A3A]"
                      >
                        <Icon className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                        <p className="mt-2.5 text-xs font-medium text-[#F5F3EE]">
                          {source.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#8E8C86]">
                          {source.detail}
                        </p>
                      </div>
                    );
                  })}
                  <div className="flex flex-col justify-between rounded-lg border border-[#C6B99F]/40 bg-[#1D1D1D] p-3.5 shadow-[inset_0_1px_0_rgba(198,185,159,0.2)]">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#C6B99F]">
                      Consolidated
                    </span>
                    <div className="mt-2">
                      <p className="text-xs font-semibold text-[#F5F3EE]">
                        CAPABL Digital Twin
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#999999]">
                        Structured, provenance-tagged capability profile
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </section>

          <SectionTransition tone="hairline" />

          {/* SECTION 3: Our Solution */}
          <section id="solution" className="scroll-mt-20 py-16 lg:py-20">
            <div className="max-w-3xl space-y-3">
              <EyebrowLabel>02 • Our Solution</EyebrowLabel>
              <h2 className="type-h2 font-display font-semibold text-[#F5F3EE]">
                One Digital Twin.{" "}
                <EditorialText tone="champagne">
                  A Complete Picture of Your Potential.
                </EditorialText>
              </h2>
              <p className="text-sm leading-relaxed text-[#999999]">
                CAPABL collects relevant professional evidence, organizes it around
                six engineering domains, and separates unverified claims from
                practical proof. Merely connecting a GitHub account indicates
                technology familiarity and never substitutes for verified coding
                or assessment proficiency.
              </p>
            </div>

            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={MOTION_VIEWPORT}
              className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3"
            >
              {EVIDENCE_TIERS.map((card) => (
                <motion.div key={card.tier} variants={staggerItem}>
                  <InteractiveCard
                    padding="lg"
                    featured={card.tone === "champagne"}
                    className="flex h-full flex-col justify-between"
                  >
                    <div>
                      <Badge
                        variant={
                          card.tone === "sage"
                            ? "verified"
                            : card.tone === "champagne"
                              ? "champagne"
                              : "neutral"
                        }
                        className="font-mono uppercase"
                      >
                        {card.tier}
                      </Badge>
                      <h3 className="mt-4 font-display text-lg font-semibold text-[#F5F3EE]">
                        {card.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                        {card.detail}
                      </p>
                    </div>
                    <div className="mt-5 border-t border-[#292929] pt-3 font-mono text-[11px] text-[#8E8C86]">
                      Signal Weight:{" "}
                      <span className="text-[#F5F3EE]">{card.confidence}</span>
                    </div>
                  </InteractiveCard>
                </motion.div>
              ))}
            </motion.div>
          </section>

          <SectionTransition tone="hairline" />

          {/* SECTION 4: How CAPABL Works (End-to-End Flow Diagram) */}
          <section id="workflow" className="scroll-mt-20 py-16 lg:py-20">
            <div className="max-w-3xl space-y-3">
              <EyebrowLabel>03 • End-to-End Flow</EyebrowLabel>
              <h2 className="type-h2 font-display font-semibold text-[#F5F3EE]">
                <FoldText
                  text="How CAPABL Works"
                  foldStyle="paper"
                  splitBy="word"
                  hinge="top"
                  trigger="scroll"
                  duration={0.5}
                  stagger={0.04}
                  className="type-h2 font-display font-semibold text-[#F5F3EE]"
                />
              </h2>
              <p className="text-sm leading-relaxed text-[#999999]">
                A continuous feedback loop from initial onboarding to practical
                verification and personalized learning priorities.
              </p>
            </div>

            <div className="mt-8 space-y-6">
              {WORKFLOW_STAGES.map((stage) => (
                <Card key={stage.phase} variant="default" padding="md" className="sm:p-6">
                  <div className="flex items-center justify-between border-b border-[#292929] pb-3">
                    <span className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
                      {stage.phase}
                    </span>
                    <Badge variant="code">{stage.steps.length} Steps</Badge>
                  </div>

                  <div
                    className={cn(
                      "mt-4 grid grid-cols-1 gap-4 md:grid-cols-2",
                      stage.steps.length === 4
                        ? "xl:grid-cols-4"
                        : stage.steps.length === 3
                          ? "xl:grid-cols-3"
                          : "xl:grid-cols-2"
                    )}
                  >
                    {stage.steps.map((step, idx) => (
                      <div
                        key={step.num}
                        className="relative flex flex-col justify-between rounded-lg border border-[#292929] bg-[#111111] p-4 transition-colors hover:border-[#3A3A3A]"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-semibold text-[#C6B99F]">
                              STEP {step.num}
                            </span>
                            {idx < stage.steps.length - 1 && (
                              <ArrowRight className="hidden h-3.5 w-3.5 text-[#8E8C86] xl:block" />
                            )}
                          </div>
                          <h3 className="mt-2.5 font-display text-sm font-semibold text-[#F5F3EE]">
                            {step.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#999999]">
                            {step.desc}
                          </p>
                        </div>
                        <div className="mt-4 border-t border-[#292929] pt-2.5 font-mono text-[11px] text-[#8E8C86]">
                          Route: <span className="text-[#F5F3EE]">{step.route}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <SectionTransition tone="hairline" />

          {/* SECTION 5: Interactive Core Features Explorer */}
          <section id="features" className="scroll-mt-20 py-16 lg:py-20">
            <div className="max-w-3xl space-y-3">
              <EyebrowLabel>04 • Implemented Modules</EyebrowLabel>
              <ScrollFloat
                as="h2"
                effect="float"
                splitBy="words"
                distance={16}
                textClassName="type-h2 font-display font-semibold text-[#F5F3EE]"
              >
                Ten Connected Capabilities in Production Code
              </ScrollFloat>
              <p className="text-sm leading-relaxed text-[#999999]">
                Select any capability to inspect what it does, how it works under
                the hood, and a structural preview of its workspace interface.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                {CORE_FEATURES.map((feat) => {
                  const Icon = feat.icon;
                  const active = feat.id === activeFeature.id;
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      onClick={() => setSelectedFeatureId(feat.id)}
                      className={cn(
                        "relative flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors duration-150",
                        active
                          ? "border-[#C6B99F]/60 bg-[#1D1D1D] text-[#F5F3EE]"
                          : "border-[#292929] bg-[#171717] text-[#999999] hover:border-[#3A3A3A] hover:text-[#F5F3EE]"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active ? "text-[#C6B99F]" : "text-[#8E8C86]"
                          )}
                          strokeWidth={1.6}
                        />
                        <div>
                          <p className="font-display text-sm font-semibold">
                            {feat.name}
                          </p>
                          <p className="text-[11px] text-[#8E8C86]">{feat.tag}</p>
                        </div>
                      </div>
                      <ArrowRight
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 transition-transform",
                          active ? "translate-x-0.5 text-[#C6B99F]" : "text-[#8E8C86]"
                        )}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="lg:sticky lg:top-24 lg:col-span-7 lg:self-start">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeFeature.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.editorial }}
                  >
                    <InteractiveCard featured padding="lg" className="space-y-6">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#292929] pb-5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#C6B99F]/40 bg-[#1D1D1D] text-[#C6B99F]">
                            <ActiveFeatureIcon className="h-5 w-5" strokeWidth={1.6} />
                          </div>
                          <div>
                            <EyebrowLabel>{activeFeature.tag}</EyebrowLabel>
                            <h3 className="mt-0.5 font-display text-xl font-semibold text-[#F5F3EE]">
                              {activeFeature.name}
                            </h3>
                          </div>
                        </div>
                        <Link
                          href={activeFeature.route}
                          className={cn(
                            buttonVariants({ variant: "secondary", size: "sm" })
                          )}
                        >
                          <span>Open {activeFeature.route}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>

                      <div className="space-y-4 text-sm">
                        <div>
                          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                            What It Does
                          </p>
                          <p className="mt-1 leading-relaxed text-[#F5F3EE]">
                            {activeFeature.whatItDoes}
                          </p>
                        </div>
                        <div>
                          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                            How It Works
                          </p>
                          <p className="mt-1 leading-relaxed text-[#999999]">
                            {activeFeature.howItWorks}
                          </p>
                        </div>
                        <div>
                          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                            Value Provided
                          </p>
                          <p className="mt-1 leading-relaxed text-[#C6B99F]">
                            {activeFeature.valueProvided}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-lg border border-[#292929] bg-[#111111] p-4">
                        <div className="flex items-center justify-between border-b border-[#292929] pb-2.5">
                          <span className="font-display text-xs font-semibold text-[#F5F3EE]">
                            {activeFeature.previewTitle}
                          </span>
                          <Badge variant="code">{activeFeature.previewBadge}</Badge>
                        </div>
                        <div className="mt-3 space-y-2">
                          {activeFeature.previewItems.map((row) => (
                            <div
                              key={row.label}
                              className="flex items-center justify-between gap-2 rounded border border-[#292929] bg-[#171717] px-3 py-2 text-xs"
                            >
                              <div>
                                <p className="font-medium text-[#F5F3EE]">
                                  {row.label}
                                </p>
                                <p className="text-[11px] text-[#8E8C86]">
                                  {row.meta}
                                </p>
                              </div>
                              <Badge variant="champagne">{row.status}</Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    </InteractiveCard>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </section>

          <SectionTransition tone="hairline" />

          {/* SECTION 6 & 7: Digital Twin + AI Capabilities */}
          <section className="py-16 lg:py-20">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <Card variant="featured" padding="lg" className="space-y-4 lg:col-span-5">
                <EyebrowLabel>05 • Digital Twin Core</EyebrowLabel>
                <h2 className="font-display text-2xl font-semibold tracking-[-0.01em] text-[#F5F3EE]">
                  What Is a Professional Digital Twin?
                </h2>
                <p className="text-sm leading-relaxed text-[#999999]">
                  Unlike a static CV PDF, CAPABL&apos;s Digital Twin is a database-backed
                  model combining skill domains, target benchmarks, and linked
                  evidence records across time.
                </p>
                <div className="space-y-3 pt-2">
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="text-[#F5F3EE]">Verified Sandbox &amp; Rubric Proof</span>
                      <span className="font-mono text-[#91A58C]">Verified</span>
                    </div>
                    <ProgressBar value={88} tone="sage" className="mt-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="text-[#F5F3EE]">Resume &amp; Consented GitHub Signals</span>
                      <span className="font-mono text-[#C6B99F]">Inferred</span>
                    </div>
                    <ProgressBar value={65} tone="champagne" className="mt-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="text-[#F5F3EE]">Self-Declared Onboarding Skills</span>
                      <span className="font-mono text-[#8E8C86]">Baseline Only</span>
                    </div>
                    <ProgressBar value={35} tone="champagne" className="mt-2" />
                  </div>
                </div>
              </Card>

              <div className="space-y-5 lg:col-span-7">
                <EyebrowLabel>06 • AI-Powered Intelligence</EyebrowLabel>
                <h2 className="font-display text-2xl font-semibold tracking-[-0.01em] text-[#F5F3EE]">
                  Six Structured Gemini Capabilities With Honest Fallback
                </h2>
                <p className="text-sm leading-relaxed text-[#999999]">
                  Every AI capability uses structured JSON schemas and Zod runtime
                  validation with untrusted input sanitization. If the AI provider
                  is unavailable, CAPABL states unavailability cleanly instead of
                  substituting fabricated evaluations.
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {AI_CAPABILITIES.map((ai) => (
                    <Card key={ai.title} variant="default" padding="sm">
                      <h3 className="font-display text-sm font-semibold text-[#F5F3EE]">
                        {ai.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#999999]">
                        {ai.desc}
                      </p>
                      <p className="mt-2.5 truncate font-mono text-[11px] text-[#8E8C86]">
                        {ai.module}
                      </p>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <SectionTransition tone="hairline" />

          {/* SECTION 8 & SECTION 9: Skill Verification & Career Intelligence */}
          <section id="verification" className="scroll-mt-20 py-16 lg:py-20">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <InteractiveCard padding="lg" className="sm:p-8">
                <div className="flex items-center gap-2.5 text-[#91A58C]">
                  <ShieldCheck className="h-5 w-5" strokeWidth={1.6} />
                  <EyebrowLabel>07 • Skill Verification</EyebrowLabel>
                </div>
                <h2 className="mt-3 font-display text-2xl font-semibold text-[#F5F3EE]">
                  Claimed Skills vs. Demonstrated Skills
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                  Opening a problem or running sample checks never raises Twin
                  scores. Proficiency only upgrades on verified submission passes
                  and evaluated assessments across:
                </p>
                <ul className="mt-4 space-y-2.5 text-xs text-[#D8D4CC]">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#91A58C]" />
                    <span>Practical workplace scenarios graded against 3-criterion rubrics</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#91A58C]" />
                    <span>Adaptive 5-turn Aria technical interviews</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#91A58C]" />
                    <span>Algorithmic coding challenges with hidden verification cases</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#91A58C]" />
                    <span>Canonical 25-topic mastery and submission pass-rate tracking</span>
                  </li>
                </ul>
              </InteractiveCard>

              <InteractiveCard padding="lg" className="sm:p-8">
                <div className="flex items-center gap-2.5 text-[#C6B99F]">
                  <MapIcon className="h-5 w-5" strokeWidth={1.6} />
                  <EyebrowLabel>08 • Career Intelligence</EyebrowLabel>
                </div>
                <h2 className="mt-3 font-display text-2xl font-semibold text-[#F5F3EE]">
                  Actionable Gaps &amp; Personalized Progression
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                  CAPABL uses collected evidence and coding submission history to
                  surface priority skill gaps instead of generic checklists:
                </p>
                <ul className="mt-4 space-y-2.5 text-xs text-[#D8D4CC]">
                  <li className="flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 shrink-0 text-[#C6B99F]" />
                    <span>Compares Twin domain scores against role-readiness benchmarks</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 shrink-0 text-[#C6B99F]" />
                    <span>Detects weak DSA topics only when sufficient submission history exists</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 shrink-0 text-[#C6B99F]" />
                    <span>Schedules weekly Learning Plan milestones calibrated to available hours</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 shrink-0 text-[#C6B99F]" />
                    <span>Explains why every recommended coding problem or task was selected</span>
                  </li>
                </ul>
              </InteractiveCard>
            </div>
          </section>

          <SectionTransition tone="hairline" />

          {/* SECTION 10: Technology Architecture + Official Stack Marquee */}
          <section id="architecture" className="scroll-mt-20 py-16 lg:py-20">
            <div className="max-w-3xl space-y-3">
              <EyebrowLabel>09 • Verified System Architecture</EyebrowLabel>
              <h2 className="font-display text-2xl font-semibold tracking-[-0.01em] text-[#F5F3EE] sm:text-3xl">
                Technology Stack &amp; Security Boundaries
              </h2>
              <p className="text-sm leading-relaxed text-[#999999]">
                Audited directly against the repository codebase, database schema,
                API routes, and active runtime configuration.
              </p>
            </div>

            <div className="mt-6">
              <LogoLoop
                logos={STACK_LOGOS}
                speed={40}
                gap={14}
                pauseOnHover
                fadeOut
                fadeOutColor="#0B0B0B"
                ariaLabel="CAPABL production technology stack"
              />
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {ARCHITECTURE_LAYERS.map((group) => {
                const Icon = group.icon;
                return (
                  <Card key={group.layer} variant="default" padding="lg">
                    <div className="flex items-center gap-2.5 border-b border-[#292929] pb-4">
                      <Icon className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                      <h3 className="font-display text-base font-semibold text-[#F5F3EE]">
                        {group.layer}
                      </h3>
                    </div>
                    <ul className="mt-4 space-y-2.5 text-xs text-[#D8D4CC]">
                      {group.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C6B99F]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                );
              })}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card variant="default" padding="md" className="border-[#91A58C]/35">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#91A58C]">
                  <Database className="h-4 w-4" strokeWidth={1.6} />
                  <span>Verified Active in Current Environment</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#999999]">
                  PostgreSQL database (28 Prisma models + 1,420 runnable open
                  coding problems), Auth.js sessions, Google Gemini AI gateway,
                  GitHub OAuth integration, BackgroundJob tracking, and isolated
                  local development Node permission sandbox.
                </p>
              </Card>

              <Card variant="default" padding="md" className="border-[#C6A56B]/35">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#C6A56B]">
                  <Server className="h-4 w-4" strokeWidth={1.6} />
                  <span>External Production Infrastructure Not Yet Deployed</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#999999]">
                  The hardened container worker blueprint (
                  <code className="font-mono text-[#F5F3EE]">
                    docker/sandbox-runner/
                  </code>
                  ), distributed Redis rate limiter, encrypted token secret key,
                  and transactional email provider are implemented in code and fail
                  closed safely when unconfigured, pending live production hosting.
                </p>
              </Card>
            </div>
          </section>

          <SectionTransition tone="hairline" />

          {/* SECTION 11: Real-World Impact */}
          <section id="impact" className="scroll-mt-20 py-16 lg:py-20">
            <div className="max-w-3xl space-y-3">
              <EyebrowLabel>10 • Real-World Impact</EyebrowLabel>
              <h2 className="type-h2 font-display font-semibold text-[#F5F3EE]">
                Practical Value Across Students, Recruiters &amp; Institutions
              </h2>
              <p className="text-sm leading-relaxed text-[#999999]">
                CAPABL improves how technical evidence is organized and reviewed.
                AI-assisted assessments support growth and evaluation decisions,
                rather than replacing human judgment or guaranteeing placement.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              <InteractiveCard padding="lg">
                <GraduationCap className="h-5 w-5 text-[#C6B99F]" strokeWidth={1.6} />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#F5F3EE]">
                  For Students
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#999999]">
                  <li>• Stronger representation of practical engineering work</li>
                  <li>• Evidence-backed profiles beyond plain bullet points</li>
                  <li>• Clearer skill development and coding practice priorities</li>
                </ul>
              </InteractiveCard>

              <InteractiveCard padding="lg">
                <Briefcase className="h-5 w-5 text-[#C6B99F]" strokeWidth={1.6} />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#F5F3EE]">
                  For Recruiters
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#999999]">
                  <li>• Richer view of candidate projects, code, and assessments</li>
                  <li>• Structured evidence links alongside resume summaries</li>
                  <li>• Clear separation of claimed skills vs verified performance</li>
                </ul>
              </InteractiveCard>

              <InteractiveCard padding="lg">
                <Users className="h-5 w-5 text-[#C6B99F]" strokeWidth={1.6} />
                <h3 className="mt-4 font-display text-lg font-semibold text-[#F5F3EE]">
                  For Institutions
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#999999]">
                  <li>• Better visibility into practical skill progression</li>
                  <li>• Clearer tracking of demonstrated coding &amp; design outcomes</li>
                  <li>• Structured preparation aligned with industry roles</li>
                </ul>
              </InteractiveCard>
            </div>
          </section>

          <SectionTransition tone="hairline" />

          {/* SECTION 12: Differentiation */}
          <section className="py-16 lg:py-20">
            <div className="max-w-3xl space-y-3">
              <EyebrowLabel>11 • Differentiation</EyebrowLabel>
              <h2 className="type-h2 font-display font-semibold text-[#F5F3EE]">
                What Makes CAPABL{" "}
                <EditorialText tone="champagne">Different?</EditorialText>
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "Evidence-Backed Identity",
                  body: "Every Digital Twin skill traces back to resumes, synced projects, or verified assessment passes.",
                },
                {
                  title: "Multiple Sources Unified",
                  body: "Brings resumes, consented GitHub repositories, interviews, workplace scenarios, and DSA coding into one schema.",
                },
                {
                  title: "Practical Verification Focus",
                  body: "Uses sandboxed code tests, rubric evaluations, and multi-turn interviews rather than trusting self-reported keywords.",
                },
                {
                  title: "Continuously Evolving Twin",
                  body: "Scores and milestones recalculate cleanly when new verified evidence is completed.",
                },
                {
                  title: "Personalized Career Intelligence",
                  body: "Targets specific weak DSA topics and role skill gaps with plain-English explanations.",
                },
                {
                  title: "End-to-End Student Workflow",
                  body: "Connects evidence collection directly to skill testing, targeted practice, and weekly learning execution.",
                },
              ].map((diff) => (
                <Card key={diff.title} variant="default" padding="md">
                  <h3 className="font-display text-base font-semibold text-[#F5F3EE]">
                    {diff.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#999999]">
                    {diff.body}
                  </p>
                </Card>
              ))}
            </div>
          </section>

          {/* SECTION 13: Live Product Navigation */}
          <section className="border-t border-[#292929] py-16 lg:py-20">
            <Card variant="featured" padding="lg" className="sm:p-10">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl space-y-2">
                  <EyebrowLabel>12 • Live Workspace Modules</EyebrowLabel>
                  <BlurText
                    as="h2"
                    text="Explore the Product"
                    delay={30}
                    animateBy="words"
                    direction="top"
                    trigger="view"
                    className="type-h2 font-display text-[#F5F3EE]"
                  />
                  <p className="text-sm text-[#999999]">
                    Jump straight into any working CAPABL module below—or launch an
                    isolated Judge Demo workspace from the Sign In page.
                  </p>
                </div>
                <Link
                  href="/auth"
                  className={cn(buttonVariants({ variant: "default", size: "lg" }))}
                >
                  <Terminal className="h-4 w-4" strokeWidth={1.6} />
                  <span>Explore CAPABL</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {PRODUCT_DESTINATIONS.map((dest) => {
                  const Icon = dest.icon;
                  return (
                    <Link
                      key={dest.href}
                      href={dest.href}
                      className="group flex items-start justify-between gap-3 rounded-lg border border-[#292929] bg-[#111111] p-4 transition-colors hover:border-[#C6B99F]/60"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                          <span className="font-display text-sm font-semibold text-[#F5F3EE]">
                            {dest.name}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-[#999999]">
                          {dest.desc}
                        </p>
                      </div>
                      <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-[#8E8C86] transition-colors group-hover:text-[#C6B99F]" />
                    </Link>
                  );
                })}
              </div>
            </Card>
          </section>
        </div>
      </main>

      <footer className="border-t border-[#292929] bg-[#0B0B0B]/65 px-4 py-8 text-center text-xs text-[#8E8C86] backdrop-blur-sm">
        CAPABL — Turn Potential Into Proof. AI-assisted capability profiles are
        evidence summaries and do not replace formal accreditations.
      </footer>
    </div>
  );
}
