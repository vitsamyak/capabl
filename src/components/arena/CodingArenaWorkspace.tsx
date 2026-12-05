"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Code2,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import type { SandboxExecutionResponse } from "@/lib/sandbox/runner";
import type { CodeEvaluationResult } from "@/lib/ai/evaluate-submission";
import type { ArenaLanguage } from "@/lib/validation";
import { cn } from "@/lib/utils";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-[#0B0B0B] font-mono text-xs text-[#707070]">
      Loading Monaco IDE...
    </div>
  ),
});

export interface ArenaChallengeView {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  prompt: string;
  constraints: {
    domain?: string;
    skillName?: string;
    requirements?: string[];
    limits?: string[];
    example?: string;
    estimatedMinutes?: number;
  };
  publicCases: Array<{ id: string; name: string; expected: unknown }>;
  totalCaseCount: number;
  starterCode: Record<string, string>;
}

export interface ArenaSubmissionSummary {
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
}

interface CodingArenaWorkspaceProps {
  challenges: ArenaChallengeView[];
  initialSlug?: string;
  initialSubmissions: ArenaSubmissionSummary[];
}

const LANGUAGE_OPTIONS: Array<{ id: ArenaLanguage; label: string; monacoId: string }> = [
  { id: "typescript", label: "TypeScript", monacoId: "typescript" },
  { id: "javascript", label: "JavaScript", monacoId: "javascript" },
  { id: "python", label: "Python (Remote Sandbox)", monacoId: "python" },
  { id: "go", label: "Go (Remote Sandbox)", monacoId: "go" },
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function CodingArenaWorkspace({
  challenges,
  initialSlug,
  initialSubmissions,
}: CodingArenaWorkspaceProps) {
  const initialIndex = Math.max(
    0,
    challenges.findIndex((c) => c.slug === initialSlug)
  );
  const initialChallenge = challenges[initialIndex] ?? challenges[0];
  const initialDraftKey = `${initialChallenge?.slug ?? "default"}:typescript`;

  const [challengeIndex, setChallengeIndex] = useState(initialIndex);
  const [language, setLanguage] = useState<ArenaLanguage>("typescript");
  const [codeByKey, setCodeByKey] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = window.localStorage.getItem(
        `capabl_arena_${initialDraftKey}`
      );
      return saved ? { [initialDraftKey]: saved } : {};
    } catch {
      return {};
    }
  });
  const [elapsedSec, setElapsedSec] = useState(0);
  const [savedNotice, setSavedNotice] = useState("Ready");

  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [outputCollapsed, setOutputCollapsed] = useState(false);
  const [execution, setExecution] = useState<SandboxExecutionResponse | null>(
    null
  );
  const [evaluation, setEvaluation] = useState<CodeEvaluationResult | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submissions, setSubmissions] =
    useState<ArenaSubmissionSummary[]>(initialSubmissions);

  const challenge = challenges[challengeIndex] ?? challenges[0];
  const draftKey = `${challenge?.slug ?? "default"}:${language}`;

  const starterForLang =
    challenge?.starterCode?.[language] ||
    challenge?.starterCode?.typescript ||
    "// Write your solution here";

  const activeCode = codeByKey[draftKey] ?? starterForLang;

  useEffect(() => {
    const id = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  function hydrateDraftIfSaved(slug: string, lang: ArenaLanguage) {
    const key = `${slug}:${lang}`;
    if (codeByKey[key] !== undefined) return;
    try {
      const stored = window.localStorage.getItem(`capabl_arena_${key}`);
      if (stored) {
        setCodeByKey((prev) => ({ ...prev, [key]: stored }));
      }
    } catch {
      // Ignore storage errors
    }
  }

  function handleCodeChange(nextValue: string | undefined) {
    const val = nextValue ?? "";
    setCodeByKey((prev) => ({ ...prev, [draftKey]: val }));
    setSavedNotice("Auto-saved locally");
    try {
      window.localStorage.setItem(`capabl_arena_${draftKey}`, val);
    } catch {
      // Ignore
    }
  }

  function handleResetStarter() {
    setCodeByKey((prev) => ({ ...prev, [draftKey]: starterForLang }));
    setSavedNotice("Reset to starter");
    try {
      window.localStorage.removeItem(`capabl_arena_${draftKey}`);
    } catch {
      // Ignore
    }
  }

  function switchChallenge(nextIdx: number) {
    const clamped = Math.max(0, Math.min(challenges.length - 1, nextIdx));
    setChallengeIndex(clamped);
    const nextChallenge = challenges[clamped];
    if (nextChallenge) hydrateDraftIfSaved(nextChallenge.slug, language);
    setExecution(null);
    setEvaluation(null);
    setErrorMessage(null);
  }

  function handleLanguageChange(nextLang: ArenaLanguage) {
    setLanguage(nextLang);
    if (challenge) hydrateDraftIfSaved(challenge.slug, nextLang);
  }

  async function handleRunCode() {
    if (!challenge) return;
    setRunning(true);
    setErrorMessage(null);
    setOutputCollapsed(false);
    try {
      const res = await fetch("/api/arena/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeSlug: challenge.slug,
          language,
          code: activeCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Unable to run code.");
        return;
      }
      setExecution(data.execution);
      if (data.execution?.status === "sandbox_unavailable") {
        setErrorMessage(data.execution.error || "Remote sandbox required.");
      }
    } catch {
      setErrorMessage("Network error while running code.");
    } finally {
      setRunning(false);
    }
  }

  async function handleSubmitSolution() {
    if (!challenge) return;
    setSubmitting(true);
    setErrorMessage(null);
    setOutputCollapsed(false);
    try {
      const res = await fetch("/api/arena/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeSlug: challenge.slug,
          language,
          code: activeCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.execution) setExecution(data.execution);
        setErrorMessage(data.error || "Unable to grade submission.");
        return;
      }
      setExecution(data.execution);
      setEvaluation(data.evaluation);
      if (data.submission) {
        setSubmissions((prev) => [data.submission, ...prev]);
      }
      setSavedNotice("Submitted & synced to Twin");
    } catch {
      setErrorMessage("Network error while submitting solution.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!challenge) {
    return (
      <div className="rounded-lg border border-[#292929] bg-[#171717] p-8 text-center text-sm text-[#999999]">
        No coding challenges found.
      </div>
    );
  }

  const latestChallengeSubmission = submissions.find(
    (s) => s.challengeId === challenge.id
  );
  const displayQualityScore =
    evaluation?.codeQualityScore ??
    latestChallengeSubmission?.codeQualityScore ??
    null;
  const displayTime =
    evaluation?.timeComplexity ??
    latestChallengeSubmission?.timeComplexity ??
    "—";
  const displaySpace =
    evaluation?.spaceComplexity ??
    latestChallengeSubmission?.spaceComplexity ??
    "—";
  const displayFeedback =
    evaluation?.feedback ?? latestChallengeSubmission?.aiFeedback ?? null;

  const monacoLang =
    LANGUAGE_OPTIONS.find((l) => l.id === language)?.monacoId || "typescript";

  return (
    <div className="space-y-4">
      {errorMessage && (
        <div
          role="alert"
          className="rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 px-4 py-3 text-xs font-medium text-[#C77D75]"
        >
          {errorMessage}
        </div>
      )}

      {/* 3-Pane Split IDE matching Stitch Coding Arena */}
      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-140px)] lg:grid-cols-12">
        {/* Pane 1: Problem Brief (4 cols) */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-[#292929] bg-[#171717] lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[#292929] bg-[#111111] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-[#999999]">
                Problem {challengeIndex + 1} of {challenges.length}
              </span>
              <span
                className={cn(
                  "rounded border px-2 py-0.5 text-[11px] font-medium",
                  challenge.difficulty === "Hard"
                    ? "border-[#C77D75]/40 bg-[#C77D75]/10 text-[#C77D75]"
                    : "border-[#C6A56B]/40 bg-[#C6A56B]/10 text-[#C6A56B]"
                )}
              >
                {challenge.difficulty}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous problem"
                disabled={challengeIndex <= 0}
                onClick={() => switchChallenge(challengeIndex - 1)}
                className="flex h-7 w-7 items-center justify-center rounded border border-[#292929] bg-[#1D1D1D] text-[#999999] hover:text-[#F5F3EE] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next problem"
                disabled={challengeIndex >= challenges.length - 1}
                onClick={() => switchChallenge(challengeIndex + 1)}
                className="flex h-7 w-7 items-center justify-center rounded border border-[#292929] bg-[#1D1D1D] text-[#999999] hover:text-[#F5F3EE] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
                {challenge.constraints.domain || "Systems"} •{" "}
                {challenge.constraints.skillName || "Engineering"}
              </p>
              <h1 className="mt-1 font-display text-xl font-semibold text-[#F5F3EE]">
                {challenge.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#999999]">
                {challenge.prompt}
              </p>
            </div>

            {challenge.constraints.requirements && (
              <div className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#F5F3EE]">
                  Requirements
                </h2>
                <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#999999]">
                  {challenge.constraints.requirements.map((req) => (
                    <li key={req}>{req}</li>
                  ))}
                </ul>
              </div>
            )}

            {challenge.constraints.example && (
              <div className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#F5F3EE]">
                  Example
                </h2>
                <pre className="overflow-x-auto rounded-md border border-[#292929] bg-[#0B0B0B] p-3 font-mono text-xs leading-relaxed text-[#F5F3EE]">
                  {challenge.constraints.example}
                </pre>
              </div>
            )}

            {challenge.constraints.limits && (
              <div className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#F5F3EE]">
                  Constraints
                </h2>
                <div className="flex flex-wrap gap-2">
                  {challenge.constraints.limits.map((lim) => (
                    <span
                      key={lim}
                      className="rounded border border-[#292929] bg-[#111111] px-2.5 py-1 font-mono text-[11px] text-[#999999]"
                    >
                      {lim}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Pane 2: Monaco IDE (5 cols) */}
        <section className="flex min-h-[460px] flex-col overflow-hidden rounded-lg border border-[#292929] bg-[#171717] lg:col-span-5 lg:min-h-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#292929] bg-[#111111] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
              <label htmlFor="arena-language" className="sr-only">
                Language
              </label>
              <select
                id="arena-language"
                value={language}
                onChange={(e) =>
                  handleLanguageChange(e.target.value as ArenaLanguage)
                }
                className="h-8 rounded-md border border-[#292929] bg-[#1D1D1D] px-2.5 text-xs font-medium text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-md border border-[#292929] bg-[#1D1D1D] px-2.5 py-1">
              <Clock className="h-3.5 w-3.5 text-[#C6B99F]" />
              <span className="font-mono text-xs font-medium tabular-nums text-[#F5F3EE]">
                {formatTimer(elapsedSec)}
              </span>
            </div>
          </div>

          <div className="min-h-[300px] flex-1 bg-[#0B0B0B]">
            <MonacoEditor
              height="100%"
              language={monacoLang}
              theme="vs-dark"
              value={activeCode}
              onChange={handleCodeChange}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: "var(--font-jetbrains-mono), monospace",
                lineNumbersMinChars: 3,
                scrollBeyondLastLine: false,
                padding: { top: 14, bottom: 14 },
                automaticLayout: true,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#292929] bg-[#111111] px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] text-[#707070]">
                {savedNotice}
              </span>
              <button
                type="button"
                onClick={handleResetStarter}
                className="inline-flex items-center gap-1 text-xs text-[#999999] hover:text-[#F5F3EE]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={running || submitting}
                onClick={handleRunCode}
              >
                {running ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>{running ? "Running..." : "Run Code"}</span>
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={running || submitting}
                onClick={handleSubmitSolution}
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>{submitting ? "Grading..." : "Submit Solution"}</span>
              </Button>
            </div>
          </div>
        </section>

        {/* Pane 3: Test Cases & AI Review Output (3 cols) */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-[#292929] bg-[#171717] lg:col-span-3">
          <div className="flex items-center justify-between border-b border-[#292929] bg-[#111111] px-4 py-3">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  running || submitting
                    ? "bg-[#C6B99F]"
                    : execution
                      ? execution.status === "passed"
                        ? "bg-[#91A58C]"
                        : "bg-[#C77D75]"
                      : latestChallengeSubmission?.status === "passed"
                        ? "bg-[#91A58C]"
                        : "bg-[#707070]"
                )}
              />
              <span className="text-xs font-semibold text-[#F5F3EE]">
                {execution
                  ? `${execution.passedCount}/${execution.totalCount} Passed`
                  : latestChallengeSubmission
                    ? `Last: ${latestChallengeSubmission.passedCount}/${latestChallengeSubmission.totalCount}`
                    : `${challenge.totalCaseCount} Test Cases`}
              </span>
            </div>

            <button
              type="button"
              aria-label="Toggle output panel"
              onClick={() => setOutputCollapsed((p) => !p)}
              className="flex h-7 w-7 items-center justify-center rounded border border-[#292929] bg-[#1D1D1D] text-[#999999] hover:text-[#F5F3EE]"
            >
              {outputCollapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
          </div>

          {!outputCollapsed && (
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {/* Code Quality Card */}
              <div className="space-y-3 rounded-md border border-[#292929] bg-[#111111] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
                    Code Quality
                  </span>
                  <span className="font-display text-lg font-semibold tabular-nums text-[#C6B99F]">
                    {displayQualityScore !== null
                      ? `${displayQualityScore}/100`
                      : "Pending"}
                  </span>
                </div>

                <ProgressBar
                  value={displayQualityScore ?? 0}
                  tone={
                    displayQualityScore !== null && displayQualityScore >= 75
                      ? "sage"
                      : "champagne"
                  }
                />

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded border border-[#292929] bg-[#171717] p-2">
                    <span className="block text-[10px] uppercase text-[#707070]">
                      Time
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-medium text-[#F5F3EE]">
                      {displayTime}
                    </span>
                  </div>
                  <div className="rounded border border-[#292929] bg-[#171717] p-2">
                    <span className="block text-[10px] uppercase text-[#707070]">
                      Space
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-medium text-[#F5F3EE]">
                      {displaySpace}
                    </span>
                  </div>
                </div>
              </div>

              {/* Test Cases List */}
              <div className="space-y-2">
                <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
                  Test Cases
                </h2>

                <div className="space-y-1.5">
                  {execution && execution.results.length > 0
                    ? execution.results.map((tc) => (
                        <div
                          key={tc.id}
                          className="rounded border border-[#292929] bg-[#111111] px-3 py-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-medium text-[#F5F3EE]">
                              {tc.name}
                            </span>
                            {tc.passed ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#91A58C]" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 shrink-0 text-[#C77D75]" />
                            )}
                          </div>
                          {!tc.passed && (tc.error || tc.actual !== undefined) && (
                            <p className="mt-1 font-mono text-[11px] text-[#C77D75]">
                              {tc.error ||
                                `Expected ${tc.expected}, got ${tc.actual}`}
                            </p>
                          )}
                        </div>
                      ))
                    : challenge.publicCases.map((tc) => (
                        <div
                          key={tc.id}
                          className="flex items-center justify-between rounded border border-[#292929] bg-[#111111] px-3 py-2 text-xs"
                        >
                          <span className="truncate text-[#999999]">
                            {tc.name}
                          </span>
                          <span className="font-mono text-[10px] text-[#707070]">
                            Ready
                          </span>
                        </div>
                      ))}
                </div>
              </div>

              {/* AI Twin Feedback */}
              <div className="space-y-2 rounded-md border border-[#292929] bg-[#111111] p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#C6B99F]" />
                    <span className="text-xs font-semibold text-[#F5F3EE]">
                      Twin Code Review
                    </span>
                  </div>
                  {evaluation && (
                    <span className="font-mono text-[10px] text-[#707070]">
                      {evaluation.provider === "gemini" ? "Gemini" : "Heuristic"}
                    </span>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-[#999999]">
                  {displayFeedback ||
                    "Submit your solution to execute full sandboxed test cases and generate structured code-quality feedback."}
                </p>
              </div>

              <div className="flex items-start gap-2 rounded border border-[#292929] bg-[#111111] p-2.5 text-[11px] text-[#707070]">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C6A56B]" />
                <span>
                  Sandboxed evaluation contributes to your Capabl Digital Twin —
                  not a formal accreditation.
                </span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
