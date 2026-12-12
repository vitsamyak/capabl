"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Code2,
  Download,
  Flame,
  Info,
  Layers,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  BenchmarkComparisonChart,
  DifficultyDonutChart,
  DsaWeeklyCadenceChart,
  GrowthAreaChart,
  TopicPerformanceBars,
} from "@/components/charts/AnalyticsCharts";
import BlurText from "@/components/BlurText";
import CountUp from "@/components/CountUp";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { ProgressBar } from "@/components/ui/progress";
import {
  EditorialText,
  PageHeading,
} from "@/components/ui/Typography";
import type { CareerAnalyticsSnapshot } from "@/lib/analytics/engine";
import type { UserDsaProgressSummary } from "@/lib/dsa/progress";
import { MOTION_SPRING } from "@/lib/motion/tokens";
import { staggerContainer, staggerItem } from "@/lib/motion/variants";
import { cn } from "@/lib/utils";

interface CareerAnalyticsViewProps {
  initialData: CareerAnalyticsSnapshot;
  dsaProgress?: UserDsaProgressSummary | null;
}

export function CareerAnalyticsView({
  initialData,
  dsaProgress = null,
}: CareerAnalyticsViewProps) {
  const [granularity, setGranularity] = useState<"weekly" | "monthly">(
    "weekly"
  );
  const [exportedAt, setExportedAt] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [showAllSkills, setShowAllSkills] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);

  const activeSeries =
    granularity === "weekly"
      ? initialData.weeklyGrowth
      : initialData.monthlyGrowth;

  function handleExportReport() {
    setExportError(null);
    try {
      const payload = {
        exportedBy: "CAPABL Progress & Analytics",
        disclaimer:
          "Capabl scores are AI-assisted evaluations based on your work—not formal degrees or official certifications.",
        ...initialData,
        dsaProgress,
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
      setExportedAt(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      );
    } catch {
      setExportError("Could not export your report in this browser.");
    }
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Editorial Analytics Header */}
      <motion.section variants={staggerItem}>
        <InteractiveCard padding="lg" featured>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="champagne" dot>
                  Progress &amp; Trends
                </Badge>
                <span className="text-xs text-[#8E8C86]">
                  Target: {initialData.user.targetRole}
                </span>
              </div>
              <PageHeading as="h1" className="mt-2">
                <span className="sr-only">Progress &amp; Analytics</span>
                <span
                  aria-hidden="true"
                  className="inline-flex flex-wrap items-baseline gap-x-2"
                >
                  <BlurText
                    as="span"
                    text="Progress &"
                    delay={28}
                    animateBy="words"
                    direction="top"
                    trigger="load"
                    className="inline-flex font-display"
                  />
                  <EditorialText tone="champagne">Analytics</EditorialText>
                </span>
              </PageHeading>
              <p className="type-body-sm mt-1 text-[#999999]">
                How your verified evaluations, Coding Arena submissions, and
                domain benchmarks compare against expectations for{" "}
                <span className="text-[#F5F3EE]">
                  {initialData.user.targetRole}
                </span>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {exportError && (
                <span className="text-xs text-[#C77D75]">{exportError}</span>
              )}
              {exportedAt && (
                <Badge variant="verified">Exported at {exportedAt}</Badge>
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
          </div>
        </InteractiveCard>
      </motion.section>

      {/* Summary KPI Strip */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <InteractiveCard padding="md" featured>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
              Job Readiness
            </span>
            <Target className="h-4 w-4 text-[#91A58C]" strokeWidth={1.6} />
          </div>
          <div className="mt-2.5 font-display text-3xl font-semibold tracking-[-0.012em] leading-[1.15] tabular-nums text-[#F5F3EE]">
            <CountUp to={initialData.summary.readinessScore} suffix="%" />
          </div>
          <p className="mt-1.5 text-xs text-[#999999]">
            How ready you are for your target role
          </p>
        </InteractiveCard>

        <InteractiveCard padding="md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
              Overall Skill Score
            </span>
            <BarChart3 className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
          </div>
          <div className="mt-2.5 font-display text-3xl font-semibold tracking-[-0.012em] leading-[1.15] tabular-nums text-[#C6B99F]">
            <CountUp to={initialData.summary.overallScore} suffix="/100" />
          </div>
          <p className="mt-1.5 text-xs text-[#999999]">
            {initialData.summary.strongestDomain
              ? `Strongest area: ${initialData.summary.strongestDomain}`
              : "No skill scores yet"}
          </p>
        </InteractiveCard>

        <InteractiveCard padding="md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
              Tested Skills
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#91A58C]" strokeWidth={1.6} />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1 font-display text-3xl font-semibold tracking-[-0.012em] leading-[1.15] tabular-nums text-[#F5F3EE]">
            <CountUp to={initialData.summary.verifiedSkillsCount} />
            <span className="text-base font-normal text-[#8E8C86]">
              / {initialData.summary.totalSkillsCount}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#999999]">
            Supported by tests or linked proof
          </p>
        </InteractiveCard>

        <InteractiveCard padding="md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
              Completed Evaluations
            </span>
            <Layers className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
          </div>
          <div className="mt-2.5 font-display text-3xl font-semibold tracking-[-0.012em] leading-[1.15] tabular-nums text-[#F5F3EE]">
            <CountUp to={initialData.summary.totalCompletedAssessments} />
          </div>
          <p className="mt-1.5 text-xs text-[#999999]">
            Coding tests, scenarios &amp; interviews
          </p>
        </InteractiveCard>
      </motion.section>

      {/* Row 1: Growth Trajectory (8 cols) + Modality Breakdown (4 cols) */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        <Card padding="md" className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#F5F3EE]">
                <TrendingUp
                  className="h-4 w-4 text-[#C6B99F]"
                  strokeWidth={1.6}
                />
                Overall Progress
              </h2>
              <p className="mt-0.5 text-xs text-[#8E8C86]">
                How your score changed across your recorded profile updates
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Timeline granularity"
              className="inline-flex rounded-lg border border-[#292929] bg-[#111111] p-1"
            >
              {(["weekly", "monthly"] as const).map((tab) => {
                const active = granularity === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setGranularity(tab)}
                    className={cn(
                      "relative rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors",
                      active
                        ? "text-[#0B0B0B]"
                        : "text-[#8E8C86] hover:text-[#F5F3EE]"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="analytics-granularity-pill"
                        transition={MOTION_SPRING.indicator}
                        className="absolute inset-0 rounded-md bg-[#C6B99F]"
                      />
                    )}
                    <span className="relative z-10">{tab}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <GrowthAreaChart data={activeSeries} />
        </Card>

        <Card padding="lg" className="space-y-4 lg:col-span-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
              Score by Activity Type
            </h2>
            <p className="mt-0.5 text-xs text-[#8E8C86]">
              Average performance across every proof modality
            </p>
          </div>

          <div className="space-y-3">
            {initialData.assessmentModes.map((mode) => (
              <Link
                key={mode.id}
                href={mode.href}
                className="block rounded-lg border border-[#292929] bg-[#111111] p-3 transition-colors hover:border-[#C6B99F]/40 hover:bg-[#171717]"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#F5F3EE]">
                    {mode.label}
                  </span>
                  <span className="font-mono font-medium tabular-nums text-[#C6B99F]">
                    {mode.hasData ? `${mode.averageScore}/100` : "0/100"}
                  </span>
                </div>
                <ProgressBar
                  value={mode.averageScore}
                  tone={mode.hasData ? "champagne" : "warning"}
                  className="mt-2"
                />
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[#8E8C86]">
                  <span>{mode.statusLabel}</span>
                </div>
                <p className="mt-1 text-[10px] leading-relaxed text-[#8E8C86]">
                  {mode.formulaNote}
                </p>
              </Link>
            ))}
          </div>
        </Card>
      </motion.section>

      {/* Row 2: Coding Arena & DSA Intelligence (when dsaProgress provided) */}
      {dsaProgress && (
        <motion.section variants={staggerItem}>
          <Card padding="md" className="space-y-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#F5F3EE]">
                    <Code2
                      className="h-4 w-4 text-[#C6B99F]"
                      strokeWidth={1.6}
                    />
                    Coding Arena &amp; DSA Telemetry
                  </h2>
                  <Badge variant="champagne">
                    {dsaProgress.totalAvailable.toLocaleString()} Runnable Problems
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-[#8E8C86]">
                  Measured exclusively from your sandbox test runs — repository
                  commits do not count as Coding Arena proof
                </p>
              </div>

              <Link
                href="/arena"
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                Practice in Arena
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-[#292929] bg-[#111111] p-3.5">
                <span className="text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                  Problems Solved
                </span>
                <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
                  {dsaProgress.totalSolved}
                  <span className="ml-1 text-xs font-normal text-[#8E8C86]">
                    / {dsaProgress.totalAvailable}
                  </span>
                </p>
              </div>

              <div className="rounded-lg border border-[#292929] bg-[#111111] p-3.5">
                <span className="text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                  Submission Pass Rate
                </span>
                <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-[#C6B99F]">
                  {dsaProgress.submissionSuccessRate !== null
                    ? `${Math.round(dsaProgress.submissionSuccessRate)}%`
                    : "—"}
                </p>
              </div>

              <div className="rounded-lg border border-[#292929] bg-[#111111] p-3.5">
                <span className="text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                  Total Runs
                </span>
                <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
                  {dsaProgress.totalSubmissions}
                </p>
              </div>

              <div className="rounded-lg border border-[#292929] bg-[#111111] p-3.5">
                <span className="text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                  Active Streak
                </span>
                <p className="mt-1.5 inline-flex items-center gap-1.5 font-display text-2xl font-semibold tabular-nums text-[#91A58C]">
                  <Flame className="h-4 w-4 text-[#C6A56B]" />
                  {dsaProgress.currentStreakDays}d
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                <p className="text-xs font-medium text-[#F5F3EE]">
                  Difficulty Mix (Easy vs Medium)
                </p>
                <DifficultyDonutChart
                  easySolved={dsaProgress.easySolved}
                  easyAvailable={dsaProgress.easyAvailable}
                  mediumSolved={dsaProgress.mediumSolved}
                  mediumAvailable={dsaProgress.mediumAvailable}
                />
                <div className="pt-2">
                  <p className="mb-2 text-xs font-medium text-[#F5F3EE]">
                    7-Day Solving Cadence
                  </p>
                  <DsaWeeklyCadenceChart
                    weeklyActivity={dsaProgress.weeklyActivity}
                  />
                </div>
              </div>

              <div className="space-y-3 lg:col-span-7">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#F5F3EE]">
                    Topic-by-Topic Pass Proficiency
                  </p>
                  <span className="text-[11px] text-[#8E8C86]">
                    Weak topics flagged after 2+ runs below threshold
                  </span>
                </div>
                <TopicPerformanceBars topics={dsaProgress.topicBreakdown} />
              </div>
            </div>
          </Card>
        </motion.section>
      )}

      {/* Row 3: Skill-wise Competency (6 cols) + Domain Benchmark Comparison (6 cols) */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        <Card padding="md" className="space-y-3.5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Individual Skill Scores
              </h2>
              <p className="mt-0.5 text-xs text-[#8E8C86]">
                Each tracked skill compared against your role target
              </p>
            </div>
            <Badge variant="neutral">
              {initialData.skillCompetencies.length} skills
            </Badge>
          </div>

          {initialData.skillCompetencies.length === 0 ? (
            <EmptyState
              compact
              icon={Layers}
              title="No tracked skills yet"
              description="Upload your resume, connect GitHub, or take a test to compare individual skills against target benchmarks."
            />
          ) : (
            <div className="space-y-3">
              {(showAllSkills
                ? initialData.skillCompetencies
                : initialData.skillCompetencies.slice(0, 7)
              ).map((skill) => (
                <div key={skill.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#F5F3EE]">
                        {skill.name}
                      </span>
                      <Badge
                        variant={
                          skill.verificationStatus === "Verified"
                            ? "verified"
                            : skill.verificationStatus === "Inferred"
                              ? "champagne"
                              : "neutral"
                        }
                      >
                        {skill.verificationStatus}
                      </Badge>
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
              {initialData.skillCompetencies.length > 7 && (
                <button
                  type="button"
                  onClick={() => setShowAllSkills((p) => !p)}
                  className="text-xs font-medium text-[#C6B99F] hover:underline"
                >
                  {showAllSkills
                    ? "Show fewer skills"
                    : `Show all ${initialData.skillCompetencies.length} skills`}
                </button>
              )}
            </div>
          )}
        </Card>

        <Card padding="md" className="space-y-3.5 lg:col-span-6">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
              Domain Benchmarks
            </h2>
            <p className="mt-0.5 text-xs text-[#8E8C86]">
              Your domain averages vs. target goals for{" "}
              {initialData.user.targetRole}
            </p>
          </div>

          <BenchmarkComparisonChart data={initialData.domainBenchmarks} />
        </Card>
      </motion.section>

      {/* Row 4: Core Strengths (6 cols) + Skills to Improve (6 cols) */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        <Card padding="md" className="space-y-3.5 lg:col-span-6">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#F5F3EE]">
              <CheckCircle2
                className="h-4 w-4 text-[#91A58C]"
                strokeWidth={1.6}
              />
              Strongest Skills
            </h2>
            <p className="mt-0.5 text-xs text-[#8E8C86]">
              Skills scoring 60/100 or higher
            </p>
          </div>

          {initialData.coreStrengths.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#292929] bg-[#111111]/75 px-3.5 py-2.5 text-xs text-[#8E8C86]">
              No skills scored 60+ yet — solve a coding challenge or practice
              interview to build verified strengths.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {initialData.coreStrengths.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#91A58C]/25 bg-[#111111] p-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F5F3EE]">
                      {item.name}
                    </span>
                    <span className="font-mono font-medium tabular-nums text-[#91A58C]">
                      {item.score}/100
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#8E8C86]">
                    {item.domain} · {item.verificationStatus}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card padding="md" className="space-y-3.5 lg:col-span-6">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#F5F3EE]">
              <AlertTriangle
                className="h-4 w-4 text-[#C6A56B]"
                strokeWidth={1.6}
              />
              Skills to Improve
            </h2>
            <p className="mt-0.5 text-xs text-[#8E8C86]">
              Skills currently below your target job score
            </p>
          </div>

          {initialData.growthAreas.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#292929] bg-[#111111]/75 px-3.5 py-2.5 text-xs text-[#8E8C86]">
              {initialData.summary.totalSkillsCount === 0
                ? "Add your work or take a test to see which skills need focus."
                : "All tracked skills currently meet your target job goals."}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {initialData.growthAreas.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#C6A56B]/25 bg-[#111111] p-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F5F3EE]">
                      {item.name}
                    </span>
                    <span className="font-mono font-medium tabular-nums text-[#C6A56B]">
                      {item.gap} pts gap
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#8E8C86]">
                    {item.score} vs {item.targetBenchmark} target · {item.domain}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </motion.section>

      {/* Row 5: Activity History (7 cols) + Recommendations & Methodology (5 cols) */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        <Card padding="md" className="space-y-3.5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#292929] pb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Activity History
              </h2>
              <p className="mt-0.5 text-xs text-[#8E8C86]">
                Coding submissions, workplace assessments, interviews &amp; proof
              </p>
            </div>
            <Badge variant="neutral">
              {initialData.historicalLog.length} entries
            </Badge>
          </div>

          {initialData.historicalLog.length === 0 ? (
            <EmptyState
              compact
              icon={Code2}
              title="No activity recorded yet"
              description="Submit a coding problem, finish a mock interview, or upload project proof to see your evaluation log."
            />
          ) : (
            <div className="divide-y divide-[#292929]">
              {(showAllHistory
                ? initialData.historicalLog
                : initialData.historicalLog.slice(0, 8)
              ).map((row) => (
                <Link
                  key={row.id}
                  href={row.href}
                  className="flex items-center justify-between gap-3 py-2 text-xs transition-colors hover:bg-[#1D1D1D]/50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#F5F3EE]">
                      {row.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8E8C86]">
                      {row.modality} ·{" "}
                      {new Date(row.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <Badge
                      variant={
                        row.status === "Passed" ||
                        row.status === "Graded" ||
                        row.status === "Verified"
                          ? "verified"
                          : "neutral"
                      }
                    >
                      {row.status}
                    </Badge>
                    <span className="font-mono font-medium tabular-nums text-[#C6B99F]">
                      {row.scoreLabel}
                    </span>
                  </div>
                </Link>
              ))}
              {initialData.historicalLog.length > 8 && (
                <div className="pt-2.5">
                  <button
                    type="button"
                    onClick={() => setShowAllHistory((p) => !p)}
                    className="text-xs font-medium text-[#C6B99F] hover:underline"
                  >
                    {showAllHistory
                      ? "Show fewer entries"
                      : `Show all ${initialData.historicalLog.length} entries`}
                  </button>
                </div>
              )}
            </div>
          )}
        </Card>

        <Card padding="md" className="space-y-3.5 lg:col-span-5">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
              Next Recommended Steps
            </h2>
            <p className="mt-0.5 text-xs text-[#8E8C86]">
              Focused actions to raise readiness and close verified gaps
            </p>
          </div>

          <div className="space-y-3">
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
                    className="h-3.5 w-3.5 shrink-0 text-[#8E8C86] group-hover:text-[#C6B99F]"
                    strokeWidth={1.6}
                  />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#999999]">
                  {rec.rationale}
                </p>
                <Badge variant="champagne" className="mt-2">
                  {rec.impactLabel}
                </Badge>
              </Link>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-[#292929] pt-4">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#C6B99F]">
              <Info className="h-3.5 w-3.5" />
              How scores are calculated
            </p>
            {initialData.methodologyNotes.map((note) => (
              <p
                key={note.metric}
                className="text-[11px] leading-relaxed text-[#999999]"
              >
                <strong className="text-[#F5F3EE]">{note.metric}:</strong>{" "}
                {note.formula}
              </p>
            ))}
            <p className="pt-1 text-[11px] leading-relaxed text-[#8E8C86]">
              Capabl analytics are AI-assisted evaluations based on your work —
              not formal degrees or official certifications.
            </p>
          </div>
        </Card>
      </motion.section>
    </motion.div>
  );
}
