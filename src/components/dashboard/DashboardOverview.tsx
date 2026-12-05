"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Code2,
  FileText,
  GitBranch,
  Mic,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import CountUp from "@/components/CountUp";
import { Button, buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { ReadinessRing } from "@/components/charts/ReadinessRing";
import { SkillGrowthChart } from "@/components/charts/SkillGrowthChart";
import type { TwinDashboardSnapshot } from "@/lib/twin/engine";
import { cn } from "@/lib/utils";

type EvalFilter = "all" | "Evidence" | "Technical" | "Interview";

export function DashboardOverview({
  initialSnapshot,
}: {
  initialSnapshot: TwinDashboardSnapshot;
}) {
  const [snapshot, setSnapshot] =
    useState<TwinDashboardSnapshot>(initialSnapshot);
  const [filter, setFilter] = useState<EvalFilter>("all");
  const [recalculating, setRecalculating] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  async function handleRecalculate() {
    setRecalculating(true);
    setSyncNotice(null);
    try {
      const res = await fetch("/api/twin/recalculate", { method: "POST" });
      if (res.ok) {
        const next: TwinDashboardSnapshot = await res.json();
        setSnapshot(next);
        setSyncNotice("Digital Twin metrics recalculated from database state.");
      }
    } finally {
      setRecalculating(false);
    }
  }

  const filteredEvaluations = snapshot.recentEvaluations.filter(
    (item) => filter === "all" || item.category === filter
  );

  const visibleDomains = snapshot.domains.slice(0, 4);

  const actionIconMap = {
    onboarding: Sparkles,
    assessment: ShieldCheck,
    arena: Code2,
    interview: Mic,
  } as const;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left / Center Primary Column (8 cols) */}
        <div className="flex flex-col gap-6 xl:col-span-8">
          {/* Header Row */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
          >
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F5F3EE]">
                Hello, {snapshot.user.name}
              </h1>
              <p className="mt-1 text-sm text-[#999999]">
                Evidence-backed capability summary for{" "}
                <span className="text-[#F5F3EE]">
                  {snapshot.user.targetRole}
                </span>
                .
              </p>
            </div>

            <div className="inline-flex items-center gap-2 self-start rounded-md border border-[#292929] bg-[#171717] px-3 py-1.5 text-xs text-[#999999] sm:self-auto">
              <span className="h-2 w-2 rounded-full bg-[#91A58C]" />
              <span>Twin {snapshot.twin.version}</span>
              <span className="text-[#707070]">•</span>
              <span className="font-mono text-[11px]">
                {new Date(snapshot.twin.lastSyncedAt).toLocaleDateString(
                  "en-US",
                  { month: "short", day: "numeric" }
                )}
              </span>
            </div>
          </motion.div>

          {syncNotice && (
            <div className="rounded-md border border-[#91A58C]/40 bg-[#91A58C]/10 px-4 py-2.5 text-xs font-medium text-[#91A58C]">
              {syncNotice}
            </div>
          )}

          {/* Top 4 KPI Tiles */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/twin"
              className="group flex flex-col justify-between gap-4 rounded-lg border border-[#292929] bg-[#171717] p-5 transition-colors hover:border-[#3D3D3D]"
            >
              <div className="flex items-start justify-between">
                <span className="text-xs font-medium text-[#999999]">
                  Overall Score
                </span>
                <ArrowUpRight
                  className="h-4 w-4 text-[#707070] transition-colors group-hover:text-[#C6B99F]"
                  strokeWidth={1.6}
                />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
                  <CountUp to={snapshot.twin.overallScore} duration={0.7} />
                </span>
                <span className="text-xs text-[#707070]">/100</span>
              </div>
            </Link>

            <Link
              href="/twin"
              className="group flex flex-col justify-between gap-4 rounded-lg border border-[#292929] bg-[#171717] p-5 transition-colors hover:border-[#3D3D3D]"
            >
              <div className="flex items-start justify-between">
                <span className="text-xs font-medium text-[#999999]">
                  Linked Skills
                </span>
                <ArrowUpRight
                  className="h-4 w-4 text-[#707070] transition-colors group-hover:text-[#C6B99F]"
                  strokeWidth={1.6}
                />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
                  <CountUp to={snapshot.counts.skillsCount} duration={0.7} />
                </span>
                <span className="rounded border border-[#292929] bg-[#1D1D1D] px-2 py-0.5 font-mono text-[11px] text-[#91A58C]">
                  {snapshot.counts.verifiedSkillsCount} verified
                </span>
              </div>
            </Link>

            <Link
              href="/onboarding"
              className="group flex flex-col justify-between gap-4 rounded-lg border border-[#292929] bg-[#171717] p-5 transition-colors hover:border-[#3D3D3D]"
            >
              <div className="flex items-start justify-between">
                <span className="text-xs font-medium text-[#999999]">
                  Artifacts &amp; Runs
                </span>
                <ArrowUpRight
                  className="h-4 w-4 text-[#707070] transition-colors group-hover:text-[#C6B99F]"
                  strokeWidth={1.6}
                />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
                  <CountUp
                    to={
                      snapshot.counts.evidenceCount +
                      snapshot.counts.assessmentsCount +
                      snapshot.counts.interviewsCount
                    }
                    duration={0.7}
                  />
                </span>
                <span className="font-mono text-[11px] text-[#707070]">
                  {snapshot.counts.evidenceCount} evidence
                </span>
              </div>
            </Link>

            <Link
              href="/roadmap"
              className="group flex flex-col justify-between gap-4 rounded-lg border border-[#292929] bg-[#171717] p-5 transition-colors hover:border-[#3D3D3D]"
            >
              <div className="flex items-start justify-between">
                <span className="text-xs font-medium text-[#999999]">
                  Career Readiness
                </span>
                <ArrowUpRight
                  className="h-4 w-4 text-[#707070] transition-colors group-hover:text-[#C6B99F]"
                  strokeWidth={1.6}
                />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-2xl font-semibold tabular-nums text-[#C6B99F]">
                  <CountUp
                    to={snapshot.twin.readinessScore}
                    duration={0.7}
                    suffix="%"
                  />
                </span>
                <span className="font-mono text-[11px] text-[#707070]">
                  Target 80%
                </span>
              </div>
            </Link>
          </div>

          {/* Digital Twin Overview & Target Role Alignment Banner */}
          <section className="flex flex-col justify-between gap-6 rounded-lg border border-[#292929] bg-[#171717] p-6 md:flex-row md:items-center">
            <div className="flex-1 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span className="rounded border border-[#292929] bg-[#1D1D1D] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
                  Digital Twin Overview
                </span>
                <span className="font-mono text-xs text-[#707070]">
                  {snapshot.twin.version} {snapshot.twin.status}
                </span>
              </div>

              <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
                Target Role: {snapshot.user.targetRole}
              </h2>
              <p className="text-xs leading-relaxed text-[#999999]">
                Role alignment synthesizes{" "}
                {snapshot.counts.evidenceCount} ingested artifact(s),{" "}
                {snapshot.counts.skillsCount} tracked skills, and{" "}
                {snapshot.counts.assessmentsCount + snapshot.counts.interviewsCount}{" "}
                completed assessment runs.
              </p>

              <div className="pt-1">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-[#999999]">Role Alignment Progress</span>
                  <span className="font-mono font-medium tabular-nums text-[#F5F3EE]">
                    {snapshot.twin.readinessScore}%
                  </span>
                </div>
                <ProgressBar
                  value={snapshot.twin.readinessScore}
                  tone="champagne"
                />
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2">
              <Link
                href="/twin"
                className={cn(
                  buttonVariants({ variant: "default", size: "default" })
                )}
              >
                <span>View Twin Profile</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
              </Link>
              <Link
                href="/onboarding"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "sm" })
                )}
              >
                <span>Update Evidence</span>
              </Link>
            </div>
          </section>

          {/* Skill Distribution & Recommended Actions Bento */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Skill Distribution */}
            <section className="flex flex-col gap-4 rounded-lg border border-[#292929] bg-[#171717] p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                    Skill Distribution
                  </h2>
                  <p className="text-xs text-[#999999]">
                    Canonical engineering domain averages
                  </p>
                </div>
                <BrainCircuit
                  className="h-4 w-4 text-[#999999]"
                  strokeWidth={1.6}
                />
              </div>

              <div className="space-y-4">
                {visibleDomains.map((dom) => (
                  <div key={dom.domain}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-[#F5F3EE]">{dom.domain}</span>
                      <span className="font-mono font-medium tabular-nums text-[#C6B99F]">
                        {dom.score}%
                      </span>
                    </div>
                    <ProgressBar
                      value={dom.score}
                      tone={dom.verifiedCount > 0 ? "sage" : "champagne"}
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Recommended Actions */}
            <section className="flex flex-col gap-4 rounded-lg border border-[#292929] bg-[#171717] p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Recommended Actions
                </h2>
                <span className="font-mono text-xs text-[#C6B99F]">
                  {snapshot.recommendedActions.length} next
                </span>
              </div>

              <div className="space-y-2.5">
                {snapshot.recommendedActions.map((act) => {
                  const Icon = actionIconMap[act.kind];
                  return (
                    <Link
                      key={act.id}
                      href={act.href}
                      className="group flex items-center justify-between gap-3 rounded-md border border-[#292929] bg-[#111111] p-3 transition-colors hover:border-[#C6B99F]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Icon
                          className="h-4 w-4 shrink-0 text-[#C6B99F]"
                          strokeWidth={1.6}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#F5F3EE]">
                            {act.title}
                          </p>
                          <p className="truncate text-[11px] text-[#707070]">
                            {act.meta}
                          </p>
                        </div>
                      </div>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-[#707070] group-hover:text-[#F5F3EE]"
                        strokeWidth={1.6}
                      />
                    </Link>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Recent Evaluations & Evidence Table */}
          <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Recent Evaluations &amp; Evidence
                </h2>
                <p className="text-xs text-[#999999]">
                  Chronological artifacts, assessments, and interviews
                </p>
              </div>

              <div className="inline-flex rounded-md border border-[#292929] bg-[#111111] p-1">
                {(["all", "Evidence", "Technical", "Interview"] as const).map(
                  (tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFilter(tab)}
                      className={cn(
                        "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                        filter === tab
                          ? "bg-[#C6B99F] text-[#0B0B0B]"
                          : "text-[#999999] hover:text-[#F5F3EE]"
                      )}
                    >
                      {tab === "all" ? "All" : tab}
                    </button>
                  )
                )}
              </div>
            </div>

            {filteredEvaluations.length === 0 ? (
              <div className="rounded-md border border-[#292929] bg-[#111111] p-6 text-center text-xs text-[#999999]">
                No items recorded in this category yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#292929] text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
                      <th className="pb-2.5 pr-4">Item</th>
                      <th className="pb-2.5 pr-4">Category</th>
                      <th className="pb-2.5 pr-4">Status</th>
                      <th className="pb-2.5 text-right">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#292929]/70 text-xs">
                    {filteredEvaluations.map((row) => (
                      <tr
                        key={row.id}
                        className="transition-colors hover:bg-[#1D1D1D]/50"
                      >
                        <td className="py-3 pr-4">
                          <p className="font-medium text-[#F5F3EE]">
                            {row.title}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#707070]">
                            {new Date(row.createdAt).toLocaleDateString()}
                          </p>
                        </td>
                        <td className="py-3 pr-4 text-[#999999]">
                          {row.category}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={cn(
                              "inline-flex rounded border px-2 py-0.5 text-[11px] font-medium",
                              row.status === "Verified"
                                ? "border-[#91A58C]/40 bg-[#91A58C]/10 text-[#91A58C]"
                                : "border-[#292929] bg-[#1D1D1D] text-[#C6B99F]"
                            )}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3 text-right font-mono tabular-nums text-[#F5F3EE]">
                          {row.scoreLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Right Rail (4 cols) */}
        <div className="flex flex-col gap-6 xl:col-span-4">
          {/* Career Readiness Ring */}
          <section className="flex flex-col items-center gap-4 rounded-lg border border-[#292929] bg-[#171717] p-6 text-center">
            <div className="flex w-full items-center justify-between text-left">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Career Readiness
                </h2>
                <p className="text-xs text-[#999999]">
                  {snapshot.user.targetRole}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={recalculating}
                onClick={handleRecalculate}
                title="Recalculate Digital Twin"
              >
                <RefreshCw
                  className={cn(
                    "h-3.5 w-3.5",
                    recalculating && "animate-spin"
                  )}
                  strokeWidth={1.6}
                />
                <span>Sync</span>
              </Button>
            </div>

            <div className="py-2">
              <ReadinessRing value={snapshot.twin.readinessScore} />
            </div>

            <div className="flex w-full items-center justify-between border-t border-[#292929] pt-4 text-xs">
              <span className="font-mono text-[#999999]">
                {snapshot.counts.milestoneCompleted} of{" "}
                {snapshot.counts.milestoneTotal} milestones
              </span>
              <Link
                href="/roadmap"
                className="font-medium text-[#C6B99F] hover:underline"
              >
                View Roadmap
              </Link>
            </div>
          </section>

          {/* Skill Growth Statistics */}
          <section className="flex flex-col gap-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                  Skill Velocity
                </h2>
                <p className="text-xs text-[#999999]">
                  Recorded competency trajectory
                </p>
              </div>
              <span className="rounded border border-[#292929] bg-[#1D1D1D] px-2 py-0.5 font-mono text-[11px] text-[#C6B99F]">
                {snapshot.growthSeries.length} pts
              </span>
            </div>

            <SkillGrowthChart data={snapshot.growthSeries} />
          </section>

          {/* Proof & Strengths Summary */}
          <section className="flex flex-col gap-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Proof Signals
              </h2>
              <Award className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-md border border-[#292929] bg-[#111111] p-3">
                <div className="flex items-center gap-2.5">
                  <FileText
                    className="h-4 w-4 text-[#C6B99F]"
                    strokeWidth={1.6}
                  />
                  <span className="text-[#F5F3EE]">
                    {snapshot.user.resumeFileName
                      ? snapshot.user.resumeFileName
                      : "Resume not uploaded"}
                  </span>
                </div>
                {snapshot.user.resumeFileName && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#91A58C]" />
                )}
              </div>

              <div className="flex items-center justify-between rounded-md border border-[#292929] bg-[#111111] p-3">
                <div className="flex items-center gap-2.5">
                  <GitBranch
                    className="h-4 w-4 text-[#C6B99F]"
                    strokeWidth={1.6}
                  />
                  <span className="text-[#F5F3EE]">
                    {snapshot.user.githubUsername
                      ? `@${snapshot.user.githubUsername}`
                      : "GitHub not linked"}
                  </span>
                </div>
                {snapshot.user.githubUsername && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#91A58C]" />
                )}
              </div>

              {snapshot.strengths.length > 0 && (
                <div className="rounded-md border border-[#292929] bg-[#111111] p-3">
                  <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
                    Top Baseline Areas
                  </p>
                  <p className="mt-1 text-xs text-[#91A58C]">
                    {snapshot.strengths.join(" • ")}
                  </p>
                </div>
              )}
            </div>

            <p className="border-t border-[#292929] pt-3 text-[11px] leading-relaxed text-[#707070]">
              Capabl evaluations are AI-assisted, evidence-backed benchmarks —
              not formally accredited certifications.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
