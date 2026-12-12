"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Code2,
  Flag,
  RefreshCw,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { ReadinessRing } from "@/components/charts/ReadinessRing";
import BlurText from "@/components/BlurText";
import CountUp from "@/components/CountUp";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { IntegrationSyncBanner } from "@/components/ui/IntegrationSyncBanner";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { ProgressBar } from "@/components/ui/progress";
import {
  EditorialText,
  PageHeading,
} from "@/components/ui/Typography";
import { useIntegrationSync } from "@/hooks/useIntegrationSync";
import { MOTION_SPRING } from "@/lib/motion/tokens";
import {
  accordionReveal,
  staggerContainer,
  staggerItem,
} from "@/lib/motion/variants";
import type { RoadmapWorkspaceSnapshot } from "@/lib/roadmap/engine";
import { getSyncStateLabel, isSyncInProgress } from "@/lib/sync/lifecycle";
import { cn } from "@/lib/utils";
import { ROADMAP_TARGET_ROLES } from "@/lib/validation";

interface CareerRoadmapViewProps {
  initialData: RoadmapWorkspaceSnapshot;
}

type GapFilter = "all" | "missing" | "acquired";

export function CareerRoadmapView({ initialData }: CareerRoadmapViewProps) {
  const [data, setData] = useState<RoadmapWorkspaceSnapshot>(initialData);
  const [selectedRole, setSelectedRole] = useState<string>(
    initialData.targetRole
  );
  const [weeklyHours, setWeeklyHours] = useState<number>(
    initialData.roadmap.weeklyHours
  );
  const [gapFilter, setGapFilter] = useState<GapFilter>("all");
  const [expandedIds, setExpandedIds] = useState<string[]>(() => {
    const active = initialData.roadmap.milestones
      .filter((m) => m.status === "in_progress")
      .map((m) => m.id);
    if (active.length > 0) return active;
    const first = initialData.roadmap.milestones[0]?.id;
    return first ? [first] : [];
  });
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialData.aiError ?? null
  );
  const [confirmReplace, setConfirmReplace] = useState<{
    nextRole: string;
    nextHours: number;
  } | null>(null);
  const lastRegenParamsRef = useRef<{ nextRole: string; nextHours: number }>({
    nextRole: initialData.targetRole,
    nextHours: initialData.roadmap.weeklyHours,
  });

  const { records: syncRecords, runSync } = useIntegrationSync({
    platforms: ["roadmap"],
    initialSeeds: {
      roadmap: {
        lastSyncedAt: initialData.lastSyncedAt,
        lastSyncedCount: initialData.roadmap.totalMilestones,
        lastSyncedSummary: `${initialData.roadmap.totalMilestones} milestones for ${initialData.targetRole}`,
      },
    },
  });

  const regenerating = isSyncInProgress(syncRecords.roadmap.state);

  const roleOptions = useMemo(() => {
    const set = new Set<string>(ROADMAP_TARGET_ROLES);
    if (data.targetRole) set.add(data.targetRole);
    return Array.from(set);
  }, [data.targetRole]);

  const filteredGaps = useMemo(() => {
    if (gapFilter === "all") return data.skillGapAnalysis.items;
    return data.skillGapAnalysis.items.filter(
      (item) => item.filterGroup === gapFilter
    );
  }, [data.skillGapAnalysis.items, gapFilter]);

  function toggleExpanded(milestoneId: string) {
    setExpandedIds((prev) =>
      prev.includes(milestoneId)
        ? prev.filter((id) => id !== milestoneId)
        : [...prev, milestoneId]
    );
  }

  function requestRegenerate(nextRole = selectedRole, nextHours = weeklyHours) {
    if (
      data.roadmap.completedTasks > 0 &&
      data.roadmap.milestones.length > 0 &&
      !confirmReplace
    ) {
      setConfirmReplace({ nextRole, nextHours });
      return;
    }
    setConfirmReplace(null);
    void handleRegenerate(nextRole, nextHours);
  }

  async function handleRegenerate(nextRole = selectedRole, nextHours = weeklyHours) {
    setConfirmReplace(null);
    lastRegenParamsRef.current = { nextRole, nextHours };
    setErrorMessage(null);
    setFeedbackMessage(null);

    await runSync(
      "roadmap",
      async ({ signal, setStage }) => {
        setStage("connecting", `Connecting to roadmap planner for ${nextRole}...`);
        const res = await fetch("/api/roadmap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetRole: nextRole,
            weeklyHours: nextHours,
            regenerate: true,
          }),
          signal,
        });
        setStage("syncing", "Analyzing skill gaps and weekly milestones...");
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json.error || "Could not update your learning plan.");
        }
        setStage("processing", "Saving updated milestones to your profile...");
        const nextSnapshot = json as RoadmapWorkspaceSnapshot;
        setData(nextSnapshot);
        const activeIds = nextSnapshot.roadmap.milestones
          .filter((m) => m.status === "in_progress")
          .map((m) => m.id);
        const firstId = nextSnapshot.roadmap.milestones[0]?.id;
        setExpandedIds(activeIds.length > 0 ? activeIds : firstId ? [firstId] : []);
        return nextSnapshot;
      },
      {
        timeoutMs: 60_000,
        syncedCount: (snap) => snap.roadmap.totalMilestones,
        completedMessage: (snap) =>
          `Updated ${snap.roadmap.totalMilestones} milestones for ${nextRole} at ${nextHours} hrs/week.`,
      }
    );
  }

  async function handleToggleTask(
    milestoneId: string,
    taskId: string,
    nextCompleted: boolean
  ) {
    setUpdatingTaskId(taskId);
    setErrorMessage(null);
    setFeedbackMessage(null);

    try {
      const res = await fetch("/api/roadmap/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, completed: nextCompleted }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMessage(json.error || "Unable to save task completion.");
        return;
      }

      setData((prev) => {
        const nextMilestones = prev.roadmap.milestones.map((m) => {
          if (m.id !== milestoneId) return m;
          const nextTasks = m.tasks.map((t) =>
            t.id === taskId ? { ...t, completed: nextCompleted } : t
          );
          return {
            ...m,
            status: json.milestoneStatus ?? m.status,
            tasks: nextTasks,
          };
        });

        const completedMilestones = nextMilestones.filter(
          (m) => m.status === "completed"
        ).length;

        return {
          ...prev,
          readinessScore:
            typeof json.readinessScore === "number"
              ? json.readinessScore
              : prev.readinessScore,
          overallScore:
            typeof json.overallScore === "number"
              ? json.overallScore
              : prev.overallScore,
          lastSyncedAt: new Date().toISOString(),
          roadmap: {
            ...prev.roadmap,
            completedMilestones,
            completedTasks: json.completedTasks ?? prev.roadmap.completedTasks,
            totalTasks: json.totalTasks ?? prev.roadmap.totalTasks,
            progressPercent:
              typeof json.progressPercent === "number"
                ? json.progressPercent
                : prev.roadmap.progressPercent,
            milestones: nextMilestones,
          },
        };
      });

      if (json.milestoneStatus === "completed") {
        setFeedbackMessage(
          "Goal completed — your readiness score has been updated."
        );
      }
    } catch {
      setErrorMessage("Connection error while saving your task update.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  const gapPercentRemaining = Math.max(0, 100 - data.readinessScore);

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Row 1: Top Hero & Role Calibration (8 cols) + Readiness Gauge (4 cols) */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        <InteractiveCard
          padding="md"
          featured
          className="flex flex-col justify-between gap-4 lg:col-span-8"
        >
          <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="champagne" dot>
                  Personal Study Plan
                </Badge>
                <span className="text-xs text-[#8E8C86]">
                  Updated{" "}
                  {new Date(data.lastSyncedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>

              <PageHeading as="h1" className="mt-2">
                <span className="sr-only">Learning Plan</span>
                <span
                  aria-hidden="true"
                  className="inline-flex flex-wrap items-baseline gap-x-2"
                >
                  <BlurText
                    as="span"
                    text="Learning"
                    delay={28}
                    animateBy="words"
                    direction="top"
                    trigger="load"
                    className="inline-flex font-display"
                  />
                  <EditorialText tone="champagne">Plan</EditorialText>
                </span>
              </PageHeading>
              <p className="type-body-sm mt-1 max-w-xl text-[#999999]">
                A step-by-step weekly plan calibrated around the exact skill gaps
                for your target role.
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-2.5">
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#999999]">
                  Target Job Role (or enter custom role)
                </span>
                <input
                  aria-label="Target Job Role"
                  list="capabl-roadmap-roles"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  placeholder="e.g. Security Infrastructure Engineer"
                  className="h-9 min-w-[235px] rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                />
                <datalist id="capabl-roadmap-roles">
                  {roleOptions.map((role) => (
                    <option key={role} value={role} />
                  ))}
                </datalist>
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[#999999]">Pace</span>
                <select
                  aria-label="Weekly Pace"
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="h-9 rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                >
                  <option value={4}>4 hrs / wk</option>
                  <option value={8}>8 hrs / wk</option>
                  <option value={12}>12 hrs / wk</option>
                  <option value={16}>16 hrs / wk</option>
                </select>
              </label>

              <Button
                type="button"
                variant="secondary"
                size="default"
                onClick={() => requestRegenerate()}
                disabled={regenerating || selectedRole.trim().length < 2}
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", regenerating && "animate-spin")}
                  strokeWidth={1.6}
                />
                {regenerating
                  ? getSyncStateLabel(syncRecords.roadmap.state)
                  : "Refresh Plan"}
              </Button>
            </div>
          </div>

          {confirmReplace && (
            <div className="rounded-lg border border-[#C6A56B]/40 bg-[#C6A56B]/10 p-4 text-xs text-[#F5F3EE]">
              <p className="font-semibold text-[#C6A56B]">
                Replace current learning plan?
              </p>
              <p className="mt-1 text-[#D8D4CC]">
                You have {data.roadmap.completedTasks} checked task(s) in your
                current plan. Creating a new plan for &ldquo;
                {confirmReplace.nextRole}&rdquo; will clear those checkboxes.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    void handleRegenerate(
                      confirmReplace.nextRole,
                      confirmReplace.nextHours
                    )
                  }
                >
                  Replace Plan
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmReplace(null)}
                >
                  Keep Existing Plan
                </Button>
              </div>
            </div>
          )}

          {/* Timeline Summary Strip */}
          <div className="grid grid-cols-1 gap-4 border-t border-[#292929] pt-5 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#292929] bg-[#111111] text-[#C6B99F]">
                <Clock className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                  Estimated Timeline
                </p>
                <p className="font-display text-base font-semibold tabular-nums text-[#F5F3EE]">
                  <CountUp to={data.roadmap.estimatedWeeks} suffix=" Weeks" />
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#292929] bg-[#111111] text-[#C6B99F]">
                <Flag className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                  Milestones
                </p>
                <p className="font-display text-base font-semibold tabular-nums text-[#F5F3EE]">
                  {data.roadmap.completedMilestones} of{" "}
                  {data.roadmap.totalMilestones} Completed
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#292929] bg-[#111111] text-[#C6B99F]">
                <Zap className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                  Weekly Pace
                </p>
                <p className="font-display text-base font-semibold tabular-nums text-[#F5F3EE]">
                  {data.roadmap.weeklyHours} hrs / week
                </p>
              </div>
            </div>
          </div>
        </InteractiveCard>

        {/* Right 4 Columns: Role Readiness Ring */}
        <InteractiveCard
          padding="lg"
          className="flex flex-col items-center justify-between text-center lg:col-span-4"
        >
          <div className="flex w-full items-center justify-between">
            <span className="font-display text-sm font-semibold text-[#F5F3EE]">
              How Ready You Are
            </span>
            <ShieldCheck className="h-4 w-4 text-[#91A58C]" strokeWidth={1.6} />
          </div>

          <div className="my-3">
            <ReadinessRing
              value={data.readinessScore}
              suffix="%"
              label="Match"
              size={148}
              tone={data.readinessScore >= 75 ? "sage" : "champagne"}
            />
          </div>

          <p className="text-xs leading-relaxed text-[#999999]">
            You are{" "}
            <span className="font-medium tabular-nums text-[#F5F3EE]">
              {gapPercentRemaining}% away
            </span>{" "}
            from full readiness for{" "}
            <span className="text-[#C6B99F]">{data.targetRole}</span>.
          </p>
        </InteractiveCard>
      </motion.section>

      <IntegrationSyncBanner
        record={syncRecords.roadmap}
        onRetry={() =>
          void handleRegenerate(
            lastRegenParamsRef.current.nextRole,
            lastRegenParamsRef.current.nextHours
          )
        }
      />

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-[#C77D75]/40 bg-[#C77D75]/10 px-4 py-3 text-sm text-[#C77D75]"
        >
          {errorMessage}
        </div>
      )}

      {feedbackMessage && !errorMessage && (
        <div className="flex items-center gap-2 rounded-lg border border-[#91A58C]/35 bg-[#91A58C]/10 px-4 py-2.5 text-xs text-[#91A58C]">
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.6} />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* Row 2: Skill Gap Analysis (4 cols) + Connected Milestone Timeline (8 cols) */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        {/* Left 4 Columns: Skill Gap Analysis */}
        <Card padding="md" className="space-y-3.5 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Skills You Need to Build
              </h2>
              <p className="mt-0.5 text-xs text-[#8E8C86]">
                Your current score vs. target job goal
              </p>
            </div>
            <Badge
              variant={
                data.skillGapAnalysis.totalGaps > 0 ? "danger" : "verified"
              }
            >
              {data.skillGapAnalysis.totalGaps} Gaps
            </Badge>
          </div>

          {/* All / Missing / Acquired Filter Bar with Motion Pill */}
          <div
            role="tablist"
            aria-label="Filter skill gaps"
            className="inline-flex w-full rounded-lg border border-[#292929] bg-[#111111] p-1"
          >
            {(
              [
                { key: "all", label: "All" },
                { key: "missing", label: "Missing" },
                { key: "acquired", label: "Acquired" },
              ] as const
            ).map((tab) => {
              const active = gapFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setGapFilter(tab.key)}
                  className={cn(
                    "relative flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "text-[#0B0B0B]"
                      : "text-[#8E8C86] hover:text-[#F5F3EE]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="roadmap-gap-tab-pill"
                      transition={MOTION_SPRING.indicator}
                      className="absolute inset-0 rounded-md bg-[#C6B99F]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Filtered Gap Cards */}
          <div className="space-y-2">
            {filteredGaps.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#8E8C86]">
                No skills match this filter category.
              </p>
            ) : (
              filteredGaps.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#292929] bg-[#111111] px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium text-[#F5F3EE]">
                      {item.name}
                    </span>
                    <Badge
                      variant={
                        item.status === "Verified"
                          ? "verified"
                          : item.status === "Partial"
                            ? "warning"
                            : "danger"
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>

                  <ProgressBar
                    value={item.currentScore}
                    tone={
                      item.status === "Verified"
                        ? "sage"
                        : item.status === "Partial"
                          ? "warning"
                          : "danger"
                    }
                    className="mt-1.5"
                  />

                  <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] tabular-nums text-[#8E8C86]">
                    <span>Current: {item.currentScore}%</span>
                    <span>Target: {item.targetBenchmark}%</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Right 8 Columns: Interactive Connected Milestone Timeline */}
        <Card padding="md" className="space-y-4 lg:col-span-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Weekly Goals &amp; Tasks
              </h2>
              <p className="mt-0.5 text-xs text-[#8E8C86]">
                Open any goal to check off tasks and jump straight into practice
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#8E8C86]">Overall Progress</span>
              <span className="font-mono font-semibold tabular-nums text-[#C6B99F]">
                {data.roadmap.progressPercent}%
              </span>
            </div>
          </div>

          <ProgressBar value={data.roadmap.progressPercent} tone="champagne" />

          {/* Vertical Connected Timeline */}
          <div className="relative space-y-4 pl-6 before:absolute before:bottom-3 before:left-[11px] before:top-3 before:w-[2px] before:bg-[#292929] before:content-['']">
            {data.roadmap.milestones.map((milestone, index) => {
              const expanded = expandedIds.includes(milestone.id);
              const doneTasks = milestone.tasks.filter((t) => t.completed).length;
              const isCompleted = milestone.status === "completed";
              const isInProgress = milestone.status === "in_progress";

              return (
                <motion.div
                  key={milestone.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: index * 0.04 }}
                  className={cn(
                    "relative rounded-xl border bg-[#111111] transition-colors",
                    isInProgress
                      ? "border-[#C6B99F]/50"
                      : isCompleted
                        ? "border-[#91A58C]/35"
                        : "border-[#292929]"
                  )}
                >
                  {/* Timeline Node Marker */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -left-[21px] top-6 h-3.5 w-3.5 rounded-full border-2 border-[#171717]",
                      isCompleted
                        ? "bg-[#91A58C]"
                        : isInProgress
                          ? "bg-[#C6B99F]"
                          : "bg-[#292929]"
                    )}
                  />

                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => toggleExpanded(milestone.id)}
                    className="flex w-full items-center justify-between gap-4 p-4 text-left"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-[#8E8C86]">
                          {milestone.timeframe}
                        </span>
                        <Badge
                          variant={
                            isCompleted
                              ? "verified"
                              : isInProgress
                                ? "champagne"
                                : "neutral"
                          }
                        >
                          {isCompleted
                            ? "Completed"
                            : isInProgress
                              ? "In Progress"
                              : "Upcoming"}
                        </Badge>
                      </div>
                      <h3 className="font-display text-sm font-semibold text-[#F5F3EE]">
                        {milestone.title}
                      </h3>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span className="hidden font-mono text-xs tabular-nums text-[#999999] sm:inline">
                        {doneTasks} / {milestone.tasks.length} tasks
                      </span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 text-[#8E8C86] transition-transform duration-200",
                          expanded && "rotate-180 text-[#C6B99F]"
                        )}
                        strokeWidth={1.6}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div
                        key="content"
                        variants={accordionReveal}
                        initial="collapsed"
                        animate="expanded"
                        exit="collapsed"
                        className="overflow-hidden"
                      >
                        <div className="space-y-4 border-t border-[#292929] px-4 pb-4 pt-3.5">
                          {milestone.description && (
                            <p className="text-xs leading-relaxed text-[#999999]">
                              {milestone.description}
                            </p>
                          )}

                          {/* Persistent Task Checklist */}
                          <div className="space-y-2">
                            {milestone.tasks.map((task) => {
                              const isSaving = updatingTaskId === task.id;
                              return (
                                <label
                                  key={task.id}
                                  className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#292929] bg-[#171717] px-3 py-2.5 transition-colors hover:border-[#3D3D3D]"
                                >
                                  <input
                                    type="checkbox"
                                    checked={task.completed}
                                    disabled={isSaving}
                                    onChange={(e) =>
                                      handleToggleTask(
                                        milestone.id,
                                        task.id,
                                        e.target.checked
                                      )
                                    }
                                    className="mt-0.5 h-4 w-4 rounded border-[#292929] bg-[#1D1D1D] accent-[#C6B99F]"
                                  />
                                  <span
                                    className={cn(
                                      "text-xs leading-relaxed transition-colors",
                                      task.completed
                                        ? "text-[#8E8C86] line-through"
                                        : "text-[#F5F3EE]"
                                    )}
                                  >
                                    {task.title}
                                  </span>
                                </label>
                              );
                            })}
                          </div>

                          {/* Curated Study & Platform Action Links */}
                          {milestone.resources.length > 0 && (
                            <div className="space-y-2 pt-1">
                              <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8E8C86]">
                                Recommended Actions &amp; Resources
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {milestone.resources.map((res, rIdx) => (
                                  <Link
                                    key={rIdx}
                                    href={res.href}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-[#292929] bg-[#1D1D1D] px-3 py-1.5 text-xs text-[#F5F3EE] transition-colors hover:border-[#C6B99F]/60 hover:text-[#C6B99F]"
                                  >
                                    {res.kind === "arena" ? (
                                      <Code2
                                        className="h-3.5 w-3.5 text-[#C6B99F]"
                                        strokeWidth={1.6}
                                      />
                                    ) : (
                                      <BookOpen
                                        className="h-3.5 w-3.5 text-[#C6B99F]"
                                        strokeWidth={1.6}
                                      />
                                    )}
                                    <span>
                                      {res.title} ({res.duration})
                                    </span>
                                    <ArrowUpRight
                                      className="h-3 w-3 text-[#8E8C86]"
                                      strokeWidth={1.6}
                                    />
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>

          <p className="border-t border-[#292929] pt-3 text-[11px] leading-relaxed text-[#8E8C86]">
            Capabl learning plans and readiness scores are AI-assisted evaluations
            based on your work — not formal degrees or official certifications.
          </p>
        </Card>
      </motion.section>
    </motion.div>
  );
}
