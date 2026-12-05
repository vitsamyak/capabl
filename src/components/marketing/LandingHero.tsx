"use client";

import Link from "next/link";
import { useState } from "react";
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
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import BlurText from "@/components/BlurText";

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

export function LandingHero() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0e0e0e] text-[#e5e2e1]">
      {/* Fixed Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#080808]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#4055ff] font-display text-lg font-extrabold text-white shadow-[0_0_16px_rgba(64,85,255,0.35)]">
              C
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-white">
              CAPABL
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-[#c5c5d9] md:flex">
            <a href="#product" className="hover:text-white transition-colors">
              Product
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#preview" className="hover:text-white transition-colors">
              Live Preview
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              href="/auth"
              className="rounded-full px-4 py-2 text-sm font-medium text-[#c5c5d9] hover:text-white transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth?tab=register"
              className="primary-glow rounded-full bg-[#4055ff] px-5 py-2 font-display text-sm font-semibold text-white"
            >
              Get Started
            </Link>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-lg border border-white/[0.08] bg-[#151515] p-2 text-white md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-white/[0.08] bg-[#111111] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm text-[#c5c5d9]">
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
              <div className="mt-2 flex items-center gap-3 pt-2 border-t border-white/[0.08]">
                <Link
                  href="/auth"
                  className="rounded-full border border-white/[0.08] px-4 py-2 text-sm text-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth?tab=register"
                  className="rounded-full bg-[#4055ff] px-5 py-2 font-display text-sm font-semibold text-white"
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
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#151515] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#bcc2ff]">
            <span className="h-2 w-2 rounded-full bg-[#4055ff]" />
            AI-Powered Skill Verification
          </div>

          <div className="space-y-2">
            <p className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-[#bcc2ff]">
              Turn Potential Into Proof.
            </p>
            <h1 className="font-display text-[28px] font-bold leading-[36px] tracking-[-0.02em] text-white sm:text-[42px] sm:leading-[50px]">
              <BlurText
                text="Meet Your Professional Digital Twin."
                delay={45}
                animateBy="words"
                direction="top"
                trigger="load"
                className="font-display"
              />
            </h1>
          </div>

          <p className="max-w-xl text-base leading-relaxed text-[#c5c5d9]">
            Don&apos;t just tell employers what you know. Show them what you can
            actually do—with artifact-linked code telemetry, practical challenges,
            and adaptive AI technical interviews.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/auth?tab=register"
              className="primary-glow inline-flex items-center gap-2 rounded-full bg-[#4055ff] px-6 py-3 font-display text-sm font-semibold text-white"
            >
              <span>Build Your Digital Twin</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#1b1b1b] px-6 py-3 font-display text-sm font-semibold text-white hover:border-white/20 transition-colors"
            >
              <PlayCircle className="h-4 w-4 text-[#bcc2ff]" />
              <span>Explore Platform</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-[#929292]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#22c55e]" />
              Artifact-Linked Evidence
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-[#bcc2ff]" />
              Sandboxed Code Evaluation
            </span>
          </div>
        </div>

        {/* Hero Right: Live Digital Twin Preview */}
        <div className="lg:col-span-6">
          <div className="animate-float-slow rounded-2xl border border-white/[0.08] bg-[#151515] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.6)]">
            <div className="flex flex-col items-center pb-6">
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[#4055ff]/50 bg-[#4055ff]/15">
                <span className="animate-pulse-ring absolute inset-0 rounded-full border border-[#4055ff]/40" />
                <BrainCircuit className="h-7 w-7 text-[#bcc2ff]" />
              </div>
              <span className="mt-3 rounded-full border border-[#4055ff]/30 bg-[#4055ff]/15 px-3 py-1 text-xs font-semibold text-[#bcc2ff] tabular-nums">
                Digital Twin Core • 91% Match
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {HERO_SKILLS.map((item) => (
                <div
                  key={item.name}
                  className="rounded-xl border border-white/[0.08] bg-[#1b1b1b] p-4"
                >
                  <div className="flex items-center justify-between text-sm font-semibold text-white">
                    <span>{item.name}</span>
                    <span className="text-xs text-[#bcc2ff] tabular-nums">
                      {item.score}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#111111]">
                    <div
                      className="h-full rounded-full bg-[#4055ff]"
                      style={{ width: `${item.score}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-[#929292]">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Workflow 01-04 */}
      <section
        id="how-it-works"
        className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8f8fa2]">
            Workflow
          </span>
          <h2 className="font-display text-2xl font-bold tracking-[-0.015em] text-white sm:text-3xl">
            How Capabl Works
          </h2>
          <p className="text-sm text-[#c5c5d9]">
            Transform raw code, projects, and technical interviews into a living,
            verifiable proof of your engineering capability.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 transition-colors hover:border-white/20"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1b1b1b] text-[#bcc2ff]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#8f8fa2] tabular-nums">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#929292]">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Capabilities Bento */}
      <section
        id="features"
        className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8f8fa2]">
            Platform Capabilities
          </span>
          <h2 className="font-display text-2xl font-bold tracking-[-0.015em] text-white sm:text-3xl">
            Engineered for Deep Technical Proof
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-6">
          <div className="group rounded-2xl border border-white/[0.08] bg-[#151515] p-6 lg:col-span-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1b1b1b] text-[#bcc2ff]">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <h3 className="mt-5 font-display text-lg font-semibold text-white">
              AI Skill Intelligence
            </h3>
            <p className="mt-2 text-sm text-[#929292]">
              Semantic analysis of your codebase, architecture decisions, and
              commit history to map true mastery beyond resume keywords.
            </p>
            <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs text-[#c5c5d9]">
              <span>Structured Artifact Synthesis</span>
              <ArrowUpRight className="h-4 w-4 text-[#8f8fa2] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </div>

          <div className="group rounded-2xl border border-white/[0.08] bg-[#151515] p-6 lg:col-span-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1b1b1b] text-[#bcc2ff]">
              <Mic className="h-5 w-5" />
            </div>
            <h3 className="mt-5 font-display text-lg font-semibold text-white">
              Technical Interview Simulation
            </h3>
            <p className="mt-2 text-sm text-[#929292]">
              Practice with an adaptive AI interviewer that probes system design
              trade-offs, algorithmic complexity, and real-world debugging.
            </p>
            <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs text-[#c5c5d9]">
              <span>Real-time Voice &amp; Transcript Rubrics</span>
              <ArrowUpRight className="h-4 w-4 text-[#8f8fa2] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 lg:col-span-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1b1b1b] text-[#bcc2ff]">
              <Code2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-white">
              Practical Skill Assessment
            </h3>
            <p className="mt-2 text-sm text-[#929292]">
              Sandboxed coding challenges and workplace scenarios evaluating how
              you build, test, and reason through production constraints.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 lg:col-span-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1b1b1b] text-[#bcc2ff]">
              <Gauge className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-white">
              Career Readiness Analysis
            </h3>
            <p className="mt-2 text-sm text-[#929292]">
              Instant role-fit scoring against engineering benchmarks so you
              know exactly where your capabilities stand.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6 lg:col-span-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1b1b1b] text-[#bcc2ff]">
              <MapIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-white">
              Personalized Growth Roadmap
            </h3>
            <p className="mt-2 text-sm text-[#929292]">
              Actionable week-by-week learning milestones tailored directly to
              your target role and current skill graph.
            </p>
          </div>
        </div>
      </section>

      {/* Live Verified Profile Preview */}
      <section
        id="preview"
        className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="text-center">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8f8fa2]">
            Live Profile Preview
          </span>
          <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
            Your Verified Engineering Identity
          </h2>
          <p className="mt-2 text-sm text-[#929292]">
            Share a single, evidence-linked Digital Twin URL with hiring teams
            and engineering peers.
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-4xl rounded-2xl border border-white/[0.08] bg-[#151515] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.06] pb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#4055ff] font-display font-bold text-white">
                S
              </div>
              <div>
                <div className="flex items-center gap-2 font-display font-semibold text-white">
                  <span>Samyak</span>
                  <CheckCircle2 className="h-4 w-4 text-[#bcc2ff]" />
                </div>
                <p className="text-xs text-[#929292]">
                  Full-Stack &amp; Distributed Systems Engineer
                </p>
              </div>
            </div>
            <span className="rounded-full border border-[#4055ff]/30 bg-[#4055ff]/15 px-3.5 py-1.5 text-xs font-semibold text-[#bcc2ff] tabular-nums">
              Twin Score: 92 / 100
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <span className="text-xs font-semibold uppercase tracking-[0.04em] text-[#8f8fa2]">
                Verified Competencies
              </span>
              {HERO_SKILLS.map((skill) => (
                <div key={skill.name}>
                  <div className="flex justify-between text-xs font-medium text-white">
                    <span>{skill.name}</span>
                    <span className="tabular-nums text-[#bcc2ff]">
                      {skill.score}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1b1b1b]">
                    <div
                      className="h-full rounded-full bg-[#4055ff]"
                      style={{ width: `${skill.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <span className="text-xs font-semibold uppercase tracking-[0.04em] text-[#8f8fa2]">
                Verified Project Evidence
              </span>
              <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#1b1b1b] p-4">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Realtime Telemetry Engine
                  </p>
                  <p className="text-xs text-[#929292]">
                    WebSockets, Redis Streams, 99.98% uptime
                  </p>
                </div>
                <span className="rounded-full bg-[#22c55e]/15 px-2.5 py-1 text-[11px] font-semibold text-[#22c55e]">
                  Verified
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#1b1b1b] p-4">
                <div>
                  <p className="text-sm font-semibold text-white">
                    AI Code Review CLI
                  </p>
                  <p className="text-xs text-[#929292]">
                    Python AST, Structured LLM Pipeline
                  </p>
                </div>
                <span className="rounded-full bg-[#22c55e]/15 px-2.5 py-1 text-[11px] font-semibold text-[#22c55e]">
                  Verified
                </span>
              </div>
            </div>
          </div>

          <p className="mt-6 border-t border-white/[0.06] pt-4 text-center text-[11px] text-[#8f8fa2]">
            Illustrative Twin preview. Capabl evaluations are AI-assisted,
            evidence-backed platform assessments — not formally accredited
            certifications.
          </p>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl rounded-3xl border border-white/[0.08] bg-[#151515] px-6 py-12 text-center">
          <Sparkles className="mx-auto h-6 w-6 text-[#bcc2ff]" />
          <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
            Ready to Prove What You Can Build?
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#929292]">
            Create your Capabl Digital Twin in minutes and turn your real
            engineering work into measurable proof.
          </p>
          <div className="mt-6">
            <Link
              href="/auth?tab=register"
              className="primary-glow inline-flex items-center gap-2 rounded-full bg-[#4055ff] px-6 py-3 font-display text-sm font-semibold text-white"
            >
              <span>Build Your Digital Twin</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] bg-[#080808]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 py-12 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#4055ff] font-display text-sm font-bold text-white">
                C
              </div>
              <span className="font-display font-bold text-white">CAPABL</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#929292]">
              Turn Potential Into Proof. AI-powered Professional Digital Twins
              for modern engineers.
            </p>
          </div>
          <div className="space-y-2 text-xs text-[#929292]">
            <p className="font-semibold text-white">Product</p>
            <p>How It Works</p>
            <p>Core Features</p>
            <p>Digital Twin Preview</p>
          </div>
          <div className="space-y-2 text-xs text-[#929292]">
            <p className="font-semibold text-white">Platform</p>
            <p>Coding Arena</p>
            <p>AI Interview Simulation</p>
            <p>Career Roadmap</p>
          </div>
          <div className="space-y-2 text-xs text-[#929292]">
            <p className="font-semibold text-white">Governance</p>
            <p>Privacy &amp; Security</p>
            <p>Evaluation Transparency</p>
            <p>© {new Date().getFullYear()} CAPABL</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
