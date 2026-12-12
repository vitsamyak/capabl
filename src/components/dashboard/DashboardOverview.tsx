"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Code2,
  Compass,
  FileText,
  FolderGit2,
  Layers,
  Mic,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import {
  VerificationSplitBar,
} from "@/components/charts/AnalyticsCharts";
import { ReadinessRing } from "@/components/charts/ReadinessRing";
import { SkillGrowthChart } from "@/components/charts/SkillGrowthChart";
import { BrandIcon } from "@/components/brand/BrandIcons";
import BlurText from "@/components/BlurText";
import CountUp from "@/components/CountUp";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { IntegrationSyncBanner } from "@/components/ui/IntegrationSyncBanner";
import {
  EditorialText,
  PageHeading,
  SectionTitle,
} from "@/components/ui/Typography";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { ProgressBar } from "@/components/ui/progress";
import { useIntegrationSync } from "@/hooks/useIntegrationSync";
import { MOTION_SPRING } from "@/lib/motion/tokens";
import { staggerContainer, staggerItem } from "@/lib/motion/variants";
import { getSyncStateLabel, isSyncInProgress } from "@/lib/sync/lifecycle";
import type { TwinDashboardSnapshot } from "@/lib/twin/engine";
import { cn } from "@/lib/utils";

interface DashboardOverviewProps {
  initialSnapshot: TwinDashboardSnapshot;
}

type EvalFilter = "all" | "Evidence" | "Technical" | "Interview";

export function DashboardOverview({ initialSnapshot }: DashboardOverviewProps) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [evalFilter, setEvalFilter] = useState<EvalFilter>("all");
  const [showScoreBreakdown, setShowScoreBreakdown] = useState(false);

  const { records: syncRecords, runSync } = useIntegrationSync({
    platforms: ["digital_twin"],
    initialSeeds: {
      digital_twin: {
        lastSyncedAt: initialSnapshot.twin.lastSyncedAt,
        lastSyncedCount: initialSnapshot.counts.skillsCount,
        lastSyncedSummary: `${initialSnapshot.counts.skillsCount} skills and ${initialSnapshot.counts.evidenceCount} work items scored`,
      },
    },
  });

  const syncing = isSyncInProgress(syncRecords.digital_twin.state);

  const verifiedCount = snapshot.skills.filter(
    (s) => s.verificationStatus === "Verified"
  ).length;
  const inferredCount = snapshot.skills.filter(
    (s) => s.verificationStatus === "Inferred"
  ).length;
  const unverifiedCount = Math.max(
    0,
    snapshot.skills.length - verifiedCount - inferredCount
  );

  const filteredEvaluations =
    evalFilter === "all"
      ? snapshot.recentEvaluations
      : snapshot.recentEvaluations.filter((item) => item.category === evalFilter);

  const readinessTone =
    snapshot.twin.readinessScore >= 75
      ? "Strong readiness"
      : snapshot.twin.readinessScore >= 50
        ? "Building readiness"
        : snapshot.twin.readinessScore > 0
          ? "Early progress"
          : "Not started yet";

  async function handleRecalculate() {
    await runSync(
      "digital_twin",
      async ({ signal, setStage }) => {
        setStage("connecting", "Connecting to your uploaded work and tests...");
        const res = await fetch("/api/twin/recalculate", {
          method: "POST",
          signal,
        });
        setStage("syncing", "Re-evaluating skills against your latest evidence...");
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(
            payload.error || "Unable to refresh your Digital Twin profile."
          );
        }
        setStage("processing", "Saving updated skill scores and readiness...");
        const data = (await res.json()) as {
          snapshot: TwinDashboardSnapshot;
        };
        if (data.snapshot) {
          setSnapshot(data.snapshot);
        }
        return data.snapshot;
      },
      {
        timeoutMs: 45_000,
        syncedCount: (snap) => snap?.counts.skillsCount ?? 0,
        completedMessage: (snap) =>
          snap
            ? `Refreshed ${snap.counts.skillsCount} skills · Readiness ${snap.twin.readinessScore}%.`
            : "Digital Twin score refreshed.",
      }
    );
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Editorial Overview Header */}
      <motion.section
        variants={staggerItem}
        className="capabl-surface-featured relative overflow-hidden rounded-xl border border-[#C6B99F]/25 bg-[#171717] p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(198,185,159,0.12)_0%,transparent_70%)]"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="champagne" dot>
                {snapshot.user.targetRole}
              </Badge>
              {snapshot.user.isPublic && snapshot.user.publicHandle && (
                <Link href={`/twin/${snapshot.user.publicHandle}`}>
                  <Badge variant="verified" dot className="hover:border-[#91A58C]">
                    Public Twin Live
                  </Badge>
                </Link>
              )}
              <span className="font-mono text-[11px] text-[#8E8C86]">
                {snapshot.twin.version}
              </span>
            </div>

            <PageHeading as="h1">
              <span className="sr-only">
                Welcome back, {snapshot.user.name}
              </span>
              <span
                aria-hidden="true"
                className="inline-flex flex-wrap items-baseline gap-x-2"
              >
                <BlurText
                  as="span"
                  text="Welcome back,"
                  delay={28}
                  animateBy="words"
                  direction="top"
                  trigger="load"
                  className="inline-flex font-display"
                />
                <EditorialText tone="champagne">
                  {snapshot.user.name}
                </EditorialText>
              </span>
            </PageHeading>

            <p className="type-body-sm max-w-2xl text-[#999999]">
              Your verified skill snapshot across resumes, GitHub work, practical
              coding assessments, and AI interviews.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/twin"
              className={buttonVariants({ variant: "secondary", size: "default" })}
            >
              <BrainCircuit className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
              Inspect Digital Twin
            </Link>
            <Button
              type="button"
              variant="default"
              size="default"
              onClick={handleRecalculate}
              disabled={syncing}
            >
              <RefreshCw
                className={cn("h-4 w-4", syncing && "animate-spin")}
                strokeWidth={1.7}
              />
              {syncing
                ? getSyncStateLabel(syncRecords.digital_twin.state)
                : "Refresh Scores"}
            </Button>
          </div>
        </div>
      </motion.section>

      <IntegrationSyncBanner
        record={syncRecords.digital_twin}
        onRetry={() => void handleRecalculate()}
      />

      {/* KPI Bento Strip */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <InteractiveCard padding="md" featured>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
              Overall Skill Score
            </span>
            <Sparkles className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-semibold tracking-[-0.012em] leading-[1.15] tabular-nums text-[#F5F3EE]">
              <CountUp to={snapshot.twin.overallScore} />
            </span>
            <span className="text-sm tabular-nums text-[#8E8C86]">/ 100</span>
          </div>
          <p className="mt-2 text-xs text-[#999999]">
            {snapshot.counts.skillsCount > 0
              ? `${snapshot.counts.skillsCount} tracked skills across 6 domains`
              : "Add proof or take a test to compute"}
          </p>
        </InteractiveCard>

        <InteractiveCard padding="md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
              Target Role Readiness
            </span>
            <Target className="h-4 w-4 text-[#91A58C]" strokeWidth={1.6} />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-semibold tracking-[-0.012em] leading-[1.15] tabular-nums text-[#C6B99F]">
              <CountUp to={snapshot.twin.readinessScore} suffix="%" />
            </span>
            <Badge
              variant={
                snapshot.twin.readinessScore >= 75
                  ? "verified"
                  : snapshot.twin.readinessScore > 0
                    ? "champagne"
                    : "neutral"
              }
            >
              {readinessTone}
            </Badge>
          </div>
          <p className="mt-2 truncate text-xs text-[#999999]">
            Calibrated for {snapshot.user.targetRole}
          </p>
        </InteractiveCard>

        <InteractiveCard padding="md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
              Tested Skills
            </span>
            <ShieldCheck className="h-4 w-4 text-[#91A58C]" strokeWidth={1.6} />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-semibold tracking-[-0.012em] leading-[1.15] tabular-nums text-[#F5F3EE]">
              <CountUp to={verifiedCount} />
            </span>
            <span className="text-sm tabular-nums text-[#8E8C86]">
              / {snapshot.counts.skillsCount} total
            </span>
          </div>
          <p className="mt-2 text-xs text-[#999999]">
            {inferredCount} from work · {unverifiedCount} unverified
          </p>
        </InteractiveCard>

        <InteractiveCard padding="md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
              Proof &amp; Evaluations
            </span>
            <FolderGit2 className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-semibold tracking-[-0.012em] leading-[1.15] tabular-nums text-[#F5F3EE]">
              <CountUp
                to={
                  snapshot.counts.evidenceCount +
                  snapshot.counts.assessmentsCount +
                  snapshot.counts.interviewsCount
                }
              />
            </span>
            <span className="text-xs text-[#8E8C86]">artifacts &amp; runs</span>
          </div>
          <p className="mt-2 text-xs text-[#999999]">
            {snapshot.counts.evidenceCount} proof ·{" "}
            {snapshot.counts.assessmentsCount} tests ·{" "}
            {snapshot.counts.interviewsCount} interviews
          </p>
        </InteractiveCard>
      </motion.section>

      {/* Main Bento Row: Domain & Verification Breakdown (8 cols) + Readiness Gauge & Growth (4 cols) */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        {/* Left 8 Columns: Domain Summary + Skill Proof Split */}
        <Card padding="md" className="space-y-5 lg:col-span-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <SectionTitle as="h2">
                Target Role Alignment &amp; Domain Coverage
              </SectionTitle>
              <p className="mt-0.5 text-xs text-[#8E8C86]">
                Domain averages compared against benchmarks for{" "}
                {snapshot.user.targetRole}
              </p>
            </div>
            <Link
              href="/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C6B99F] hover:underline"
            >
              Full Analytics
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.6} />
            </Link>
          </div>

          {snapshot.counts.skillsCount === 0 ? (
            <EmptyState
              compact
              icon={Compass}
              title="Your Digital Twin has no tracked skills yet"
              description="Upload your resume, connect GitHub, or take a coding assessment so CAPABL can map your verified strengths and gaps."
              action={
                <Link
                  href="/onboarding"
                  className={buttonVariants({ variant: "default", size: "sm" })}
                >
                  Add Your Work
                </Link>
              }
              secondaryAction={
                <Link
                  href="/arena"
                  className={buttonVariants({ variant: "secondary", size: "sm" })}
                >
                  Open Coding Arena
                </Link>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {snapshot.domains.map((domain) => {
                  const met =
                    domain.skillCount > 0 && domain.score >= domain.benchmark;
                  return (
                    <div
                      key={domain.domain}
                      className="rounded-lg border border-[#292929] bg-[#111111] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-[#F5F3EE]">
                          {domain.domain}
                        </span>
                        <span
                          className={cn(
                            "font-mono text-xs font-semibold tabular-nums",
                            met
                              ? "text-[#91A58C]"
                              : domain.skillCount > 0
                                ? "text-[#C6B99F]"
                                : "text-[#8E8C86]"
                          )}
                        >
                          {domain.skillCount > 0 ? `${domain.score}` : "—"}
                          <span className="text-[10px] font-normal text-[#8E8C86]">
                            /{domain.benchmark}
                          </span>
                        </span>
                      </div>
                      <ProgressBar
                        value={domain.score}
                        tone={met ? "sage" : domain.score > 0 ? "champagne" : "warning"}
                        className="mt-2.5"
                      />
                      <div className="mt-2 flex items-center justify-between text-[11px] text-[#8E8C86]">
                        <span>{domain.skillCount} tracked</span>
                        <span>{domain.verifiedCount} tested</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-[#292929] pt-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
                    Skill Proof Breakdown
                  </span>
                  <span className="text-[11px] text-[#8E8C86]">
                    Tested proof carries higher confidence than self-reported claims
                  </span>
                </div>
                <VerificationSplitBar
                  verified={verifiedCount}
                  inferred={inferredCount}
                  unverified={unverifiedCount}
                />
              </div>
            </>
          )}
        </Card>

        {/* Right 4 Columns: Readiness Ring + Growth Strip + Score Formula */}
        <InteractiveCard
          padding="lg"
          featured
          className="flex flex-col justify-between gap-5 lg:col-span-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Readiness Gauge
              </h2>
              <p className="text-xs text-[#8E8C86]">
                Evidence-weighted job match
              </p>
            </div>
            <Link
              href="/roadmap"
              className="text-xs font-medium text-[#C6B99F] hover:underline"
            >
              Study Plan →
            </Link>
          </div>

          <div className="flex justify-center py-1">
            <ReadinessRing
              value={snapshot.twin.readinessScore}
              label="Role Match"
              sublabel={readinessTone}
              size={156}
              tone={snapshot.twin.readinessScore >= 75 ? "sage" : "champagne"}
            />
          </div>

          <div className="space-y-2 border-t border-[#292929] pt-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
                Recent Score Trajectory
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[#C6B99F]">
                {snapshot.growthSeries.length} updates
              </span>
            </div>
            <SkillGrowthChart data={snapshot.growthSeries} />
          </div>

          {snapshot.twin.scoreBreakdown && (
            <div className="border-t border-[#292929] pt-3">
              <button
                type="button"
                onClick={() => setShowScoreBreakdown((prev) => !prev)}
                className="flex w-full items-center justify-between text-left text-xs font-medium text-[#C6B99F] hover:underline"
              >
                <span>How your score is calculated</span>
                <span>{showScoreBreakdown ? "Hide" : "Show"}</span>
              </button>
              {showScoreBreakdown && (
                <ul className="mt-2.5 space-y-1.5 rounded-lg border border-[#292929] bg-[#111111] p-3 text-[11px] leading-relaxed text-[#999999]">
                  {snapshot.twin.scoreBreakdown.steps.map((step) => (
                    <li key={step} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#91A58C]"
                        strokeWidth={1.6}
                      />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </InteractiveCard>
      </motion.section>

      {/* Row 2: Evaluation Ledger (7 cols) + Recommended Actions & Connected Work (5 cols) */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        {/* Evaluation & Activity Table */}
        <Card padding="md" className="space-y-3.5 lg:col-span-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#F5F3EE]">
                <Activity className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                Recent Evidence &amp; Evaluations
              </h2>
              <p className="mt-0.5 text-xs text-[#8E8C86]">
                Filter by uploaded work, coding tests, or mock interviews
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter recent evaluations"
              className="inline-flex rounded-lg border border-[#292929] bg-[#111111] p-1"
            >
              {(["all", "Evidence", "Technical", "Interview"] as const).map(
                (tab) => {
                  const active = evalFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setEvalFilter(tab)}
                      className={cn(
                        "relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                        active
                          ? "text-[#0B0B0B]"
                          : "text-[#8E8C86] hover:text-[#F5F3EE]"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="dashboard-eval-tab"
                          transition={MOTION_SPRING.indicator}
                          className="absolute inset-0 rounded-md bg-[#C6B99F]"
                        />
                      )}
                      <span className="relative z-10 capitalize">
                        {tab === "all" ? "All" : tab}
                      </span>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {filteredEvaluations.length === 0 ? (
            <EmptyState
              compact
              icon={Layers}
              title="No matching activity yet"
              description="Complete a coding challenge, workplace assessment, AI interview, or upload your work to see verified records here."
              action={
                <Link
                  href="/assessments"
                  className={buttonVariants({ variant: "secondary", size: "sm" })}
                >
                  Explore Assessments
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-[#292929] rounded-lg border border-[#292929] bg-[#111111]">
              {filteredEvaluations.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition-colors hover:bg-[#171717]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#F5F3EE]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8E8C86]">
                      {item.category} ·{" "}
                      {new Date(item.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <Badge
                      variant={
                        item.status === "Passed" ||
                        item.status === "Verified" ||
                        item.status === "Graded"
                          ? "verified"
                          : "neutral"
                      }
                    >
                      {item.status}
                    </Badge>
                    <span className="font-mono font-medium tabular-nums text-[#C6B99F]">
                      {item.scoreLabel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Right 5 Columns: Recommended Next Actions + Connected Work */}
        <div className="space-y-5 lg:col-span-5">
          <Card padding="md" className="space-y-3.5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Next Recommended Actions
              </h2>
              <p className="mt-0.5 text-xs text-[#8E8C86]">
                Highest-impact steps to turn potential into verified proof
              </p>
            </div>

            <div className="space-y-2.5">
              {snapshot.recommendedActions.map((action) => {
                const ActionIcon =
                  action.kind === "arena"
                    ? Code2
                    : action.kind === "interview"
                      ? Mic
                      : action.kind === "assessment"
                        ? Briefcase
                        : Sparkles;
                return (
                  <Link
                    key={action.id}
                    href={action.href}
                    className="group flex items-center justify-between gap-3 rounded-lg border border-[#292929] bg-[#111111] p-3.5 transition-colors hover:border-[#C6B99F]/50 hover:bg-[#1A1A1A]"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#292929] bg-[#171717] text-[#C6B99F]">
                        <ActionIcon className="h-4 w-4" strokeWidth={1.6} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#F5F3EE] group-hover:text-[#C6B99F]">
                          {action.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#999999]">
                          {action.meta}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#8E8C86] transition-transform group-hover:translate-x-0.5 group-hover:text-[#C6B99F]"
                      strokeWidth={1.6}
                    />
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card padding="md" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Connected Work &amp; Strengths
              </h2>
              <Link
                href="/onboarding"
                className="text-xs font-medium text-[#C6B99F] hover:underline"
              >
                Update Work
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="flex items-center gap-2.5 rounded-lg border border-[#292929] bg-[#111111] p-3">
                <BrandIcon
                  name="github"
                  size={16}
                  className={
                    snapshot.user.githubUsername
                      ? "text-[#F5F3EE]"
                      : "text-[#8E8C86]"
                  }
                />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.06em] text-[#8E8C86]">
                    GitHub
                  </p>
                  <p className="truncate font-medium text-[#F5F3EE]">
                    {snapshot.user.githubUsername
                      ? `@${snapshot.user.githubUsername}`
                      : "Not connected"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-lg border border-[#292929] bg-[#111111] p-3">
                <FileText
                  className={cn(
                    "h-4 w-4 shrink-0",
                    snapshot.user.resumeFileName
                      ? "text-[#C6B99F]"
                      : "text-[#8E8C86]"
                  )}
                  strokeWidth={1.6}
                />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.06em] text-[#8E8C86]">
                    Resume
                  </p>
                  <p className="truncate font-medium text-[#F5F3EE]">
                    {snapshot.user.resumeFileName || "Not uploaded"}
                  </p>
                </div>
              </div>
            </div>

            {snapshot.strengths.length > 0 && (
              <div className="space-y-2 border-t border-[#292929] pt-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
                  Top Strengths
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {snapshot.strengths.slice(0, 5).map((item) => (
                    <Badge key={item} variant="verified" size="sm">
                      {item}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {snapshot.weaknesses.length > 0 && (
              <div className="space-y-2 border-t border-[#292929] pt-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
                  Priority Growth Areas
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {snapshot.weaknesses.slice(0, 4).map((item) => (
                    <Badge key={item} variant="warning" size="sm">
                      {item}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      </motion.section>

      <p className="text-center text-[11px] text-[#8E8C86]">
        CAPABL readiness scores are AI-assisted evaluations anchored in your
        submitted work and tests — not formal degrees or official accreditations.
      </p>
    </motion.div>
  );
}
