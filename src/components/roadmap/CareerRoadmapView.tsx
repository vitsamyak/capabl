"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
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
import AnimatedContent from "@/components/AnimatedContent";
import CountUp from "@/components/CountUp";
import { ReadinessRing } from "@/components/charts/ReadinessRing";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { ROADMAP_TARGET_ROLES } from "@/lib/validation";
import type { RoadmapWorkspaceSnapshot } from "@/lib/roadmap/engine";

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
  const [regenerating, setRegenerating] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  async function handleRegenerate(nextRole = selectedRole, nextHours = weeklyHours) {
    setRegenerating(true);
    setErrorMessage(null);
    setFeedbackMessage(null);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: nextRole,
          weeklyHours: nextHours,
          regenerate: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMessage(json.error || "Unable to regenerate Career Roadmap.");
        return;
      }
      setData(json);
      const activeIds = (json as RoadmapWorkspaceSnapshot).roadmap.milestones
        .filter((m) => m.status === "in_progress")
        .map((m) => m.id);
      const firstId = (json as RoadmapWorkspaceSnapshot).roadmap.milestones[0]?.id;
      setExpandedIds(activeIds.length > 0 ? activeIds : firstId ? [firstId] : []);
      setFeedbackMessage(
        `Roadmap recalibrated for ${nextRole} at ${nextHours} hrs/week.`
      );
    } catch {
      setErrorMessage("Network error while regenerating Career Roadmap.");
    } finally {
      setRegenerating(false);
    }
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
          "Milestone completed — Twin activity & readiness score updated."
        );
      }
    } catch {
      setErrorMessage("Network error while updating milestone checklist.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  const gapPercentRemaining = Math.max(0, 100 - data.readinessScore);

  return (
    <div className="space-y-6">
      {/* Row 1: Top Hero & Role Calibration (8 cols) + Readiness Gauge (4 cols) */}
      <AnimatedContent distance={14} duration={0.4} trigger="mount">
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-6 rounded-xl border border-[#292929] bg-[#171717] p-6 lg:col-span-8">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-md border border-[#C6B99F]/35 bg-[#C6B99F]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#C6B99F]">
                    Adaptive Path
                  </span>
                  <span className="text-xs text-[#707070]">
                    Synced{" "}
                    {new Date(data.lastSyncedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>

                <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
                  Career Roadmap
                </h1>
                <p className="mt-1 max-w-xl text-sm text-[#999999]">
                  Evidence-calibrated milestone sequence bridging your current Digital Twin gaps to target role benchmarks.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#999999]">
                    Target Job Role
                  </span>
                  <select
                    aria-label="Target Job Role"
                    value={selectedRole}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSelectedRole(next);
                      void handleRegenerate(next, weeklyHours);
                    }}
                    className="h-9 min-w-[220px] rounded-md border border-[#292929] bg-[#1D1D1D] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                  >
                    {roleOptions.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="font-medium text-[#999999]">Pace</span>
                  <select
                    aria-label="Weekly Pace"
                    value={weeklyHours}
                    onChange={(e) => {
                      const nextHrs = Number(e.target.value);
                      setWeeklyHours(nextHrs);
                      void handleRegenerate(selectedRole, nextHrs);
                    }}
                    className="h-9 rounded-md border border-[#292929] bg-[#1D1D1D] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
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
                  onClick={() => handleRegenerate()}
                  disabled={regenerating}
                >
                  <RefreshCw
                    className={cn("h-3.5 w-3.5", regenerating && "animate-spin")}
                    strokeWidth={1.6}
                  />
                  {regenerating ? "Syncing..." : "Regenerate"}
                </Button>
              </div>
            </div>

            {/* Timeline Summary Strip */}
            <div className="grid grid-cols-1 gap-4 border-t border-[#292929] pt-5 sm:grid-cols-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <Clock className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.06em] text-[#707070]">
                    Estimated Timeline
                  </p>
                  <p className="font-display text-base font-semibold tabular-nums text-[#F5F3EE]">
                    <CountUp to={data.roadmap.estimatedWeeks} suffix=" Weeks" />
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <Flag className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.06em] text-[#707070]">
                    Milestones
                  </p>
                  <p className="font-display text-base font-semibold tabular-nums text-[#F5F3EE]">
                    {data.roadmap.completedMilestones} of{" "}
                    {data.roadmap.totalMilestones} Completed
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                  <Zap className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.06em] text-[#707070]">
                    Weekly Pace
                  </p>
                  <p className="font-display text-base font-semibold tabular-nums text-[#F5F3EE]">
                    {data.roadmap.weeklyHours} hrs / week
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Role Readiness Ring */}
          <div className="flex flex-col items-center justify-between rounded-xl border border-[#292929] bg-[#171717] p-6 text-center lg:col-span-4">
            <div className="flex w-full items-center justify-between">
              <span className="font-display text-sm font-semibold text-[#F5F3EE]">
                Readiness Score
              </span>
              <ShieldCheck
                className="h-4 w-4 text-[#91A58C]"
                strokeWidth={1.6}
              />
            </div>

            <div className="my-3">
              <ReadinessRing
                value={data.readinessScore}
                suffix="%"
                label="Match"
                size={148}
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
          </div>
        </section>
      </AnimatedContent>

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
      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left 4 Columns: Skill Gap Analysis */}
        <div className="space-y-4 rounded-xl border border-[#292929] bg-[#171717] p-5 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Skill Gap Analysis
              </h2>
              <p className="mt-0.5 text-xs text-[#707070]">
                Required vs. current Twin competencies
              </p>
            </div>
            <span
              className={cn(
                "rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums",
                data.skillGapAnalysis.totalGaps > 0
                  ? "border-[#C77D75]/35 bg-[#C77D75]/10 text-[#C77D75]"
                  : "border-[#91A58C]/35 bg-[#91A58C]/10 text-[#91A58C]"
              )}
            >
              {data.skillGapAnalysis.totalGaps} Gaps
            </span>
          </div>

          {/* All / Missing / Acquired Filter Bar */}
          <div
            role="tablist"
            aria-label="Filter skill gaps"
            className="inline-flex w-full rounded-md border border-[#292929] bg-[#111111] p-1"
          >
            {(
              [
                { key: "all", label: "All" },
                { key: "missing", label: "Missing" },
                { key: "acquired", label: "Acquired" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={gapFilter === tab.key}
                onClick={() => setGapFilter(tab.key)}
                className={cn(
                  "flex-1 rounded px-3 py-1.5 text-xs font-medium transition-colors",
                  gapFilter === tab.key
                    ? "bg-[#1D1D1D] text-[#C6B99F]"
                    : "text-[#707070] hover:text-[#F5F3EE]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Filtered Gap Cards */}
          <div className="space-y-2.5">
            {filteredGaps.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#707070]">
                No skills match this filter category.
              </p>
            ) : (
              filteredGaps.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#292929] bg-[#111111] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium text-[#F5F3EE]">
                      {item.name}
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium",
                        item.status === "Verified"
                          ? "border-[#91A58C]/35 bg-[#91A58C]/10 text-[#91A58C]"
                          : item.status === "Partial"
                            ? "border-[#C6A56B]/35 bg-[#C6A56B]/10 text-[#C6A56B]"
                            : "border-[#C77D75]/35 bg-[#C77D75]/10 text-[#C77D75]"
                      )}
                    >
                      {item.status}
                    </span>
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
                    className="mt-2.5"
                  />

                  <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums text-[#707070]">
                    <span>Current: {item.currentScore}%</span>
                    <span>Target: {item.targetBenchmark}%</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right 8 Columns: Interactive Connected Milestone Timeline */}
        <div className="space-y-5 rounded-xl border border-[#292929] bg-[#171717] p-5 lg:col-span-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                Interactive Milestone Timeline
              </h2>
              <p className="mt-0.5 text-xs text-[#707070]">
                Expand any milestone to complete verified tasks and launch recommended CAPABL drills.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#707070]">Overall Progress</span>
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
                        <span className="text-[11px] font-mono text-[#707070]">
                          {milestone.timeframe}
                        </span>
                        <span
                          className={cn(
                            "rounded border px-2 py-0.5 text-[10px] font-medium",
                            isCompleted
                              ? "border-[#91A58C]/35 bg-[#91A58C]/10 text-[#91A58C]"
                              : isInProgress
                                ? "border-[#C6B99F]/35 bg-[#C6B99F]/10 text-[#C6B99F]"
                                : "border-[#292929] bg-[#1D1D1D] text-[#707070]"
                          )}
                        >
                          {isCompleted
                            ? "Completed"
                            : isInProgress
                              ? "In Progress"
                              : "Upcoming"}
                        </span>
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
                          "h-4 w-4 text-[#707070] transition-transform duration-200",
                          expanded && "rotate-180 text-[#C6B99F]"
                        )}
                        strokeWidth={1.6}
                      />
                    </div>
                  </button>

                  {expanded && (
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
                                  "text-xs leading-relaxed",
                                  task.completed
                                    ? "text-[#707070] line-through"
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
                          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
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
                                  className="h-3 w-3 text-[#707070]"
                                  strokeWidth={1.6}
                                />
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>

          <p className="border-t border-[#292929] pt-3 text-[11px] leading-relaxed text-[#707070]">
            CAPABL learning roadmaps and readiness scores reflect evidence-linked evaluations against role heuristics and are not formal accreditations.
          </p>
        </div>
      </section>
    </div>
  );
}
