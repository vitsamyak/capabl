"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import {
  BenchmarkComparisonChart,
  GrowthAreaChart,
} from "@/components/charts/AnalyticsCharts";
import CountUp from "@/components/CountUp";
import { cn } from "@/lib/utils";
import type { CareerAnalyticsSnapshot } from "@/lib/analytics/engine";

interface CareerAnalyticsViewProps {
  initialData: CareerAnalyticsSnapshot;
}

export function CareerAnalyticsView({ initialData }: CareerAnalyticsViewProps) {
  const [granularity, setGranularity] = useState<"weekly" | "monthly">(
    "weekly"
  );
  const [exportedAt, setExportedAt] = useState<string | null>(null);

  const activeSeries =
    granularity === "weekly"
      ? initialData.weeklyGrowth
      : initialData.monthlyGrowth;

  function handleExportReport() {
    const payload = {
      exportedBy: "CAPABL Career Analytics",
      disclaimer:
        "Simulated Digital Twin telemetry & assessment benchmarks; not a formal accreditation.",
      ...initialData,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `capabl-analytics-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setExportedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-col gap-4 rounded-xl border border-[#292929] bg-[#171717] p-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
            Longitudinal Telemetry
          </span>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
            Skill Analytics
          </h1>
          <p className="mt-1 text-sm text-[#999999]">
            Cross-modal performance calibrated against{" "}
            <span className="text-[#F5F3EE]">{initialData.user.targetRole}</span>{" "}
            P75 benchmarks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {exportedAt && (
            <span className="text-xs text-[#91A58C]">
              Exported at {exportedAt}
            </span>
          )}
          <Button
            type="button"
            variant="secondary"
            onClick={handleExportReport}
          >
            <Download className="h-4 w-4" strokeWidth={1.6} />
            Export Report
          </Button>
        </div>
      </motion.section>

      {/* Summary KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#292929] bg-[#171717] p-4">
          <span className="text-[11px] uppercase tracking-[0.06em] text-[#707070]">
            Role Readiness
          </span>
          <div className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
            <CountUp to={initialData.summary.readinessScore} suffix="%" />
          </div>
          <p className="mt-1 text-xs text-[#999999]">
            Composite Twin readiness index
          </p>
        </div>

        <div className="rounded-xl border border-[#292929] bg-[#171717] p-4">
          <span className="text-[11px] uppercase tracking-[0.06em] text-[#707070]">
            Digital Twin Score
          </span>
          <div className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#C6B99F]">
            <CountUp to={initialData.summary.overallScore} suffix="/100" />
          </div>
          <p className="mt-1 text-xs text-[#999999]">
            {initialData.summary.strongestDomain
              ? `Peak domain: ${initialData.summary.strongestDomain}`
              : "Awaiting initial domain synthesis"}
          </p>
        </div>

        <div className="rounded-xl border border-[#292929] bg-[#171717] p-4">
          <span className="text-[11px] uppercase tracking-[0.06em] text-[#707070]">
            Verified Skills
          </span>
          <div className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
            <CountUp to={initialData.summary.verifiedSkillsCount} />
            <span className="text-base font-normal text-[#707070]">
              {" "}
              / {initialData.summary.totalSkillsCount}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#999999]">
            Linked to proof artifacts &amp; runs
          </p>
        </div>

        <div className="rounded-xl border border-[#292929] bg-[#171717] p-4">
          <span className="text-[11px] uppercase tracking-[0.06em] text-[#707070]">
            Completed Evaluations
          </span>
          <div className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
            <CountUp to={initialData.summary.totalCompletedAssessments} />
          </div>
          <p className="mt-1 text-xs text-[#999999]">
            Arena, Workplace &amp; AI Interviews
          </p>
        </div>
      </section>

      {/* Row 1: Growth Trajectory (8 cols) + Assessment Performance (4 cols) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#292929] bg-[#171717] p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#F5F3EE]">
                <TrendingUp
                  className="h-4 w-4 text-[#C6B99F]"
                  strokeWidth={1.6}
                />
                Overall Skill Growth
              </h2>
              <p className="mt-0.5 text-xs text-[#707070]">
                Chronological Twin score progression from verified activity events
              </p>
            </div>

            <div className="inline-flex rounded-md border border-[#292929] bg-[#111111] p-0.5">
              {(["weekly", "monthly"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setGranularity(tab)}
                  className={cn(
                    "rounded px-3 py-1 text-xs font-medium capitalize transition-colors",
                    granularity === tab
                      ? "bg-[#1D1D1D] text-[#C6B99F]"
                      : "text-[#707070] hover:text-[#F5F3EE]"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <GrowthAreaChart data={activeSeries} />
        </div>

        <div className="rounded-xl border border-[#292929] bg-[#171717] p-5 lg:col-span-4">
          <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
            Assessment Performance
          </h2>
          <p className="mt-0.5 text-xs text-[#707070]">
            Weighted proof modalities &amp; completed averages
          </p>

          <div className="mt-4 space-y-3">
            {initialData.assessmentModes.map((mode) => (
              <Link
                key={mode.id}
                href={mode.href}
                className="block rounded-lg border border-[#292929] bg-[#111111] p-3 transition-colors hover:border-[#3D3D3D]"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#F5F3EE]">
                    {mode.label}
                  </span>
                  <span className="font-mono tabular-nums text-[#C6B99F]">
                    {mode.hasData ? `${mode.averageScore}/100` : "0/100"}
                  </span>
                </div>
                <ProgressBar
                  value={mode.averageScore}
                  tone={mode.hasData ? "champagne" : "warning"}
                  className="mt-2"
                />
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#707070]">
                  <span>{mode.statusLabel}</span>
                  <span>Weight {mode.weightPercent}%</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Row 2: Skill-wise Competency (6 cols) + Industry Benchmark Comparison (6 cols) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#292929] bg-[#171717] p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Skill-wise Competency
              </h2>
              <p className="mt-0.5 text-xs text-[#707070]">
                Individual verified &amp; inferred capabilities against role threshold
              </p>
            </div>
            <span className="text-xs tabular-nums text-[#707070]">
              {initialData.skillCompetencies.length} skills
            </span>
          </div>

          {initialData.skillCompetencies.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#707070]">
              Complete onboarding evidence ingestion or an assessment to populate skill-level telemetry.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {initialData.skillCompetencies.slice(0, 7).map((skill) => (
                <div key={skill.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#F5F3EE]">
                        {skill.name}
                      </span>
                      <span className="rounded border border-[#292929] bg-[#1D1D1D] px-1.5 py-0.5 text-[10px] text-[#999999]">
                        {skill.verificationStatus}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-[#999999]">
                      <strong className="text-[#F5F3EE]">{skill.score}</strong> /{" "}
                      {skill.targetBenchmark}
                    </span>
                  </div>
                  <ProgressBar
                    value={skill.score}
                    tone={
                      skill.score >= skill.targetBenchmark
                        ? "sage"
                        : skill.score >= 55
                          ? "champagne"
                          : "warning"
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#292929] bg-[#171717] p-5 lg:col-span-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
              Industry Benchmark Comparison
            </h2>
            <p className="mt-0.5 text-xs text-[#707070]">
              Your domain averages vs P75 expectations for{" "}
              {initialData.user.targetRole}
            </p>
          </div>

          <BenchmarkComparisonChart data={initialData.domainBenchmarks} />
        </div>
      </section>

      {/* Row 3: Core Strengths (6 cols) + Growth Areas (6 cols) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#292929] bg-[#171717] p-5 lg:col-span-6">
          <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#F5F3EE]">
            <CheckCircle2
              className="h-4 w-4 text-[#91A58C]"
              strokeWidth={1.6}
            />
            Core Strengths
          </h2>
          <p className="mt-0.5 text-xs text-[#707070]">
            Domains &amp; skills showing strong verified or high-confidence signal
          </p>

          {initialData.coreStrengths.length === 0 ? (
            <p className="mt-4 text-xs text-[#707070]">
              No skills above 60/100 threshold yet — complete Arena or Interview evaluations to validate strengths.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {initialData.coreStrengths.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#91A58C]/25 bg-[#111111] p-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F5F3EE]">
                      {item.name}
                    </span>
                    <span className="font-mono tabular-nums text-[#91A58C]">
                      {item.score}/100
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#707070]">
                    {item.domain} · {item.verificationStatus}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#292929] bg-[#171717] p-5 lg:col-span-6">
          <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#F5F3EE]">
            <AlertTriangle
              className="h-4 w-4 text-[#C6A56B]"
              strokeWidth={1.6}
            />
            Growth Areas
          </h2>
          <p className="mt-0.5 text-xs text-[#707070]">
            Capabilities currently trailing target P75 role benchmarks
          </p>

          {initialData.growthAreas.length === 0 ? (
            <p className="mt-4 text-xs text-[#707070]">
              No trailing skill deficits detected against current benchmarks.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {initialData.growthAreas.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#C6A56B]/25 bg-[#111111] p-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F5F3EE]">
                      {item.name}
                    </span>
                    <span className="font-mono tabular-nums text-[#C6A56B]">
                      {item.gap} pts
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#707070]">
                    {item.score} vs {item.targetBenchmark} target · {item.domain}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Row 4: Historical Performance Log (7 cols) + AI Recommendations (5 cols) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#292929] bg-[#171717] p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#292929] pb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Historical Performance Log
              </h2>
              <p className="mt-0.5 text-xs text-[#707070]">
                Audit trail of submissions, interviews, and verified artifacts
              </p>
            </div>
            <span className="text-xs text-[#707070]">
              {initialData.historicalLog.length} entries
            </span>
          </div>

          {initialData.historicalLog.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#707070]">
              No performance records logged yet.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#292929]">
              {initialData.historicalLog.slice(0, 8).map((row) => (
                <Link
                  key={row.id}
                  href={row.href}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs transition-colors hover:bg-[#1D1D1D]/50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#F5F3EE]">
                      {row.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#707070]">
                      {row.modality} ·{" "}
                      {new Date(row.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="rounded border border-[#292929] bg-[#1D1D1D] px-2 py-0.5 text-[10px] text-[#999999]">
                      {row.status}
                    </span>
                    <span className="font-mono tabular-nums text-[#C6B99F]">
                      {row.scoreLabel}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#292929] bg-[#171717] p-5 lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
            Recommended Next Actions
          </h2>
          <p className="mt-0.5 text-xs text-[#707070]">
            Highest-leverage actions to close skill gaps and elevate readiness
          </p>

          <div className="mt-4 space-y-3">
            {initialData.recommendations.map((rec) => (
              <Link
                key={rec.id}
                href={rec.href}
                className="group block rounded-lg border border-[#292929] bg-[#111111] p-3.5 transition-colors hover:border-[#C6B99F]/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F5F3EE] group-hover:text-[#C6B99F]">
                    {rec.title}
                  </span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0 text-[#707070] group-hover:text-[#C6B99F]"
                    strokeWidth={1.6}
                  />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#999999]">
                  {rec.rationale}
                </p>
                <span className="mt-2 inline-block rounded border border-[#292929] bg-[#1D1D1D] px-2 py-0.5 text-[10px] font-medium text-[#C6B99F]">
                  {rec.impactLabel}
                </span>
              </Link>
            ))}
          </div>

          <p className="mt-4 border-t border-[#292929] pt-3 text-[11px] leading-relaxed text-[#707070]">
            CAPABL analytics reflect evidence-linked platform evaluations against role heuristics and are not formal certifications.
          </p>
        </div>
      </section>
    </div>
  );
}
