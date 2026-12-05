"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Loader2,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import CountUp from "@/components/CountUp";
import { Button, buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import type { WorkplaceEvaluationResult } from "@/lib/ai/evaluate-submission";
import { cn } from "@/lib/utils";

export interface AssessmentChallengeSummary {
  id: string;
  slug: string;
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
  const [submissions, setSubmissions] =
    useState<SubmissionHistoryRow[]>(initialSubmissions);

  const codingChallenges = challenges.filter((c) => c.kind === "coding");
  const workplaceScenarios = challenges.filter((c) => c.kind === "workplace");

  const [selectedSlug, setSelectedSlug] = useState<string>(
    workplaceScenarios[0]?.slug ?? ""
  );
  const [architectureChoice, setArchitectureChoice] = useState("");
  const [tradeoffs, setTradeoffs] = useState("");
  const [executionPlan, setExecutionPlan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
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

  async function handleWorkplaceSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeScenario) return;
    setErrorMessage(null);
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
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(
          data.error ||
            "Ensure each response section is at least 20 characters."
        );
        return;
      }

      setEvaluation(data.evaluation);
      if (data.submission) {
        setSubmissions((prev) => [data.submission, ...prev]);
      }
    } catch {
      setErrorMessage("Network error while grading workplace simulation.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Filter Switcher */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-col justify-between gap-4 md:flex-row md:items-center"
      >
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F5F3EE]">
            Skill Assessments
          </h1>
          <p className="mt-1 text-sm text-[#999999]">
            Practical Coding Arena benchmarks and scenario-based Workplace Task
            Simulations synced to your Digital Twin.
          </p>
        </div>

        <div className="inline-flex flex-wrap rounded-md border border-[#292929] bg-[#171717] p-1">
          {(
            [
              { id: "all", label: "All" },
              { id: "coding", label: "Coding Arena" },
              { id: "workplace", label: "Workplace Tasks" },
              { id: "history", label: "History" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                tab === item.id
                  ? "bg-[#C6B99F] text-[#0B0B0B]"
                  : "text-[#999999] hover:text-[#F5F3EE]"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Performance KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[#292929] bg-[#171717] p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#707070]">
            Completed Runs
          </p>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
            <CountUp to={submissions.length} duration={0.6} />
          </p>
        </div>

        <div className="rounded-lg border border-[#292929] bg-[#171717] p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#707070]">
            Average Quality Score
          </p>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#C6B99F]">
            <CountUp to={averageScore} duration={0.6} suffix="/100" />
          </p>
        </div>

        <div className="rounded-lg border border-[#292929] bg-[#171717] p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#707070]">
            Verified Passes
          </p>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#91A58C]">
            <CountUp to={verifiedPasses} duration={0.6} />
          </p>
        </div>
      </div>

      {/* Coding Challenges Grid */}
      {(tab === "all" || tab === "coding") && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
              <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
                Practical Coding Challenges
              </h2>
            </div>
            <Link
              href="/arena"
              className="text-xs font-medium text-[#C6B99F] hover:underline"
            >
              Open Full IDE
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {codingChallenges.map((c) => {
              const latest = submissions.find((s) => s.challengeId === c.id);
              return (
                <article
                  key={c.id}
                  className="flex flex-col justify-between gap-4 rounded-lg border border-[#292929] bg-[#171717] p-5"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#707070]">
                        {c.constraints.domain || "Systems"}
                      </span>
                      <span
                        className={cn(
                          "rounded border px-2 py-0.5 text-[11px] font-medium",
                          c.difficulty === "Hard"
                            ? "border-[#C77D75]/40 bg-[#C77D75]/10 text-[#C77D75]"
                            : "border-[#C6A56B]/40 bg-[#C6A56B]/10 text-[#C6A56B]"
                        )}
                      >
                        {c.difficulty}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-semibold text-[#F5F3EE]">
                      {c.title}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#999999]">
                      {c.prompt}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#292929] pt-3">
                    <span className="font-mono text-[11px] text-[#999999]">
                      {latest
                        ? `${latest.passedCount}/${latest.totalCount} (${latest.codeQualityScore ?? 0}/100)`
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
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Interactive Workplace Task Simulations */}
      {(tab === "all" || tab === "workplace") && activeScenario && (
        <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                <Briefcase className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
                  Workplace Task Simulations
                </h2>
                <p className="text-xs text-[#999999]">
                  Scenario-based architecture, incident triage, and RFC
                  evaluations
                </p>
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
                  }}
                  className={cn(
                    "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                    sc.slug === activeScenario.slug
                      ? "border-[#C6B99F] bg-[#C6B99F]/10 text-[#F5F3EE]"
                      : "border-[#292929] bg-[#111111] text-[#999999] hover:text-[#F5F3EE]"
                  )}
                >
                  {sc.title.split(" ").slice(0, 3).join(" ")}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Scenario Brief + Rubric (5 cols) */}
            <div className="space-y-4 rounded-md border border-[#292929] bg-[#111111] p-5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#C6B99F]">
                  {activeScenario.constraints.stakeholder || "Engineering Lead"}
                </span>
                <span className="rounded border border-[#292929] bg-[#171717] px-2 py-0.5 text-[11px] text-[#999999]">
                  {activeScenario.difficulty}
                </span>
              </div>

              <div>
                <h3 className="font-display text-base font-semibold text-[#F5F3EE]">
                  {activeScenario.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#999999]">
                  {activeScenario.prompt}
                </p>
              </div>

              {activeScenario.constraints.contextBullets && (
                <div className="space-y-1.5 border-t border-[#292929] pt-3">
                  <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
                    System Context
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
                  <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
                    Evaluation Rubric
                  </p>
                  {activeScenario.constraints.rubricCriteria.map((rc) => (
                    <div
                      key={rc.name}
                      className="rounded border border-[#292929] bg-[#171717] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between font-medium text-[#F5F3EE]">
                        <span>{rc.name}</span>
                        <span className="font-mono text-[#C6B99F]">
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
            <div className="space-y-4 lg:col-span-7">
              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 px-4 py-3 text-xs font-medium text-[#C77D75]"
                >
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleWorkplaceSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#999999]">
                    1. Root-Cause / Architectural Decision
                  </label>
                  <textarea
                    rows={3}
                    value={architectureChoice}
                    onChange={(e) => setArchitectureChoice(e.target.value)}
                    placeholder="Identify root cause, immediate containment, and chosen target architecture..."
                    className="mt-1.5 w-full rounded-md border border-[#292929] bg-[#111111] p-3 text-xs text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#999999]">
                    2. Trade-offs, Risks &amp; Failure Modes
                  </label>
                  <textarea
                    rows={3}
                    value={tradeoffs}
                    onChange={(e) => setTradeoffs(e.target.value)}
                    placeholder="Analyze latency, consistency, cost, skew, or operational risks..."
                    className="mt-1.5 w-full rounded-md border border-[#292929] bg-[#111111] p-3 text-xs text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#999999]">
                    3. Rollout, Telemetry &amp; Verification Plan
                  </label>
                  <textarea
                    rows={3}
                    value={executionPlan}
                    onChange={(e) => setExecutionPlan(e.target.value)}
                    placeholder="Detail phased cutover, metrics/alerts, shadow checks, and rollback path..."
                    className="mt-1.5 w-full rounded-md border border-[#292929] bg-[#111111] p-3 text-xs text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <span className="text-[11px] text-[#707070]">
                    Graded securely via structured rubric &amp; synced to Digital
                    Twin
                  </span>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Evaluating...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        <span>Submit Simulation</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>

              {evaluation && (
                <div className="space-y-4 rounded-md border border-[#C6B99F]/40 bg-[#111111] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#91A58C]" />
                      <h3 className="font-display text-sm font-semibold text-[#F5F3EE]">
                        Rubric Evaluation Result
                      </h3>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[11px] text-[#707070]">
                        {evaluation.provider === "gemini"
                          ? "Gemini Evaluator"
                          : "Heuristic Rubric"}
                      </span>
                      <span className="font-display text-lg font-semibold tabular-nums text-[#C6B99F]">
                        {evaluation.overallScore}/100
                      </span>
                    </div>
                  </div>

                  <ProgressBar
                    value={evaluation.overallScore}
                    tone={evaluation.overallScore >= 65 ? "sage" : "champagne"}
                  />

                  <p className="text-xs leading-relaxed text-[#999999]">
                    {evaluation.feedback}
                  </p>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {evaluation.criteriaScores.map((cs) => (
                      <div
                        key={cs.name}
                        className="rounded border border-[#292929] bg-[#171717] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="truncate font-medium text-[#F5F3EE]">
                            {cs.name}
                          </span>
                          <span className="font-mono text-[#C6B99F]">
                            {cs.score}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#707070]">
                          {cs.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Submission History */}
      {(tab === "all" || tab === "history") && (
        <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardCheck
                className="h-4 w-4 text-[#C6B99F]"
                strokeWidth={1.6}
              />
              <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
                Submission History
              </h2>
            </div>
            <span className="font-mono text-xs text-[#707070]">
              {submissions.length} recorded
            </span>
          </div>

          {submissions.length === 0 ? (
            <div className="rounded-md border border-[#292929] bg-[#111111] p-6 text-center text-xs text-[#999999]">
              No coding or workplace assessment submissions yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#292929] text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
                    <th className="py-2.5 pr-4">Challenge / Scenario</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Score</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 pl-4 text-right">Feedback</th>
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
                        <p className="mt-0.5 font-mono text-[11px] text-[#707070]">
                          {new Date(row.createdAt).toLocaleString()}
                        </p>
                        {expandedSubmissionId === row.id && row.aiFeedback && (
                          <p className="mt-2 rounded border border-[#292929] bg-[#111111] p-2.5 text-[11px] text-[#999999]">
                            {row.aiFeedback}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 capitalize text-[#999999]">
                        {row.challenge.kind}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-[#C6B99F]">
                        {row.codeQualityScore ?? 0}/100 ({row.passedCount}/
                        {row.totalCount})
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={cn(
                            "inline-flex rounded border px-2 py-0.5 text-[11px] font-medium capitalize",
                            row.status === "passed"
                              ? "border-[#91A58C]/40 bg-[#91A58C]/10 text-[#91A58C]"
                              : "border-[#292929] bg-[#1D1D1D] text-[#C6B99F]"
                          )}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="py-3 pl-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSubmissionId((prev) =>
                              prev === row.id ? null : row.id
                            )
                          }
                          className="text-xs text-[#C6B99F] hover:underline"
                        >
                          {expandedSubmissionId === row.id ? "Hide" : "Inspect"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <div className="flex items-start gap-3 rounded-md border border-[#292929] bg-[#171717] p-4">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A56B]" />
        <p className="text-xs leading-relaxed text-[#999999]">
          Coding Arena and Workplace Simulation evaluations measure demonstrated
          problem-solving inside Capabl and are not formal academic or
          third-party certifications.
        </p>
      </div>
    </div>
  );
}
