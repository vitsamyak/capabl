"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  FileText,
  Gauge,
  Map as MapIcon,
  Mic,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
  Zap,
} from "lucide-react";
import BlurText from "@/components/BlurText";
import FoldText from "@/components/FoldText";
import ScrollFloat from "@/components/ScrollFloat";
import ScrollReveal from "@/components/ScrollReveal";
import TextType from "@/components/TextType";
import CountUp from "@/components/CountUp";
import LogoLoop from "@/components/LogoLoop";
import ShinyText from "@/components/ShinyText";
import { AmbientGradientBackground } from "@/components/backgrounds/AmbientGradientBackground";
import { SectionTransition } from "@/components/backgrounds/SectionTransition";
import { BrandIcon } from "@/components/brand/BrandIcons";
import { CapablLogo } from "@/components/brand/CapablLogo";
import {
  DEFAULT_PUBLIC_NAV_ITEMS,
  PublicHeader,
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
  SectionTitle,
} from "@/components/ui/Typography";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_SPRING,
  MOTION_VIEWPORT,
} from "@/lib/motion/tokens";
import { staggerContainer, staggerItem } from "@/lib/motion/variants";
import { cn } from "@/lib/utils";

const HERO_SKILLS = [
  { name: "React & Next.js", detail: "18 Projects & Files", score: 94 },
  { name: "TypeScript", detail: "Strict Typed Modules", score: 89 },
  { name: "Python & FastAPI", detail: "Backend & AI Services", score: 91 },
  { name: "System Design", detail: "Scalable Architecture", score: 84 },
];

const HERO_TABS = [
  {
    id: "twin",
    label: "Core Twin",
    matchLabel: "91% Role Match",
    subtitle: "Sample Preview • Senior Full-Stack Engineer",
  },
  {
    id: "evidence",
    label: "Evidence Trail",
    matchLabel: "4 Live Sources",
    subtitle: "GitHub + Resume + Coding Arena + AI Interview",
  },
  {
    id: "gaps",
    label: "Growth Plan",
    matchLabel: "+9% Target Lift",
    subtitle: "Focused Milestones & Topic Practice",
  },
] as const;

const PROBLEM_CARDS = [
  {
    label: "01 / Static Resumes",
    title: "Claims Without Verification",
    text: "A traditional resume cannot fully demonstrate someone's actual engineering depth, code judgment, or debugging speed.",
  },
  {
    label: "02 / Unproven Keywords",
    title: "Certificates ≠ Practical Mastery",
    text: "Certificates and self-declared skill bars rarely prove practical problem-solving ability under real engineering constraints.",
  },
  {
    label: "03 / Scattered Signal",
    title: "Work Fragmented Across Tools",
    text: "A person's technical work, GitHub projects, achievements, assessments, and experience stay isolated across disconnected platforms.",
  },
  {
    label: "04 / Hiring Signal Gap",
    title: "Confidence Gap on Both Sides",
    text: "Students struggle to communicate their real capabilities, while recruiters need clearer proof of what a candidate can actually build.",
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Connect Your Evidence",
    body: "Upload your resume PDF/DOCX, connect GitHub with explicit OAuth consent, and log live projects or certifications.",
    icon: FileText,
    tag: "Ingestion",
  },
  {
    step: "02",
    title: "Prove Practical Ability",
    body: "Solve real coding challenges, complete workplace triage simulations, and respond to adaptive AI technical interviews.",
    icon: CheckCircle2,
    tag: "Verification",
  },
  {
    step: "03",
    title: "Build Your Digital Twin",
    body: "Synthesize verified scores across 6 engineering domains with every skill linked directly to underlying proof.",
    icon: BrainCircuit,
    tag: "Synthesis",
  },
  {
    step: "04",
    title: "Execute Your Growth Plan",
    body: "Compare proficiency against target role benchmarks and practice weak topics with personalized problem recommendations.",
    icon: Gauge,
    tag: "Progression",
  },
] as const;

const ECOSYSTEM_LOGOS = [
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="github" size={16} tone="champagne" />
        GitHub
      </span>
    ),
    title: "GitHub",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="typescript" size={16} tone="champagne" />
        TypeScript
      </span>
    ),
    title: "TypeScript",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="python" size={16} tone="champagne" />
        Python
      </span>
    ),
    title: "Python",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="go" size={16} tone="champagne" />
        Go
      </span>
    ),
    title: "Go",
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
        Prisma
      </span>
    ),
    title: "Prisma",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="gemini" size={16} tone="champagne" />
        Gemini AI
      </span>
    ),
    title: "Gemini AI",
  },
  {
    node: (
      <span className="inline-flex items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-3.5 py-2 text-xs font-medium text-[#F5F3EE]">
        <BrandIcon name="docker" size={16} tone="champagne" />
        Isolated Sandbox
      </span>
    ),
    title: "Docker",
  },
];

const TRACKED_SECTION_IDS = ["problem", "how-it-works", "features"];

export function LandingHero() {
  const [heroTab, setHeroTab] =
    useState<(typeof HERO_TABS)[number]["id"]>("twin");

  const currentHeroMeta =
    HERO_TABS.find((t) => t.id === heroTab) ?? HERO_TABS[0];

  return (
    <div className="min-h-screen bg-transparent text-[#F5F3EE]">
      <PublicHeader
        navItems={DEFAULT_PUBLIC_NAV_ITEMS}
        trackedSectionIds={TRACKED_SECTION_IDS}
        secondaryAction={{ label: "Sign In", href: "/auth" }}
        primaryAction={{ label: "Get Started", href: "/auth?tab=register" }}
        layoutIdPrefix="landing-nav"
        mobileNavId="landing-mobile-nav"
      />

      {/* HERO SECTION */}
      <section id="product" className="relative -mt-16 overflow-hidden pt-16">
        <AmbientGradientBackground position="split" intensity="medium" />

        <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: MOTION_EASE.editorial }}
            className="space-y-6 lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-md border border-[#292929] bg-[#141414]/90 px-3 py-1.5 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C6B99F]" />
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#999999]">
                Proof-Based Skill Verification
              </span>
            </div>

            <div className="space-y-3">
              <ShinyText
                text="TURN POTENTIAL INTO PROOF."
                color="#C6B99F"
                shineColor="#F5F3EE"
                speed={4.5}
                trigger="loop"
                delay={2}
                className="font-display text-xs font-semibold uppercase tracking-[0.14em]"
              />
              <DisplayHeading as="h1" size="xl" className="text-[#F5F3EE]">
                <span className="sr-only">
                  Meet Your Professional Digital Twin.
                </span>
                <span
                  aria-hidden="true"
                  className="inline-flex flex-wrap items-baseline gap-x-3.5 gap-y-1"
                >
                  <BlurText
                    as="span"
                    text="Meet Your Professional"
                    delay={32}
                    animateBy="words"
                    direction="top"
                    trigger="load"
                    className="inline-flex flex-wrap font-display"
                  />
                  <EditorialText tone="champagne" className="inline-block">
                    Digital Twin.
                  </EditorialText>
                </span>
              </DisplayHeading>
              <div className="min-h-[1.75rem] pt-1">
                <TextType
                  text={[
                    "Turn Potential Into Proof.",
                    "Build Your Professional Digital Twin.",
                    "Make Your Skills Verifiable.",
                    "Understand Your Career Readiness.",
                  ]}
                  as="div"
                  typingSpeed={42}
                  pauseDuration={2200}
                  deletingSpeed={24}
                  typeEffect="blur"
                  showCursor
                  cursorCharacter="|"
                  cursorColor="#C6B99F"
                  startOnVisible
                  loop
                  className="font-mono text-xs tracking-[0.04em] text-[#C6B99F] sm:text-sm"
                />
              </div>
            </div>

            <p className="type-body-lg max-w-xl text-[#999999]">
              Replace static resume claims with verifiable engineering proof.
              CAPABL unifies GitHub repositories, practical coding challenges,
              workplace simulations, and AI technical interviews into one clear
              skill profile.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/auth?tab=register"
                className={cn(buttonVariants({ variant: "default", size: "lg" }))}
              >
                <span>Build Your Digital Twin</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
              </Link>
              <Link
                href="/about-project"
                className={cn(
                  buttonVariants({ variant: "champagne-outline", size: "lg" })
                )}
              >
                <PlayCircle className="h-4 w-4" strokeWidth={1.6} />
                <span>Project Overview</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-[#8E8C86]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#91A58C]" strokeWidth={1.6} />
                Backed by Real Artifacts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                Isolated Sandbox Grading
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                1,420+ Coding Problems
              </span>
            </div>
          </motion.div>

          {/* Hero Right: Interactive Digital Twin Preview */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: MOTION_EASE.editorial }}
            className="lg:col-span-6"
          >
            <InteractiveCard featured padding="lg" className="shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292929] pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#C6B99F]/30 bg-[#1D1D1D] text-[#C6B99F]">
                    <BrainCircuit className="h-5 w-5" strokeWidth={1.6} />
                  </div>
                  <div>
                    <p className="font-display text-sm font-semibold text-[#F5F3EE]">
                      Interactive Digital Twin Preview
                    </p>
                    <p className="text-xs text-[#8E8C86]">
                      {currentHeroMeta.subtitle}
                    </p>
                  </div>
                </div>
                <Badge variant="champagne" dot>
                  {currentHeroMeta.matchLabel}
                </Badge>
              </div>

              {/* Interactive Segmented Switch */}
              <div
                role="tablist"
                aria-label="Digital Twin preview views"
                className="mt-4 grid grid-cols-3 rounded-lg border border-[#292929] bg-[#111111] p-1"
              >
                {HERO_TABS.map((tab) => {
                  const active = heroTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setHeroTab(tab.id)}
                      className={cn(
                        "relative rounded-md py-1.5 text-xs font-medium transition-colors",
                        active ? "text-[#0B0B0B]" : "text-[#999999] hover:text-[#F5F3EE]"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-hero-tab-pill"
                          transition={MOTION_SPRING.indicator}
                          className="absolute inset-0 rounded-md bg-[#C6B99F]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                {heroTab === "twin" && (
                  <motion.div
                    key="twin"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.editorial }}
                    className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    {HERO_SKILLS.map((item) => (
                      <div
                        key={item.name}
                        className="rounded-lg border border-[#292929] bg-[#1D1D1D] p-4"
                      >
                        <div className="flex items-center justify-between text-sm font-medium text-[#F5F3EE]">
                          <span>{item.name}</span>
                          <span className="font-mono text-xs text-[#C6B99F] tabular-nums">
                            <CountUp to={item.score} duration={0.6} suffix="%" />
                          </span>
                        </div>
                        <ProgressBar
                          value={item.score}
                          tone="champagne"
                          className="mt-2.5"
                        />
                        <p className="mt-2 text-xs text-[#8E8C86]">{item.detail}</p>
                      </div>
                    ))}
                  </motion.div>
                )}

                {heroTab === "evidence" && (
                  <motion.div
                    key="evidence"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.editorial }}
                    className="mt-4 space-y-2.5"
                  >
                    {[
                      {
                        source: "GitHub Repositories",
                        detail: "18 repositories • TypeScript, Python & Go signals",
                        badge: "Consented Sync",
                        tone: "verified" as const,
                      },
                      {
                        source: "Coding Arena Solutions",
                        detail: "Passed 14/14 hidden tests • Graph & DP mastery",
                        badge: "Sandbox Verified",
                        tone: "verified" as const,
                      },
                      {
                        source: "AI Interview with Aria",
                        detail: "System design trade-offs & live debugging turns",
                        badge: "90/100 Rubric",
                        tone: "champagne" as const,
                      },
                    ].map((row) => (
                      <div
                        key={row.source}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[#292929] bg-[#1D1D1D] px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#F5F3EE]">
                            {row.source}
                          </p>
                          <p className="text-xs text-[#8E8C86]">{row.detail}</p>
                        </div>
                        <Badge variant={row.tone}>{row.badge}</Badge>
                      </div>
                    ))}
                  </motion.div>
                )}

                {heroTab === "gaps" && (
                  <motion.div
                    key="gaps"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.editorial }}
                    className="mt-4 space-y-3"
                  >
                    <div className="rounded-lg border border-[#292929] bg-[#1D1D1D] p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#F5F3EE]">
                          Priority Gap: Distributed Caching &amp; Trees
                        </span>
                        <Badge variant="warning">Targeted Practice</Badge>
                      </div>
                      <p className="mt-1.5 text-xs text-[#999999]">
                        Recommended next step: Complete 3 Medium Dynamic
                        Programming challenges + 1 Incident Triage simulation.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg border border-[#292929] bg-[#111111] p-3.5">
                        <span className="text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                          Current Readiness
                        </span>
                        <p className="mt-1 font-display text-xl font-semibold text-[#F5F3EE] tabular-nums">
                          82%
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#292929] bg-[#111111] p-3.5">
                        <span className="text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                          Est. Target Pace
                        </span>
                        <p className="mt-1 font-display text-xl font-semibold text-[#C6B99F] tabular-nums">
                          3 Weeks
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </InteractiveCard>
          </motion.div>
        </div>
      </section>

      <SectionTransition tone="champagne" />

      {/* SECTION 1: THE PROBLEM WE'RE SOLVING */}
      <section
        id="problem"
        className="mx-auto max-w-[1440px] scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-5 lg:col-span-5">
            <EyebrowLabel>01 • Why CAPABL Exists</EyebrowLabel>
            <ScrollFloat
              as="h2"
              effect="float"
              splitBy="words"
              direction="up"
              distance={20}
              stagger={0.03}
              textClassName="type-display-lg font-display font-semibold tracking-[-0.012em] text-[#F5F3EE]"
            >
              The Problem We&apos;re Solving
            </ScrollFloat>
            <ScrollReveal
              as="p"
              mode="enter"
              splitBy="words"
              effect="fade"
              enableBlur
              blurStrength={2}
              baseOpacity={0.28}
              duration={0.55}
              stagger={0.02}
              textClassName="type-body font-sans font-normal text-[#999999]"
            >
              Hiring and career progression still rely on static bullet points even though real engineering proof lives across codebases, live debugging, and problem solving.
            </ScrollReveal>
            <Card variant="featured" padding="md">
              <EyebrowLabel>The CAPABL Thesis</EyebrowLabel>
              <p className="mt-2 font-display text-base font-medium leading-relaxed text-[#F5F3EE]">
                CAPABL transforms scattered career evidence into a continuously
                evolving, evidence-backed Professional Digital Twin.
              </p>
              <div className="mt-4">
                <Link
                  href="/about-project"
                  className={cn(
                    buttonVariants({ variant: "default", size: "default" })
                  )}
                >
                  <span>Explore How CAPABL Works</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                </Link>
              </div>
            </Card>
          </div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7"
          >
            {PROBLEM_CARDS.map((item) => (
              <motion.div key={item.label} variants={staggerItem}>
                <InteractiveCard padding="md" className="flex h-full flex-col justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#C6B99F]">
                    {item.label}
                  </span>
                  <div className="mt-3 space-y-1.5">
                    <h3 className="font-display text-base font-semibold text-[#F5F3EE]">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#999999]">
                      {item.text}
                    </p>
                  </div>
                </InteractiveCard>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <SectionTransition tone="hairline" />

      {/* SECTION 2: INTRODUCING CAPABL */}
      <section className="relative mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl space-y-3 text-center">
          <EyebrowLabel>02 • Introducing CAPABL</EyebrowLabel>
          <SectionTitle as="h2" className="type-display-lg">
            From Scattered Artifacts to{" "}
            <EditorialText tone="champagne">Traceable Proof</EditorialText>
          </SectionTitle>
          <p className="text-sm leading-relaxed text-[#999999]">
            Built around real engineering artifacts and structured developer
            workflows—combining document intelligence, OAuth repository metrics,
            isolated sandbox grading, and conversational technical interviews.
          </p>
        </div>

        <div className="mt-8">
          <LogoLoop
            logos={ECOSYSTEM_LOGOS}
            speed={42}
            gap={16}
            pauseOnHover
            fadeOut
            fadeOutColor="#0B0B0B"
            ariaLabel="Technologies and sources integrated in CAPABL"
          />
        </div>
      </section>

      <SectionTransition tone="hairline" />

      {/* SECTION 3: HOW CAPABL WORKS */}
      <section
        id="how-it-works"
        className="mx-auto max-w-[1440px] scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="max-w-2xl space-y-2">
          <EyebrowLabel>03 • How CAPABL Works</EyebrowLabel>
          <h2 className="type-display-lg text-[#F5F3EE]">
            <FoldText
              text="Four Steps From Claim to Capability"
              foldStyle="paper"
              splitBy="word"
              hinge="top"
              trigger="scroll"
              duration={0.55}
              stagger={0.04}
              className="type-display-lg font-display font-semibold text-[#F5F3EE]"
            />
          </h2>
          <p className="type-body text-[#999999]">
            Every evaluation feeds directly back into your Digital Twin and
            recalculates role readiness and next-step practice priorities.
          </p>
        </div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT}
          className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <motion.div key={item.step} variants={staggerItem}>
                <InteractiveCard padding="lg" className="flex h-full flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                        <Icon className="h-4 w-4" strokeWidth={1.6} />
                      </div>
                      <Badge variant="code">{item.step} • {item.tag}</Badge>
                    </div>
                    <h3 className="mt-5 font-display text-base font-semibold text-[#F5F3EE]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                      {item.body}
                    </p>
                  </div>
                </InteractiveCard>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      <SectionTransition tone="hairline" />

      {/* SECTION 4 & 5: PROFESSIONAL DIGITAL TWIN + AI-POWERED INTELLIGENCE */}
      <section
        id="features"
        className="mx-auto max-w-[1440px] scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 4. Professional Digital Twin */}
          <Card variant="featured" padding="lg" className="lg:col-span-6">
            <div className="flex items-center justify-between">
              <EyebrowLabel>04 • Professional Digital Twin</EyebrowLabel>
              <Badge variant="champagne">Live Provenance</Badge>
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.01em] text-[#F5F3EE]">
              Every Skill Linked to Real Evidence
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#999999]">
              Your Twin tracks 6 core engineering domains—distinguishing
              self-reported claims from artifact-supported capabilities and
              sandbox-verified performance.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { domain: "Frontend & UI", score: 92, label: "Tested & Verified" },
                { domain: "Backend & APIs", score: 88, label: "Tested & Verified" },
                { domain: "Algorithms & DSA", score: 84, label: "Sandbox Graded" },
                { domain: "System Design", score: 81, label: "Interview Graded" },
              ].map((d) => (
                <div
                  key={d.domain}
                  className="rounded-lg border border-[#292929] bg-[#111111] p-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F5F3EE]">{d.domain}</span>
                    <span className="font-mono text-[#C6B99F] tabular-nums">
                      {d.score}%
                    </span>
                  </div>
                  <ProgressBar value={d.score} tone="sage" className="mt-2" />
                  <p className="mt-1.5 text-[11px] text-[#8E8C86]">{d.label}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* 5. AI-Powered Intelligence */}
          <Card variant="default" padding="lg" className="lg:col-span-6">
            <div className="flex items-center justify-between">
              <EyebrowLabel>05 • AI-Powered Intelligence</EyebrowLabel>
              <Badge variant="neutral">Aria + Gemini</Badge>
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.01em] text-[#F5F3EE]">
              Structured Extraction &amp; Adaptive Interviews
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#999999]">
              Gemini extracts structured skills from untrusted resume and repo
              inputs safely, while Aria conducts multi-turn technical interviews
              with follow-up probing.
            </p>

            <div className="mt-6 space-y-3">
              <div className="rounded-lg border border-[#292929] bg-[#111111] p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[#C6B99F]">
                  <Mic className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>Aria • Adaptive Follow-up Question</span>
                </div>
                <p className="mt-2 text-sm text-[#F5F3EE]">
                  &ldquo;You used Redis streams in your metrics pipeline—how did
                  you handle backpressure if consumer workers stalled?&rdquo;
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2.5 text-center">
                {[
                  { label: "Technical Accuracy", val: "90%" },
                  { label: "Communication", val: "88%" },
                  { label: "Problem Solving", val: "92%" },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-lg border border-[#292929] bg-[#1D1D1D] p-3"
                  >
                    <p className="font-mono text-base font-semibold text-[#C6B99F] tabular-nums">
                      {metric.val}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8E8C86]">
                      {metric.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        {/* SECTION 6, 7 & 8: SKILL VERIFICATION, CODING ARENA, CAREER INTELLIGENCE */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* 6. Skill Verification */}
          <InteractiveCard padding="lg" className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <ClipboardCheck className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <Badge variant="verified">06 • Verification</Badge>
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold text-[#F5F3EE]">
                Workplace Skill Verification
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                Complete architectural incident triage and engineering trade-off
                scenarios evaluated against transparent rubrics—or generate
                custom practice simulations.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-[#292929] pt-4">
              <Badge variant="verified" dot>Tested &amp; Verified</Badge>
              <Badge variant="champagne" dot>Supported by Work</Badge>
              <Badge variant="neutral">Self-Reported</Badge>
            </div>
          </InteractiveCard>

          {/* 7. Coding Arena */}
          <InteractiveCard padding="lg" className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <Code2 className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <Badge variant="code">07 • Coding Arena</Badge>
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold text-[#F5F3EE]">
                Personalized Coding Arena
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                Practice across 1,420 verified Easy &amp; Medium algorithmic
                problems in an isolated Monaco IDE workspace with personalized
                recommendations and visible + hidden test suites.
              </p>
            </div>
            <div className="mt-5 flex items-center gap-3 border-t border-[#292929] pt-4 text-xs text-[#999999]">
              <BrandIcon name="typescript" size={15} tone="champagne" />
              <BrandIcon name="python" size={15} tone="champagne" />
              <BrandIcon name="go" size={15} tone="champagne" />
              <span className="font-mono text-[11px] text-[#8E8C86]">
                Multi-language Sandbox
              </span>
            </div>
          </InteractiveCard>

          {/* 8. Career Intelligence */}
          <InteractiveCard padding="lg" className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <TrendingUp className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <Badge variant="champagne">08 • Career Plan</Badge>
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold text-[#F5F3EE]">
                Career Intelligence &amp; Roadmap
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                Track score trajectories, inspect P75 role benchmarks, filter
                missing vs acquired skill gaps, and advance through weekly
                roadmap milestones automatically synced with your Twin.
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-[#292929] pt-4 text-xs text-[#999999]">
              <span className="inline-flex items-center gap-1.5">
                <MapIcon className="h-3.5 w-3.5 text-[#C6B99F]" strokeWidth={1.6} />
                Dynamic Milestones
              </span>
              <span className="font-mono text-[11px] text-[#C6B99F]">
                P75 Benchmarks
              </span>
            </div>
          </InteractiveCard>
        </div>
      </section>

      <SectionTransition tone="hairline" />

      {/* LIVE SAMPLE PROFILE PREVIEW */}
      <section
        id="preview"
        className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <EyebrowLabel>Public Shareable Profile</EyebrowLabel>
          <ScrollFloat
            as="h2"
            effect="float"
            splitBy="words"
            distance={16}
            containerClassName="mt-2 flex justify-center"
            textClassName="type-h2 font-display font-semibold text-[#F5F3EE]"
          >
            Your Proof-Backed Skill Profile
          </ScrollFloat>
          <p className="type-body-sm mt-2 text-[#999999]">
            Share a privacy-safe Digital Twin link (`/twin/handle`) with hiring
            teams while keeping raw resume files and private account data hidden.
          </p>
        </div>

        <Card variant="default" padding="lg" className="mx-auto mt-8 max-w-4xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#292929] pb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] font-display font-semibold text-[#C6B99F]">
                E
              </div>
              <div>
                <div className="flex items-center gap-2 font-display font-semibold text-[#F5F3EE]">
                  <span>Sample Engineer</span>
                  <CheckCircle2 className="h-4 w-4 text-[#91A58C]" strokeWidth={1.6} />
                </div>
                <p className="text-xs text-[#999999]">
                  Full-Stack &amp; Backend Systems Engineer
                </p>
              </div>
            </div>
            <Badge variant="champagne" size="md" className="font-mono tabular-nums">
              Twin Score: 92 / 100
            </Badge>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <EyebrowLabel tone="muted">Skills Supported by Work</EyebrowLabel>
              {HERO_SKILLS.map((skill) => (
                <div key={skill.name}>
                  <div className="flex justify-between text-xs font-medium text-[#F5F3EE]">
                    <span>{skill.name}</span>
                    <span className="font-mono tabular-nums text-[#C6B99F]">
                      {skill.score}%
                    </span>
                  </div>
                  <ProgressBar
                    value={skill.score}
                    tone="champagne"
                    className="mt-1.5"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <EyebrowLabel tone="muted">Verified Projects</EyebrowLabel>
              <div className="flex items-center justify-between rounded-lg border border-[#292929] bg-[#1D1D1D] p-4">
                <div>
                  <p className="text-sm font-medium text-[#F5F3EE]">
                    Live Metrics Service
                  </p>
                  <p className="text-xs text-[#999999]">
                    Node.js, Redis streams, high availability
                  </p>
                </div>
                <Badge variant="verified">Tested</Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#292929] bg-[#1D1D1D] p-4">
                <div>
                  <p className="text-sm font-medium text-[#F5F3EE]">
                    Code Review CLI Tool
                  </p>
                  <p className="text-xs text-[#999999]">
                    Python code checker &amp; AI review pipeline
                  </p>
                </div>
                <Badge variant="verified">Tested</Badge>
              </div>
            </div>
          </div>

          <p className="mt-6 border-t border-[#292929] pt-4 text-center text-xs text-[#8E8C86]">
            Sample preview only. CAPABL scores are AI-assisted evaluations based
            on your work—not formal degrees or official accreditations.
          </p>
        </Card>
      </section>

      {/* SECTION 9: FINAL CTA */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8">
        <Card
          variant="featured"
          padding="lg"
          className="relative mx-auto max-w-4xl overflow-hidden px-6 py-12 text-center"
        >
          <AmbientGradientBackground position="center" intensity="medium" />
          <div className="relative z-10">
            <EyebrowLabel>09 • Get Started</EyebrowLabel>
            <BlurText
              as="h2"
              text="Ready to Prove What You Can Build?"
              delay={35}
              animateBy="words"
              direction="top"
              trigger="view"
              className="type-display-lg mt-2 justify-center font-display text-[#F5F3EE]"
            />
            <p className="type-body-sm mx-auto mt-3 max-w-lg text-[#999999]">
              Create your CAPABL Digital Twin in minutes and turn{" "}
              <EditorialText tone="champagne" italic>
                potential into proof
              </EditorialText>
              .
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/auth?tab=register"
                className={cn(buttonVariants({ variant: "default", size: "lg" }))}
              >
                <span>Build Your Digital Twin</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
              </Link>
              <Link
                href="/auth"
                className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}
              >
                <Sparkles className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                <span>Try Judge Demo</span>
              </Link>
            </div>
          </div>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#292929] bg-[#0B0B0B]/65 backdrop-blur-sm">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 py-12 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <CapablLogo variant="compact" size="sm" />
            <p className="mt-3 text-xs leading-relaxed text-[#8E8C86]">
              Turn Potential Into Proof. Evidence-backed Professional Digital
              Twin platform for modern engineers.
            </p>
          </div>
          <div className="flex flex-col space-y-2 text-xs text-[#999999]">
            <p className="font-medium text-[#F5F3EE]">Product</p>
            <Link href="/about-project" className="text-[#C6B99F] hover:text-[#F5F3EE]">
              Project Overview
            </Link>
            <a href="#problem" className="hover:text-[#F5F3EE]">
              The Problem We&apos;re Solving
            </a>
            <a href="#how-it-works" className="hover:text-[#F5F3EE]">
              How It Works
            </a>
            <a href="#features" className="hover:text-[#F5F3EE]">
              Features
            </a>
          </div>
          <div className="flex flex-col space-y-2 text-xs text-[#999999]">
            <p className="font-medium text-[#F5F3EE]">Platform</p>
            <Link href="/auth" className="hover:text-[#F5F3EE]">
              Coding Arena
            </Link>
            <Link href="/auth" className="hover:text-[#F5F3EE]">
              AI Interview Practice
            </Link>
            <Link href="/auth" className="hover:text-[#F5F3EE]">
              Learning Plan
            </Link>
          </div>
          <div className="space-y-2 text-xs text-[#999999]">
            <p className="font-medium text-[#F5F3EE]">Trust &amp; Safety</p>
            <p>Private resumes &amp; encrypted tokens</p>
            <p>AI scores are not formal degrees</p>
            <p className="text-[#8E8C86]">© {new Date().getFullYear()} CAPABL</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
