"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  CheckCircle2,
  Code2,
  FileText,
  Gauge,
  Map as MapIcon,
  Menu,
  Mic,
  PlayCircle,
  ShieldCheck,
  X,
  Zap,
} from "lucide-react";
import BlurText from "@/components/BlurText";
import { buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Upload Your Evidence",
    body: "Connect GitHub repositories, resumes, technical papers, and live project deployments in seconds.",
    icon: FileText,
  },
  {
    step: "02",
    title: "Verify Your Skills",
    body: "Complete adaptive coding arenas and AI-led technical interviews that probe real problem solving.",
    icon: CheckCircle2,
  },
  {
    step: "03",
    title: "Build Your Digital Twin",
    body: "Synthesize your verified competencies into a dynamic, shareable Capabl Digital Twin profile.",
    icon: BrainCircuit,
  },
  {
    step: "04",
    title: "Discover Career Readiness",
    body: "Benchmark against industry roles and unlock tailored roadmaps to close priority skill gaps.",
    icon: Gauge,
  },
];

const HERO_SKILLS = [
  { name: "React & Next.js", detail: "18 Verified Artifacts", score: 94 },
  { name: "TypeScript", detail: "Type-Safe Architecture", score: 89 },
  { name: "Python & FastAPI", detail: "ML & Backend Systems", score: 91 },
  { name: "System Design", detail: "Distributed Scale", score: 84 },
];

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function LandingHero() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3EE]">
      {/* Fixed Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#292929] bg-[#0B0B0B]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#292929] bg-[#171717] font-display text-sm font-semibold text-[#C6B99F]">
              C
            </div>
            <span className="font-display text-lg font-semibold tracking-tight text-[#F5F3EE]">
              CAPABL
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-[#999999] md:flex">
            <a href="#product" className="hover:text-[#F5F3EE] transition-colors">
              Product
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#F5F3EE] transition-colors"
            >
              How It Works
            </a>
            <a href="#features" className="hover:text-[#F5F3EE] transition-colors">
              Features
            </a>
            <a href="#preview" className="hover:text-[#F5F3EE] transition-colors">
              Live Preview
            </a>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Link
              href="/auth"
              className={cn(buttonVariants({ variant: "ghost", size: "default" }))}
            >
              Sign In
            </Link>
            <Link
              href="/auth?tab=register"
              className={cn(buttonVariants({ variant: "default", size: "default" }))}
            >
              Get Started
            </Link>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-md border border-[#292929] bg-[#171717] p-2 text-[#F5F3EE] md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" strokeWidth={1.6} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.6} />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#292929] bg-[#111111] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm text-[#999999]">
              <a href="#product" onClick={() => setMobileMenuOpen(false)}>
                Product
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
                How It Works
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)}>
                Features
              </a>
              <a href="#preview" onClick={() => setMobileMenuOpen(false)}>
                Live Preview
              </a>
              <div className="mt-2 flex items-center gap-3 border-t border-[#292929] pt-3">
                <Link
                  href="/auth"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" })
                  )}
                >
                  Sign In
                </Link>
                <Link
                  href="/auth?tab=register"
                  className={cn(
                    buttonVariants({ variant: "default", size: "sm" })
                  )}
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section
        id="product"
        className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24"
      >
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
          className="space-y-6 lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-md border border-[#292929] bg-[#171717] px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#999999]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C6B99F]" />
            Evidence-Backed Skill Verification
          </div>

          <div className="space-y-2.5">
            <p className="font-display text-xs font-medium uppercase tracking-[0.14em] text-[#C6B99F]">
              Turn Potential Into Proof.
            </p>
            <h1 className="font-display text-[30px] font-semibold leading-[38px] tracking-[-0.025em] text-[#F5F3EE] sm:text-[44px] sm:leading-[52px]">
              <BlurText
                text="Meet Your Professional Digital Twin."
                delay={35}
                animateBy="words"
                direction="top"
                trigger="load"
                className="font-display"
              />
            </h1>
          </div>

          <p className="max-w-xl text-base leading-relaxed text-[#999999]">
            Replace self-reported claims with artifact-linked proof. Capabl
            synthesizes live repositories, practical coding assessments, and
            structured technical interviews into one authoritative capability
            record.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/auth?tab=register"
              className={cn(buttonVariants({ variant: "default", size: "lg" }))}
            >
              <span>Build Your Digital Twin</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
            </Link>
            <a
              href="#how-it-works"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
            >
              <PlayCircle
                className="h-4 w-4 text-[#C6B99F]"
                strokeWidth={1.6}
              />
              <span>Explore Platform</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-[#707070]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck
                className="h-4 w-4 text-[#91A58C]"
                strokeWidth={1.5}
              />
              Artifact-Linked Evidence
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.5} />
              Sandboxed Code Evaluation
            </span>
          </div>
        </motion.div>

        {/* Hero Right: Quiet Digital Twin Preview */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: EDITORIAL_EASE }}
          className="lg:col-span-6"
        >
          <div className="rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-7">
            <div className="flex items-center justify-between border-b border-[#292929] pb-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <BrainCircuit className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="font-display text-sm font-semibold text-[#F5F3EE]">
                    Digital Twin Core
                  </p>
                  <p className="text-xs text-[#707070]">
                    Benchmark Alignment Overview
                  </p>
                </div>
              </div>
              <span className="rounded-md border border-[#292929] bg-[#1D1D1D] px-2.5 py-1 text-xs font-medium text-[#C6B99F] tabular-nums">
                91% Match
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {HERO_SKILLS.map((item) => (
                <div
                  key={item.name}
                  className="rounded-md border border-[#292929] bg-[#1D1D1D] p-4"
                >
                  <div className="flex items-center justify-between text-sm font-medium text-[#F5F3EE]">
                    <span>{item.name}</span>
                    <span className="text-xs text-[#C6B99F] tabular-nums">
                      {item.score}%
                    </span>
                  </div>
                  <ProgressBar
                    value={item.score}
                    tone="champagne"
                    className="mt-2.5"
                  />
                  <p className="mt-2 text-xs text-[#707070]">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Workflow 01-04 */}
      <section
        id="how-it-works"
        className="mx-auto max-w-[1440px] border-t border-[#292929]/70 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl space-y-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#707070]">
            Workflow
          </span>
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#F5F3EE] sm:text-3xl">
            How Capabl Works
          </h2>
          <p className="text-sm text-[#999999]">
            Transform raw code, projects, and technical interviews into a living,
            verifiable record of your engineering capability.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: 0.35,
                  delay: idx * 0.05,
                  ease: EDITORIAL_EASE,
                }}
                className="rounded-lg border border-[#292929] bg-[#171717] p-6 transition-colors duration-150 hover:border-[#3D3D3D]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                    <Icon className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <span className="font-mono text-xs text-[#707070] tabular-nums">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-base font-semibold text-[#F5F3EE]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                  {item.body}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Capabilities Bento */}
      <section
        id="features"
        className="mx-auto max-w-[1440px] border-t border-[#292929]/70 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl space-y-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#707070]">
            Platform Capabilities
          </span>
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#F5F3EE] sm:text-3xl">
            Engineered for Deep Technical Proof
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-6">
          <div className="group rounded-lg border border-[#292929] bg-[#171717] p-6 transition-colors duration-150 hover:border-[#3D3D3D] lg:col-span-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
              <BrainCircuit className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h3 className="mt-5 font-display text-lg font-semibold text-[#F5F3EE]">
              AI Skill Intelligence
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#999999]">
              Semantic analysis of your codebase, architecture decisions, and
              commit history to map true mastery beyond resume keywords.
            </p>
            <div className="mt-6 flex items-center justify-between border-t border-[#292929] pt-4 text-xs text-[#999999]">
              <span>Structured Artifact Synthesis</span>
              <ArrowUpRight
                className="h-4 w-4 text-[#707070] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F5F3EE]"
                strokeWidth={1.5}
              />
            </div>
          </div>

          <div className="group rounded-lg border border-[#292929] bg-[#171717] p-6 transition-colors duration-150 hover:border-[#3D3D3D] lg:col-span-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
              <Mic className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h3 className="mt-5 font-display text-lg font-semibold text-[#F5F3EE]">
              Technical Interview Simulation
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#999999]">
              Practice with an adaptive AI interviewer that probes system design
              trade-offs, algorithmic complexity, and real-world debugging.
            </p>
            <div className="mt-6 flex items-center justify-between border-t border-[#292929] pt-4 text-xs text-[#999999]">
              <span>Voice &amp; Transcript Rubrics</span>
              <ArrowUpRight
                className="h-4 w-4 text-[#707070] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F5F3EE]"
                strokeWidth={1.5}
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#292929] bg-[#171717] p-6 lg:col-span-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
              <Code2 className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-[#F5F3EE]">
              Practical Skill Assessment
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#999999]">
              Sandboxed coding challenges and workplace scenarios evaluating how
              you build, test, and reason through production constraints.
            </p>
          </div>

          <div className="rounded-lg border border-[#292929] bg-[#171717] p-6 lg:col-span-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
              <Gauge className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-[#F5F3EE]">
              Career Readiness Analysis
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#999999]">
              Instant role-fit scoring against engineering benchmarks so you
              know exactly where your capabilities stand.
            </p>
          </div>

          <div className="rounded-lg border border-[#292929] bg-[#171717] p-6 lg:col-span-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
              <MapIcon className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-[#F5F3EE]">
              Personalized Growth Roadmap
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#999999]">
              Actionable week-by-week learning milestones tailored directly to
              your target role and current skill graph.
            </p>
          </div>
        </div>
      </section>

      {/* Live Verified Profile Preview */}
      <section
        id="preview"
        className="mx-auto max-w-[1440px] border-t border-[#292929]/70 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="text-center">
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#707070]">
            Live Profile Preview
          </span>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-[#F5F3EE] sm:text-3xl">
            Your Verified Engineering Identity
          </h2>
          <p className="mt-2 text-sm text-[#999999]">
            Share a single, evidence-linked Digital Twin URL with hiring teams
            and engineering peers.
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-4xl rounded-lg border border-[#292929] bg-[#171717] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#292929] pb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] font-display font-semibold text-[#C6B99F]">
                S
              </div>
              <div>
                <div className="flex items-center gap-2 font-display font-semibold text-[#F5F3EE]">
                  <span>Samyak</span>
                  <CheckCircle2
                    className="h-4 w-4 text-[#91A58C]"
                    strokeWidth={1.6}
                  />
                </div>
                <p className="text-xs text-[#999999]">
                  Full-Stack &amp; Distributed Systems Engineer
                </p>
              </div>
            </div>
            <span className="rounded-md border border-[#292929] bg-[#1D1D1D] px-3 py-1.5 text-xs font-medium text-[#C6B99F] tabular-nums">
              Twin Score: 92 / 100
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#707070]">
                Verified Competencies
              </span>
              {HERO_SKILLS.map((skill) => (
                <div key={skill.name}>
                  <div className="flex justify-between text-xs font-medium text-[#F5F3EE]">
                    <span>{skill.name}</span>
                    <span className="tabular-nums text-[#C6B99F]">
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
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#707070]">
                Verified Project Evidence
              </span>
              <div className="flex items-center justify-between rounded-md border border-[#292929] bg-[#1D1D1D] p-4">
                <div>
                  <p className="text-sm font-medium text-[#F5F3EE]">
                    Realtime Telemetry Engine
                  </p>
                  <p className="text-xs text-[#999999]">
                    WebSockets, Redis Streams, 99.98% uptime
                  </p>
                </div>
                <span className="rounded border border-[#91A58C]/30 bg-[#91A58C]/10 px-2 py-0.5 text-[11px] font-medium text-[#91A58C]">
                  Verified
                </span>
              </div>
              <div className="flex items-center justify-between rounded-md border border-[#292929] bg-[#1D1D1D] p-4">
                <div>
                  <p className="text-sm font-medium text-[#F5F3EE]">
                    AI Code Review CLI
                  </p>
                  <p className="text-xs text-[#999999]">
                    Python AST, Structured LLM Pipeline
                  </p>
                </div>
                <span className="rounded border border-[#91A58C]/30 bg-[#91A58C]/10 px-2 py-0.5 text-[11px] font-medium text-[#91A58C]">
                  Verified
                </span>
              </div>
            </div>
          </div>

          <p className="mt-6 border-t border-[#292929] pt-4 text-center text-[11px] text-[#707070]">
            Illustrative Twin preview. Capabl evaluations are AI-assisted,
            evidence-backed platform assessments — not formally accredited
            certifications.
          </p>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl rounded-lg border border-[#292929] bg-[#171717] px-6 py-12 text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#C6B99F]">
            Begin Evaluation
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-[#F5F3EE] sm:text-3xl">
            Ready to Prove What You Can Build?
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#999999]">
            Create your Capabl Digital Twin in minutes and turn your real
            engineering work into measurable proof.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/auth?tab=register"
              className={cn(buttonVariants({ variant: "default", size: "lg" }))}
            >
              <span>Build Your Digital Twin</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#292929] bg-[#0B0B0B]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 py-12 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md border border-[#292929] bg-[#171717] font-display text-xs font-semibold text-[#C6B99F]">
                C
              </div>
              <span className="font-display font-semibold text-[#F5F3EE]">
                CAPABL
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#707070]">
              Turn Potential Into Proof. AI-powered Professional Digital Twins
              for modern engineers.
            </p>
          </div>
          <div className="space-y-2 text-xs text-[#999999]">
            <p className="font-medium text-[#F5F3EE]">Product</p>
            <p>How It Works</p>
            <p>Core Features</p>
            <p>Digital Twin Preview</p>
          </div>
          <div className="space-y-2 text-xs text-[#999999]">
            <p className="font-medium text-[#F5F3EE]">Platform</p>
            <p>Coding Arena</p>
            <p>AI Interview Simulation</p>
            <p>Career Roadmap</p>
          </div>
          <div className="space-y-2 text-xs text-[#999999]">
            <p className="font-medium text-[#F5F3EE]">Governance</p>
            <p>Privacy &amp; Security</p>
            <p>Evaluation Transparency</p>
            <p className="text-[#707070]">© {new Date().getFullYear()} CAPABL</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
