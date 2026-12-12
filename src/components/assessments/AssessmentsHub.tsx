"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Code2,
  Loader2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { ReadinessRing } from "@/components/charts/ReadinessRing";
import BlurText from "@/components/BlurText";
import CountUp from "@/components/CountUp";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { ProgressBar } from "@/components/ui/progress";
import { EditorialText, PageHeading } from "@/components/ui/Typography";
import {
  AiStatusBadge,
  ConfirmActionDialog,
} from "@/components/ui/WorkspaceInteractions";
import type { WorkplaceEvaluationResult } from "@/lib/ai/evaluate-submission";
import {
  WORKPLACE_TASK_TYPES,
  type WorkplaceTaskType,
} from "@/lib/assessments/workplace-types";
import { MOTION_SPRING } from "@/lib/motion/tokens";
import {
  accordionReveal,
  staggerContainer,
  staggerItem,
} from "@/lib/motion/variants";
import { cn } from "@/lib/utils";

export interface AssessmentChallengeSummary {
  id: string;
  slug: string;
  ownerUserId?: string | null;
  title: string;
  kind: string;
  difficulty: string;
  prompt: string;
  constraints: {
    domain?: string;
    skillName?: string;
    stakeholder?: string;
    contextBullets?: string[];
    rubricCriteria?: Array<{ name: string; weight: number; guidance: string }>;
    estimatedMinutes?: number;
  };
}

export interface SubmissionHistoryRow {
  id: string;
  challengeId: string;
  language: string;
  passedCount: number;
  totalCount: number;
  codeQualityScore: number | null;
  timeComplexity: string | null;
  spaceComplexity: string | null;
  aiFeedback: string | null;
  rubricBreakdown?: {
    criteriaScores?: Array<{ name: string; score: number; summary: string }>;
    strengths?: string[];
    improvements?: string[];
  } | null;
  provider?: string | null;
  aiProvider?: string | null;
  aiModel?: string | null;
  status: string;
  createdAt: string;
  challenge: {
    slug: string;
    title: string;
    kind: string;
    difficulty: string;
  };
}

type HubTab = "all" | "coding" | "workplace" | "history";

export function AssessmentsHub({
  challenges,
  initialSubmissions,
}: {
  challenges: AssessmentChallengeSummary[];
  initialSubmissions: SubmissionHistoryRow[];
}) {
  const [tab, setTab] = useState<HubTab>("all");
  const [challengeList, setChallengeList] =
    useState<AssessmentChallengeSummary[]>(challenges);
  const [submissions, setSubmissions] =
    useState<SubmissionHistoryRow[]>(initialSubmissions);

  const codingChallenges = challengeList.filter((c) => c.kind === "coding");
  const workplaceScenarios = challengeList.filter((c) => c.kind === "workplace");

  const [genTaskType, setGenTaskType] =
    useState<WorkplaceTaskType>("architecture");
  const [genDifficulty, setGenDifficulty] = useState<"Easy" | "Medium" | "Hard">(
    "Medium"
  );
  const [generatingScenario, setGeneratingScenario] = useState(false);

  const [selectedSlug, setSelectedSlug] = useState<string>(
    workplaceScenarios[0]?.slug ?? ""
  );
  const [architectureChoice, setArchitectureChoice] = useState("");
  const [tradeoffs, setTradeoffs] = useState("");
  const [executionPlan, setExecutionPlan] = useState("");
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [evaluation, setEvaluation] =
    useState<WorkplaceEvaluationResult | null>(null);
  const [expandedSubmissionId, setExpandedSubmissionId] = useState<
    string | null
  >(null);

  const activeScenario =
    workplaceScenarios.find((s) => s.slug === selectedSlug) ??
    workplaceScenarios[0];

  const scoredSubmissions = submissions.filter(
    (s) => typeof s.codeQualityScore === "number"
  );
  const averageScore = scoredSubmissions.length
    ? Math.round(
        scoredSubmissions.reduce(
          (sum, s) => sum + (s.codeQualityScore ?? 0),
          0
        ) / scoredSubmissions.length
      )
    : 0;
  const verifiedPasses = submissions.filter(
    (s) => s.status === "passed"
  ).length;

  const readySectionsCount = [
    architectureChoice.trim().length >= 20,
    tradeoffs.trim().length >= 20,
    executionPlan.trim().length >= 20,
  ].filter(Boolean).length;
  const allSectionsReady = readySectionsCount === 3;

  async function handleGenerateCustomScenario() {
    setErrorMessage(null);
    setSuccessMessage(null);
    setGeneratingScenario(true);
    try {
      const res = await fetch("/api/assessments/workplace/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskType: genTaskType,
          difficulty: genDifficulty,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(
          data.error || "Unable to create a custom scenario right now."
        );
        return;
      }
      if (data.scenario) {
        setChallengeList((prev) => [data.scenario, ...prev]);
        setSelectedSlug(data.scenario.slug);
        setEvaluation(null);
        setArchitectureChoice("");
        setTradeoffs("");
        setExecutionPlan("");
        setSuccessMessage(
          "Created a personalized AI scenario tailored to your target role."
        );
      }
    } catch {
      setErrorMessage("Network error while creating custom scenario.");
    } finally {
      setGeneratingScenario(false);
    }
  }

  function handleWorkplaceFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeScenario) return;
    setErrorMessage(null);
    if (!allSectionsReady) {
      setErrorMessage(
        "Please write at least 20 characters in each response box before reviewing your submission."
      );
      return;
    }
    setConfirmSubmitOpen(true);
  }

  async function submitWorkplaceResponse() {
    if (!activeScenario) return;
    setConfirmSubmitOpen(false);
    setErrorMessage(null);
    setSuccessMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/assessments/workplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeSlug: activeScenario.slug,
          architectureChoice,
          tradeoffs,
          executionPlan,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(
          data.error ||
            "Please write at least 20 characters in each response box."
        );
        return;
      }

      setEvaluation(data.evaluation);
      setSuccessMessage(
        "Your work was graded and saved to your Digital Twin and history."
      );
      if (data.submission) {
        setSubmissions((prev) => [data.submission, ...prev]);
      }
    } catch {
      setErrorMessage(
        "Connection error while grading your response. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Editorial Header & Tab Switcher */}
      <motion.section variants={staggerItem}>
        <InteractiveCard padding="lg" featured>
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <Badge variant="champagne" dot>
                Practical Skill Proof
              </Badge>
              <PageHeading as="h1" className="mt-2">
                <span className="sr-only">Skill Assessments</span>
                <span
                  aria-hidden="true"
                  className="inline-flex flex-wrap items-baseline gap-x-2"
                >
                  <BlurText
                    as="span"
                    text="Skill"
                    delay={28}
                    animateBy="words"
                    direction="top"
                    trigger="load"
                    className="inline-flex font-display"
                  />
                  <EditorialText tone="champagne">Assessments</EditorialText>
                </span>
              </PageHeading>
              <p className="type-body-sm mt-1 text-[#999999]">
                Complete timed coding challenges and real engineering incident
                scenarios to verify your practical judgment.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Assessment sections"
              className="inline-flex flex-wrap rounded-lg border border-[#292929] bg-[#111111] p-1"
            >
              {(
                [
                  { id: "all", label: "All" },
                  { id: "coding", label: "Coding Challenges" },
                  { id: "workplace", label: "Work Scenarios" },
                  { id: "history", label: "History" },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(item.id)}
                    className={cn(
                      "relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "text-[#0B0B0B]"
                        : "text-[#999999] hover:text-[#F5F3EE]"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="assessments-filter-tab"
                        transition={MOTION_SPRING.indicator}
                        className="absolute inset-0 rounded-md bg-[#C6B99F]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </InteractiveCard>
      </motion.section>

      {/* Performance KPI Strip */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <InteractiveCard padding="md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
            Completed Tests
          </p>
          <p className="mt-2.5 font-display text-3xl font-semibold tabular-nums text-[#F5F3EE]">
            <CountUp to={submissions.length} duration={0.6} />
          </p>
          <p className="mt-1 text-xs text-[#8E8C86]">
            Saved coding &amp; scenario runs
          </p>
        </InteractiveCard>

        <InteractiveCard padding="md" featured>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
            Average Score
          </p>
          <p className="mt-2.5 font-display text-3xl font-semibold tabular-nums text-[#C6B99F]">
            <CountUp to={averageScore} duration={0.6} suffix="/100" />
          </p>
          <p className="mt-1 text-xs text-[#8E8C86]">
            Across scored submissions
          </p>
        </InteractiveCard>

        <InteractiveCard padding="md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
            Tests Passed
          </p>
          <p className="mt-2.5 font-display text-3xl font-semibold tabular-nums text-[#91A58C]">
            <CountUp to={verifiedPasses} duration={0.6} />
          </p>
          <p className="mt-1 text-xs text-[#8E8C86]">
            Verified skill proof granted
          </p>
        </InteractiveCard>
      </motion.section>

      {/* Coding Challenges Grid */}
      {(tab === "all" || tab === "coding") && (
        <motion.section variants={staggerItem} className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
              <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
                Coding Challenges
              </h2>
            </div>
            <Link
              href="/arena"
              className="text-xs font-medium text-[#C6B99F] hover:underline"
            >
              Open Code Editor →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {codingChallenges.map((c) => {
              const latest = submissions.find((s) => s.challengeId === c.id);
              return (
                <InteractiveCard
                  key={c.id}
                  padding="sm"
                  className="flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#8E8C86]">
                        {c.constraints.domain || "Systems"}
                      </span>
                      <Badge
                        variant={c.difficulty === "Hard" ? "danger" : "warning"}
                      >
                        {c.difficulty}
                      </Badge>
                    </div>

                    <h3 className="font-display text-base font-semibold text-[#F5F3EE]">
                      {c.title}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#999999]">
                      {c.prompt}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#292929] pt-2.5">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#999999]">
                      <Clock className="h-3 w-3 text-[#8E8C86]" />
                      {latest
                        ? `${latest.passedCount}/${latest.totalCount} tests${
                            typeof latest.codeQualityScore === "number"
                              ? ` (${latest.codeQualityScore}/100)`
                              : ""
                          }`
                        : `~${c.constraints.estimatedMinutes ?? 20} min`}
                    </span>
                    <Link
                      href={`/arena?challenge=${encodeURIComponent(c.slug)}`}
                      className={cn(
                        buttonVariants({ variant: "secondary", size: "sm" })
                      )}
                    >
                      <span>Solve</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </InteractiveCard>
              );
            })}
          </div>
        </motion.section>
      )}

      {/* Interactive Workplace Task Simulations */}
      {(tab === "all" || tab === "workplace") && activeScenario && (
        <motion.section variants={staggerItem}>
          <Card padding="lg" className="space-y-5">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#292929] bg-[#111111] text-[#C6B99F]">
                  <Briefcase className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
                    Real-World Work Scenarios
                  </h2>
                  <p className="text-xs text-[#8E8C86]">
                    Diagnose incidents, weigh architectural trade-offs, and
                    plan safe production rollouts
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Scenario type"
                  value={genTaskType}
                  onChange={(e) =>
                    setGenTaskType(e.target.value as WorkplaceTaskType)
                  }
                  className="h-8 rounded-md border border-[#292929] bg-[#111111] px-2.5 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                >
                  {WORKPLACE_TASK_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Scenario difficulty"
                  value={genDifficulty}
                  onChange={(e) =>
                    setGenDifficulty(
                      e.target.value as "Easy" | "Medium" | "Hard"
                    )
                  }
                  className="h-8 rounded-md border border-[#292929] bg-[#111111] px-2 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={generatingScenario}
                  onClick={handleGenerateCustomScenario}
                >
                  {generatingScenario ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Create Custom Scenario</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {workplaceScenarios.map((sc) => (
                <button
                  key={sc.slug}
                  type="button"
                  onClick={() => {
                    setSelectedSlug(sc.slug);
                    setEvaluation(null);
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                  className={cn(
                    "rounded-md border px-3 py-1.5 text-left text-xs font-medium transition-colors",
                    sc.slug === activeScenario.slug
                      ? "border-[#C6B99F] bg-[#C6B99F]/12 text-[#F5F3EE]"
                      : "border-[#292929] bg-[#111111] text-[#999999] hover:text-[#F5F3EE]"
                  )}
                >
                  {sc.title}
                  {sc.ownerUserId ? " · Custom" : ""}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              {/* Left Scenario Brief + Rubric (5 cols) */}
              <div className="space-y-3.5 rounded-lg border border-[#292929] bg-[#111111] p-4 lg:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#C6B99F]">
                    {activeScenario.constraints.stakeholder || "Engineering Lead"}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral">
                      ~{activeScenario.constraints.estimatedMinutes ?? 25}m
                    </Badge>
                    <Badge
                      variant={
                        activeScenario.difficulty === "Hard"
                          ? "danger"
                          : activeScenario.difficulty === "Easy"
                            ? "verified"
                            : "warning"
                      }
                    >
                      {activeScenario.difficulty}
                    </Badge>
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-base font-semibold text-[#F5F3EE]">
                    {activeScenario.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#D8D4CC]">
                    {activeScenario.prompt}
                  </p>
                </div>

                {activeScenario.constraints.contextBullets && (
                  <div className="space-y-1.5 border-t border-[#292929] pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E8C86]">
                      Situation Details
                    </p>
                    <ul className="list-disc space-y-1 pl-4 text-xs text-[#999999]">
                      {activeScenario.constraints.contextBullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeScenario.constraints.rubricCriteria && (
                  <div className="space-y-2 border-t border-[#292929] pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E8C86]">
                      Weighted Grading Rubric
                    </p>
                    {activeScenario.constraints.rubricCriteria.map((rc) => (
                      <div
                        key={rc.name}
                        className="rounded-md border border-[#292929] bg-[#171717] p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between font-medium text-[#F5F3EE]">
                          <span>{rc.name}</span>
                          <span className="font-mono tabular-nums text-[#C6B99F]">
                            {rc.weight}%
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#999999]">
                          {rc.guidance}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Structured Response & Graded Result (7 cols) */}
              <div className="space-y-3.5 lg:col-span-7">
                {/* Response Completion Strip */}
                <div className="rounded-lg border border-[#292929] bg-[#111111] px-3.5 py-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F5F3EE]">
                      Response Readiness
                    </span>
                    <Badge variant={allSectionsReady ? "verified" : "champagne"}>
                      {readySectionsCount} / 3 sections ready
                    </Badge>
                  </div>
                  <ProgressBar
                    value={Math.round((readySectionsCount / 3) * 100)}
                    tone={allSectionsReady ? "sage" : "champagne"}
                    className="mt-2"
                  />
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 px-4 py-3 text-xs font-medium text-[#C77D75]"
                  >
                    {errorMessage}
                  </div>
                )}

                {successMessage && (
                  <div className="rounded-md border border-[#91A58C]/40 bg-[#91A58C]/10 px-4 py-3 text-xs font-medium text-[#91A58C]">
                    {successMessage}
                  </div>
                )}

                <form onSubmit={handleWorkplaceFormSubmit} className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-medium text-[#D8D4CC]">
                        1. Main Fix &amp; Technical Choice
                      </label>
                      <span
                        className={cn(
                          "font-mono text-[10px]",
                          architectureChoice.trim().length >= 20
                            ? "text-[#91A58C]"
                            : "text-[#8E8C86]"
                        )}
                      >
                        {architectureChoice.trim().length}/20 min chars
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={architectureChoice}
                      onChange={(e) => setArchitectureChoice(e.target.value)}
                      placeholder="Explain what is causing the issue, how to stop the impact quickly, and your solution..."
                      className="mt-1.5 w-full rounded-md border border-[#292929] bg-[#111111] p-3 text-xs text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-medium text-[#D8D4CC]">
                        2. Trade-offs &amp; Risks
                      </label>
                      <span
                        className={cn(
                          "font-mono text-[10px]",
                          tradeoffs.trim().length >= 20
                            ? "text-[#91A58C]"
                            : "text-[#8E8C86]"
                        )}
                      >
                        {tradeoffs.trim().length}/20 min chars
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={tradeoffs}
                      onChange={(e) => setTradeoffs(e.target.value)}
                      placeholder="Explain speed vs. reliability, cost, data accuracy, or edge-case risks..."
                      className="mt-1.5 w-full rounded-md border border-[#292929] bg-[#111111] p-3 text-xs text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-medium text-[#D8D4CC]">
                        3. Rollout &amp; Safety Checks
                      </label>
                      <span
                        className={cn(
                          "font-mono text-[10px]",
                          executionPlan.trim().length >= 20
                            ? "text-[#91A58C]"
                            : "text-[#8E8C86]"
                        )}
                      >
                        {executionPlan.trim().length}/20 min chars
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={executionPlan}
                      onChange={(e) => setExecutionPlan(e.target.value)}
                      placeholder="Describe your safe rollout steps, alerts to watch, and how you would undo changes if needed..."
                      className="mt-1.5 w-full rounded-md border border-[#292929] bg-[#111111] p-3 text-xs text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <span className="text-[11px] text-[#8E8C86]">
                      Graded against the weighted rubric and saved to your
                      Digital Twin
                    </span>
                    <Button type="submit" disabled={submitting}>
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Grading...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          <span>Review &amp; Submit</span>
                        </>
                      )}
                    </Button>
                  </div>
                </form>

                {evaluation && (
                  <div className="space-y-4 rounded-lg border border-[#C6B99F]/40 bg-[#111111] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <ReadinessRing
                          value={evaluation.overallScore}
                          suffix="/100"
                          label="Rubric Score"
                          size={96}
                          strokeWidth={8}
                          tone={
                            evaluation.overallScore >= 65 ? "sage" : "champagne"
                          }
                        />
                        <div>
                          <h3 className="font-display text-base font-semibold text-[#F5F3EE]">
                            Assessment Results
                          </h3>
                          <AiStatusBadge
                            status="completed"
                            provider={evaluation.provider}
                            model={evaluation.model}
                            className="mt-1"
                          />
                        </div>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-[#D8D4CC]">
                      {evaluation.feedback}
                    </p>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {evaluation.criteriaScores.map((cs) => (
                        <div
                          key={cs.name}
                          className="rounded-md border border-[#292929] bg-[#171717] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-medium text-[#F5F3EE]">
                              {cs.name}
                            </span>
                            <span className="font-mono tabular-nums text-[#C6B99F]">
                              {cs.score}
                            </span>
                          </div>
                          <ProgressBar
                            value={cs.score}
                            tone={cs.score >= 70 ? "sage" : "champagne"}
                            className="mt-2"
                          />
                          <p className="mt-1.5 text-[11px] text-[#8E8C86]">
                            {cs.summary}
                          </p>
                        </div>
                      ))}
                    </div>

                    {(evaluation.strengths?.length > 0 ||
                      evaluation.improvements?.length > 0) && (
                      <div className="grid grid-cols-1 gap-3 border-t border-[#292929] pt-3 sm:grid-cols-2">
                        {evaluation.strengths?.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#91A58C]">
                              Strengths
                            </p>
                            <ul className="space-y-1 text-xs text-[#D8D4CC]">
                              {evaluation.strengths.map((s) => (
                                <li key={s} className="flex items-start gap-1.5">
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#91A58C]" />
                                  <span>{s}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {evaluation.improvements?.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#C6A56B]">
                              Areas to Improve
                            </p>
                            <ul className="space-y-1 text-xs text-[#999999]">
                              {evaluation.improvements.map((imp) => (
                                <li
                                  key={imp}
                                  className="flex items-start gap-1.5"
                                >
                                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C6A56B]" />
                                  <span>{imp}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 border-t border-[#292929] pt-3">
                      <Link
                        href="/twin"
                        className={buttonVariants({
                          variant: "secondary",
                          size: "sm",
                        })}
                      >
                        Inspect Digital Twin
                      </Link>
                      <Link
                        href="/roadmap"
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        Learning Plan
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </motion.section>
      )}

      {/* Submission History */}
      {(tab === "all" || tab === "history") && (
        <motion.section variants={staggerItem}>
          <Card padding="lg" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck
                  className="h-4 w-4 text-[#C6B99F]"
                  strokeWidth={1.6}
                />
                <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
                  Past Submissions
                </h2>
              </div>
              <Badge variant="neutral">{submissions.length} saved</Badge>
            </div>

            {submissions.length === 0 ? (
              <EmptyState
                compact
                icon={ClipboardCheck}
                title="No completed assessments yet"
                description="Solve a coding challenge or submit a workplace engineering scenario to record graded proof here."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#292929] text-[11px] font-medium uppercase tracking-[0.06em] text-[#8E8C86]">
                      <th className="py-2.5 pr-4">Challenge / Scenario</th>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5">Score</th>
                      <th className="px-4 py-2.5">Result</th>
                      <th className="py-2.5 pl-4 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#292929]/70 text-xs">
                    {submissions.map((row) => (
                      <tr
                        key={row.id}
                        className="transition-colors hover:bg-[#1D1D1D]/40"
                      >
                        <td className="py-3 pr-4">
                          <p className="font-medium text-[#F5F3EE]">
                            {row.challenge.title}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#8E8C86]">
                            {new Date(row.createdAt).toLocaleString()}
                          </p>
                          <AnimatePresence>
                            {expandedSubmissionId === row.id && (
                              <motion.div
                                variants={accordionReveal}
                                initial="collapsed"
                                animate="expanded"
                                exit="collapsed"
                                className="overflow-hidden"
                              >
                                <div className="mt-2 space-y-2 rounded border border-[#292929] bg-[#111111] p-3 text-[11px] text-[#999999]">
                                  {row.aiFeedback && <p>{row.aiFeedback}</p>}
                                  {row.rubricBreakdown?.criteriaScores &&
                                    row.rubricBreakdown.criteriaScores.length >
                                      0 && (
                                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                        {row.rubricBreakdown.criteriaScores.map(
                                          (cs) => (
                                            <div
                                              key={cs.name}
                                              className="rounded border border-[#292929] bg-[#171717] p-2"
                                            >
                                              <div className="flex items-center justify-between font-medium text-[#F5F3EE]">
                                                <span className="truncate">
                                                  {cs.name}
                                                </span>
                                                <span className="font-mono text-[#C6B99F]">
                                                  {cs.score}/100
                                                </span>
                                              </div>
                                              <p className="mt-1 text-[10px] text-[#8E8C86]">
                                                {cs.summary}
                                              </p>
                                            </div>
                                          )
                                        )}
                                      </div>
                                    )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </td>
                        <td className="px-4 py-3 capitalize text-[#999999]">
                          {row.challenge.kind === "coding"
                            ? "Coding"
                            : "Scenario"}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[#C6B99F]">
                          {typeof row.codeQualityScore === "number"
                            ? `${row.codeQualityScore}/100`
                            : "Not rated"}{" "}
                          ({row.passedCount}/{row.totalCount})
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              row.status === "passed" ? "verified" : "champagne"
                            }
                            className="capitalize"
                          >
                            {row.status}
                          </Badge>
                        </td>
                        <td className="py-3 pl-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSubmissionId((prev) =>
                                prev === row.id ? null : row.id
                              )
                            }
                            className="text-xs font-medium text-[#C6B99F] hover:underline"
                          >
                            {expandedSubmissionId === row.id
                              ? "Hide"
                              : "Inspect"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </motion.section>
      )}

      <div className="flex items-start gap-3 rounded-lg border border-[#292929] bg-[#171717] p-4">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A56B]" />
        <p className="text-xs leading-relaxed text-[#999999]">
          Capabl scores are AI-assisted evaluations based on your answers and
          tests — not formal degrees or official certifications.
        </p>
      </div>

      <ConfirmActionDialog
        open={confirmSubmitOpen}
        onOpenChange={setConfirmSubmitOpen}
        title="Review & submit scenario response?"
        description={`You are submitting "${activeScenario?.title ?? "Workplace Scenario"}" for rubric evaluation and Digital Twin syncing.`}
        confirmLabel="Submit for Grading"
        busy={submitting}
        busyLabel="Grading..."
        onConfirm={submitWorkplaceResponse}
      >
        <div className="space-y-1.5 rounded-lg border border-[#292929] bg-[#111111] p-3 text-xs text-[#999999]">
          <div className="flex justify-between">
            <span>1. Main Fix &amp; Technical Choice</span>
            <span className="font-mono text-[#91A58C]">
              {architectureChoice.trim().length} chars
            </span>
          </div>
          <div className="flex justify-between">
            <span>2. Trade-offs &amp; Risks</span>
            <span className="font-mono text-[#91A58C]">
              {tradeoffs.trim().length} chars
            </span>
          </div>
          <div className="flex justify-between">
            <span>3. Rollout &amp; Safety Checks</span>
            <span className="font-mono text-[#91A58C]">
              {executionPlan.trim().length} chars
            </span>
          </div>
        </div>
      </ConfirmActionDialog>
    </motion.div>
  );
}
