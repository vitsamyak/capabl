"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import dynamic from "next/dynamic";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Code2,
  Columns3,
  GripVertical,
  Loader2,
  Maximize2,
  Minimize2,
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
import {
  clearStoredArenaLayout,
  getArenaLayoutSnapshot,
  getServerArenaLayoutSnapshot,
  isDefaultArenaLayout,
  MAX_LEFT_PCT,
  MAX_RIGHT_PCT,
  MIN_CENTER_PCT,
  MIN_LEFT_PCT,
  MIN_RIGHT_PCT,
  resizeLeftSplit,
  resizeRightSplit,
  saveStoredArenaLayout,
  stepLeftSplit,
  stepRightSplit,
  subscribeArenaLayout,
  type ArenaPanelLayout,
} from "@/lib/arena/layout";
import { cn } from "@/lib/utils";

const MONACO_LOAD_TIMEOUT_MS = 12_000;

function supportsWebWorkers(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof Worker !== "undefined" &&
    typeof Blob !== "undefined" &&
    typeof URL?.createObjectURL === "function"
  );
}

const MonacoEditor = dynamic(
  async () => {
    const mod = await import("@monaco-editor/react");
    mod.loader.config({ paths: { vs: "/monaco/vs" } });
    return mod.default;
  },
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#0B0B0B] font-mono text-xs text-[#999999]">
        <Loader2 className="h-4 w-4 animate-spin text-[#C6B99F]" />
        <span>Loading Monaco IDE...</span>
      </div>
    ),
  }
);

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

interface MonacoEditorInstanceLike {
  layout: (dimension?: { width: number; height: number }) => void;
  focus: () => void;
}

const LANGUAGE_OPTIONS: Array<{
  id: ArenaLanguage;
  label: string;
  monacoId: string;
}> = [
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

  // Self-hosted Monaco initialization health, timeout & retry state
  const [monacoStatus, setMonacoStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );
  const [monacoError, setMonacoError] = useState<string | null>(null);
  const [monacoAttempt, setMonacoAttempt] = useState(0);
  const [usePlainFallback, setUsePlainFallback] = useState(false);
  const monacoStatusRef = useRef<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    monacoStatusRef.current = monacoStatus;
  }, [monacoStatus]);

  const handleRetryMonaco = () => {
    setUsePlainFallback(false);
    setMonacoError(null);
    setMonacoStatus("loading");
    setMonacoAttempt((prev) => prev + 1);
  };

  useEffect(() => {
    if (usePlainFallback) return;

    if (!supportsWebWorkers()) {
      console.warn(
        "[CodingArena] Web Workers or Blob API unavailable; Monaco will run without worker acceleration if needed."
      );
    }

    const onWindowError = (event: ErrorEvent) => {
      const source = event.filename || "";
      if (
        source.includes("/monaco/vs/") ||
        source.includes("monaco") ||
        (event.message || "").toLowerCase().includes("monaco")
      ) {
        const safeMessage =
          event.message || "Self-hosted Monaco asset failed to initialize.";
        console.error("[CodingArena] Self-hosted Monaco script error:", safeMessage);
        setMonacoStatus("error");
        setMonacoError(safeMessage);
      }
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason =
        event.reason instanceof Error
          ? event.reason.message
          : String(event.reason ?? "");
      if (reason.toLowerCase().includes("monaco") || reason.includes("/monaco/vs")) {
        console.error("[CodingArena] Self-hosted Monaco load rejection:", reason);
        setMonacoStatus("error");
        setMonacoError(reason || "Self-hosted Monaco initialization rejected.");
      }
    };

    window.addEventListener("error", onWindowError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);

    const timeoutId = window.setTimeout(() => {
      if (monacoStatusRef.current === "loading") {
        const msg =
          "Timed out initializing the self-hosted Monaco editor. You can retry loading or switch to the fallback code editor.";
        console.error("[CodingArena] Self-hosted Monaco load timeout.");
        setMonacoStatus("error");
        setMonacoError(msg);
      }
    }, MONACO_LOAD_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener("error", onWindowError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, [monacoAttempt, usePlainFallback]);

  // IDE Focus Mode & Three-Panel Resize State
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [draggingHandle, setDraggingHandle] = useState<"left" | "right" | null>(
    null
  );
  const [dragPreviewLayout, setDragPreviewLayout] =
    useState<ArenaPanelLayout | null>(null);

  const persistedLayout = useSyncExternalStore(
    subscribeArenaLayout,
    getArenaLayoutSnapshot,
    getServerArenaLayoutSnapshot
  );
  const layout = dragPreviewLayout ?? persistedLayout;

  const workspaceRowRef = useRef<HTMLDivElement | null>(null);
  const editorWrapperRef = useRef<HTMLDivElement | null>(null);
  const editorInstanceRef = useRef<MonacoEditorInstanceLike | null>(null);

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

  // Support Escape key to exit Focus Mode reliably even while Monaco has focus
  useEffect(() => {
    if (!isFocusMode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsFocusMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
    };
  }, [isFocusMode]);

  // Recalculate Monaco editor layout via ResizeObserver + transitions
  useEffect(() => {
    const target = editorWrapperRef.current;
    if (!target || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        editorInstanceRef.current?.layout();
      });
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      editorInstanceRef.current?.layout();
    });
    const timer = window.setTimeout(() => {
      editorInstanceRef.current?.layout();
    }, 230);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [isFocusMode, layout.left, layout.center, layout.right]);

  function startResizeDrag(handle: "left" | "right", startClientX: number) {
    if (isFocusMode || !workspaceRowRef.current) return;
    const containerWidth =
      workspaceRowRef.current.getBoundingClientRect().width;
    if (containerWidth <= 0) return;

    const originLayout = persistedLayout;
    setDraggingHandle(handle);
    setDragPreviewLayout(originLayout);
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";

    let latest = originLayout;

    const onMove = (e: PointerEvent) => {
      const deltaPct = ((e.clientX - startClientX) / containerWidth) * 100;
      latest =
        handle === "left"
          ? resizeLeftSplit(originLayout, deltaPct)
          : resizeRightSplit(originLayout, deltaPct);
      setDragPreviewLayout(latest);
      requestAnimationFrame(() => {
        editorInstanceRef.current?.layout();
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      setDraggingHandle(null);
      setDragPreviewLayout(null);
      saveStoredArenaLayout(latest);
      requestAnimationFrame(() => {
        editorInstanceRef.current?.layout();
      });
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }

  function handleSeparatorKeyDown(
    handle: "left" | "right",
    event: ReactKeyboardEvent<HTMLDivElement>
  ) {
    if (isFocusMode) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 2 : -2;
      const next =
        handle === "left"
          ? stepLeftSplit(layout, step)
          : stepRightSplit(layout, step);
      saveStoredArenaLayout(next);
      requestAnimationFrame(() => {
        editorInstanceRef.current?.layout();
      });
    } else if (event.key === "Home") {
      event.preventDefault();
      handleResetLayout();
    }
  }

  function handleResetLayout() {
    clearStoredArenaLayout();
    setDragPreviewLayout(null);
    requestAnimationFrame(() => {
      editorInstanceRef.current?.layout();
    });
  }

  function handleToggleFocusMode() {
    setIsFocusMode((prev) => !prev);
    requestAnimationFrame(() => {
      editorInstanceRef.current?.layout();
      editorInstanceRef.current?.focus();
    });
  }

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

  const layoutVars = {
    "--arena-left-w": `${layout.left}%`,
    "--arena-right-w": `${layout.right}%`,
  } as CSSProperties;

  const isCustomLayout = !isDefaultArenaLayout(layout);
  const maxLeftForAria = Math.min(
    MAX_LEFT_PCT,
    100 - layout.right - MIN_CENTER_PCT
  );
  const maxRightForAria = Math.min(
    MAX_RIGHT_PCT,
    100 - layout.left - MIN_CENTER_PCT
  );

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

      {/* Resizable 3-Pane Split IDE with Workspace Focus Mode */}
      <div
        ref={workspaceRowRef}
        style={layoutVars}
        className={cn(
          "flex w-full min-w-0 flex-col gap-4 overflow-x-hidden lg:flex-row lg:items-stretch lg:gap-0",
          isFocusMode ? "lg:h-[calc(100vh-116px)]" : "lg:h-[calc(100vh-140px)]"
        )}
      >
        {/* Pane 1: Problem Description */}
        <section
          aria-hidden={isFocusMode}
          className={cn(
            "flex min-h-0 flex-col overflow-hidden rounded-lg border border-[#292929] bg-[#171717]",
            !draggingHandle &&
              "lg:transition-[flex-basis,width,opacity] lg:duration-200 lg:ease-out",
            isFocusMode
              ? "hidden lg:pointer-events-none lg:flex lg:w-0 lg:min-w-0 lg:shrink-0 lg:basis-0 lg:border-0 lg:opacity-0"
              : "lg:shrink-0 lg:basis-[calc(var(--arena-left-w)-6px)] lg:opacity-100"
          )}
        >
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

        {/* Drag Splitter 1: Left <-> Editor */}
        {!isFocusMode && (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Resize problem description and code editor panels"
            aria-valuemin={MIN_LEFT_PCT}
            aria-valuemax={Math.round(maxLeftForAria)}
            aria-valuenow={Math.round(layout.left)}
            onPointerDown={(e) => {
              e.preventDefault();
              startResizeDrag("left", e.clientX);
            }}
            onDoubleClick={handleResetLayout}
            onKeyDown={(e) => handleSeparatorKeyDown("left", e)}
            title="Drag to resize • Arrow keys step • Double-click to reset"
            className="group hidden w-3 shrink-0 cursor-col-resize select-none items-center justify-center outline-none lg:flex"
          >
            <div
              className={cn(
                "flex h-14 w-[3px] items-center justify-center rounded-full transition-colors duration-150",
                draggingHandle === "left"
                  ? "bg-[#C6B99F]"
                  : "bg-[#292929] group-hover:bg-[#C6B99F]/80 group-focus-visible:bg-[#C6B99F]"
              )}
            >
              <GripVertical
                className={cn(
                  "h-3.5 w-3.5 shrink-0 text-[#707070] opacity-0 transition-opacity group-hover:text-[#C6B99F] group-hover:opacity-100 group-focus-visible:opacity-100",
                  draggingHandle === "left" && "text-[#C6B99F] opacity-100"
                )}
                strokeWidth={1.6}
              />
            </div>
          </div>
        )}

        {/* Pane 2: Monaco IDE (Single Mounted Instance) */}
        <section
          className={cn(
            "flex min-h-[480px] min-w-0 flex-1 flex-col overflow-hidden rounded-lg border bg-[#171717] transition-colors duration-200 lg:min-h-0",
            isFocusMode ? "border-[#C6B99F]/45" : "border-[#292929]"
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#292929] bg-[#111111] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <Code2
                className="h-4 w-4 shrink-0 text-[#C6B99F]"
                strokeWidth={1.6}
              />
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

              {isFocusMode && (
                <span className="hidden truncate rounded border border-[#292929] bg-[#171717] px-2.5 py-1 text-xs text-[#999999] sm:inline-block">
                  {challenge.title}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isFocusMode && (
                <button
                  type="button"
                  onClick={handleResetLayout}
                  disabled={!isCustomLayout}
                  title="Reset panel proportions (30% / 40% / 30%)"
                  className={cn(
                    "hidden h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors lg:inline-flex",
                    isCustomLayout
                      ? "border-[#292929] bg-[#1D1D1D] text-[#F5F3EE] hover:border-[#C6B99F]/50 hover:text-[#C6B99F]"
                      : "border-[#292929]/70 bg-[#171717] text-[#707070] opacity-60 cursor-default"
                  )}
                >
                  <Columns3 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>Reset Layout</span>
                </button>
              )}

              <div className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#292929] bg-[#1D1D1D] px-2.5">
                <Clock className="h-3.5 w-3.5 text-[#C6B99F]" strokeWidth={1.6} />
                <span className="font-mono text-xs font-medium tabular-nums text-[#F5F3EE]">
                  {formatTimer(elapsedSec)}
                </span>
              </div>

              <button
                type="button"
                aria-pressed={isFocusMode}
                aria-label={isFocusMode ? "Exit Focus Mode" : "Enter Focus Mode"}
                onClick={handleToggleFocusMode}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150",
                  isFocusMode
                    ? "border-[#C6B99F]/55 bg-[#C6B99F]/15 text-[#C6B99F] hover:bg-[#C6B99F]/25"
                    : "border-[#292929] bg-[#1D1D1D] text-[#F5F3EE] hover:border-[#C6B99F]/50 hover:text-[#C6B99F]"
                )}
              >
                {isFocusMode ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Exit Focus Mode</span>
                    <kbd className="hidden rounded border border-[#C6B99F]/30 bg-[#111111] px-1 py-0.5 font-mono text-[10px] text-[#C6B99F] sm:inline-block">
                      Esc
                    </kbd>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span className="hidden sm:inline">Focus Mode</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div
            ref={editorWrapperRef}
            className="relative min-h-[320px] flex-1 overflow-hidden bg-[#0B0B0B]"
          >
            {usePlainFallback ? (
              <div className="flex h-full flex-col">
                <div className="flex items-center justify-between border-b border-[#292929] bg-[#111111] px-4 py-1.5 text-[11px] text-[#999999]">
                  <span>Fallback Plain-Text Editor Active</span>
                  <button
                    type="button"
                    onClick={() => {
                      setUsePlainFallback(false);
                      handleRetryMonaco();
                    }}
                    className="text-[#C6B99F] underline hover:text-[#F5F3EE]"
                  >
                    Retry Monaco IDE
                  </button>
                </div>
                <textarea
                  aria-label="Fallback code editor"
                  value={activeCode}
                  onChange={(e) => handleCodeChange(e.target.value)}
                  spellCheck={false}
                  className="h-full w-full flex-1 resize-none bg-[#0B0B0B] p-4 font-mono text-[13px] leading-relaxed text-[#F5F3EE] focus:outline-none"
                />
              </div>
            ) : monacoStatus === "error" ? (
              <div
                role="alert"
                className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center"
              >
                <ShieldAlert
                  className="h-6 w-6 text-[#C77D75]"
                  strokeWidth={1.6}
                />
                <div className="max-w-md space-y-1">
                  <p className="font-display text-sm font-semibold text-[#F5F3EE]">
                    Code Editor Failed to Initialize
                  </p>
                  <p className="text-xs text-[#999999]">
                    {monacoError ||
                      "Unable to load self-hosted Monaco assets (/monaco/vs)."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleRetryMonaco}
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Retry Editor</span>
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setUsePlainFallback(true)}
                  >
                    Use Fallback Editor
                  </Button>
                </div>
              </div>
            ) : (
              <MonacoEditor
                key={monacoAttempt}
                height="100%"
                language={monacoLang}
                theme="vs-dark"
                value={activeCode}
                loading={
                  <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#0B0B0B] font-mono text-xs text-[#999999]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#C6B99F]" />
                    <span>Loading Monaco IDE...</span>
                  </div>
                }
                beforeMount={() => {
                  if (!supportsWebWorkers() && typeof window !== "undefined") {
                    const win = window as unknown as {
                      MonacoEnvironment?: { getWorker?: () => Worker };
                    };
                    if (!win.MonacoEnvironment) {
                      win.MonacoEnvironment = {};
                    }
                  }
                }}
                onChange={handleCodeChange}
                onMount={(editor) => {
                  editorInstanceRef.current = editor;
                  setMonacoError(null);
                  setMonacoStatus("ready");
                }}
                options={{
                  minimap: { enabled: isFocusMode },
                  fontSize: 13,
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  lineNumbersMinChars: 3,
                  scrollBeyondLastLine: false,
                  padding: { top: 14, bottom: 14 },
                  automaticLayout: true,
                }}
              />
            )}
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
              {isFocusMode && execution && (
                <span
                  className={cn(
                    "rounded border px-2 py-0.5 font-mono text-[11px]",
                    execution.status === "passed"
                      ? "border-[#91A58C]/35 bg-[#91A58C]/10 text-[#91A58C]"
                      : "border-[#C77D75]/35 bg-[#C77D75]/10 text-[#C77D75]"
                  )}
                >
                  {execution.passedCount}/{execution.totalCount} Passed
                </span>
              )}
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

        {/* Drag Splitter 2: Editor <-> Test Cases */}
        {!isFocusMode && (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Resize code editor and test cases panels"
            aria-valuemin={MIN_RIGHT_PCT}
            aria-valuemax={Math.round(maxRightForAria)}
            aria-valuenow={Math.round(layout.right)}
            onPointerDown={(e) => {
              e.preventDefault();
              startResizeDrag("right", e.clientX);
            }}
            onDoubleClick={handleResetLayout}
            onKeyDown={(e) => handleSeparatorKeyDown("right", e)}
            title="Drag to resize • Arrow keys step • Double-click to reset"
            className="group hidden w-3 shrink-0 cursor-col-resize select-none items-center justify-center outline-none lg:flex"
          >
            <div
              className={cn(
                "flex h-14 w-[3px] items-center justify-center rounded-full transition-colors duration-150",
                draggingHandle === "right"
                  ? "bg-[#C6B99F]"
                  : "bg-[#292929] group-hover:bg-[#C6B99F]/80 group-focus-visible:bg-[#C6B99F]"
              )}
            >
              <GripVertical
                className={cn(
                  "h-3.5 w-3.5 shrink-0 text-[#707070] opacity-0 transition-opacity group-hover:text-[#C6B99F] group-hover:opacity-100 group-focus-visible:opacity-100",
                  draggingHandle === "right" && "text-[#C6B99F] opacity-100"
                )}
                strokeWidth={1.6}
              />
            </div>
          </div>
        )}

        {/* Pane 3: Test Cases & AI Review Output */}
        <section
          aria-hidden={isFocusMode}
          className={cn(
            "flex min-h-0 flex-col overflow-hidden rounded-lg border border-[#292929] bg-[#171717]",
            !draggingHandle &&
              "lg:transition-[flex-basis,width,opacity] lg:duration-200 lg:ease-out",
            isFocusMode
              ? "hidden lg:pointer-events-none lg:flex lg:w-0 lg:min-w-0 lg:shrink-0 lg:basis-0 lg:border-0 lg:opacity-0"
              : "lg:shrink-0 lg:basis-[calc(var(--arena-right-w)-6px)] lg:opacity-100"
          )}
        >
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
                          {!tc.passed &&
                            (tc.error || tc.actual !== undefined) && (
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
                      {evaluation.provider === "gemini"
                        ? "Gemini"
                        : "Heuristic"}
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
