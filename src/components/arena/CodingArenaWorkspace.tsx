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
import Link from "next/link";
import {
  AlignLeft,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Columns3,
  ExternalLink,
  GripVertical,
  History,
  Keyboard,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  XCircle,
} from "lucide-react";
import { BrandIcon } from "@/components/brand/BrandIcons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import {
  AiStatusBadge,
  ConfirmActionDialog,
} from "@/components/ui/WorkspaceInteractions";
import type { CodeforcesCatalogResponse } from "@/lib/assessments/codeforces";
import type { CodeEvaluationResult } from "@/lib/ai/evaluate-submission";
import { CAPABL_COPY, formatFriendlyApiError } from "@/lib/copy/plain-english";
import type { RecommendedProblemDTO } from "@/lib/dsa/recommendations";
import {
  ARENA_LANGUAGE_ORDER,
  ARENA_LANGUAGE_UI_META,
  isSupportedArenaLanguage,
  type ArenaLanguage,
  type SandboxExecutionResponse,
  type SandboxVerdict,
  type VerifiedLanguageCapability,
} from "@/lib/sandbox/language-meta";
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
  aiReviewStatus?: string | null;
  aiProvider?: string | null;
  aiModel?: string | null;
  status: string;
  createdAt: string;
}

export interface DsaProblemSampleCaseView {
  id: string;
  name: string;
  kind?: string;
  stdin?: string;
  expectedStdout?: string;
  fnName?: string;
  args?: unknown[];
  expected?: unknown;
}

export interface DsaProblemExampleView {
  input?: string;
  output?: string;
  explanation?: string;
}

export interface DsaProblemDetailView {
  id: string;
  slug: string;
  title: string;
  description: string;
  difficulty: string;
  topics: Array<{ topicSlug: string; topicName: string }>;
  constraintsText: string | null;
  inputFormat: string | null;
  outputFormat: string | null;
  examples: DsaProblemExampleView[];
  sampleTestCases: DsaProblemSampleCaseView[];
  hiddenCaseCount: number;
  harnessType: string;
  starterCode: Record<string, string>;
  supportedLanguages: string[];
  sourcePlatform: string;
  originalUrl: string;
  externalRating: number | null;
  acceptanceRate: number | null;
  timeComplexity: string | null;
  spaceComplexity: string | null;
  estimatedMinutes: number | null;
  isRunnable: boolean;
  metadataOnly: boolean;
  source?: {
    key: string;
    name: string;
    licenseName: string;
    licenseUrl: string | null;
    attributionText: string | null;
  } | null;
}

export interface DsaUserProblemProgressView {
  status: string;
  attemptsCount: number;
  bestPassRate: number;
  bestScore: number | null;
  lastLanguage: string | null;
  lastCode: string | null;
  bestTimeTakenSec: number | null;
  firstSolvedAt: string | null;
  lastAttemptAt: string | null;
}

export interface DsaSubmissionItem {
  id: string;
  language: string;
  passedCount: number;
  totalCount: number;
  passRate: number;
  status: string;
  durationMs: number | null;
  timeTakenSec: number | null;
  codeQualityScore: number | null;
  timeComplexity: string | null;
  spaceComplexity: string | null;
  aiFeedback: string | null;
  aiReviewStatus: string | null;
  aiProvider: string | null;
  aiModel: string | null;
  createdAt: string;
}

export interface WorkspaceExecutionResultItem {
  id: string;
  name: string;
  passed: boolean;
  hidden?: boolean;
  actual?: string;
  expected?: string;
  error?: string;
  durationMs: number;
}

export interface WorkspaceExecutionState {
  status: SandboxExecutionResponse["status"];
  verdict?: SandboxVerdict;
  mode: SandboxExecutionResponse["mode"];
  language: ArenaLanguage;
  runtimeVersion?: string;
  passedCount: number;
  totalCount: number;
  results: WorkspaceExecutionResultItem[];
  stdout: string;
  stderr: string;
  compileError?: string;
  runtimeError?: string;
  durationMs: number;
  memoryKb?: number | null;
  error?: string;
}

interface CodingArenaWorkspaceProps {
  challenges?: ArenaChallengeView[];
  initialSlug?: string;
  initialSubmissions?: ArenaSubmissionSummary[];
  externalPractice?: CodeforcesCatalogResponse;
  remoteSandboxEnabled?: boolean;
  sandboxCapabilities?: VerifiedLanguageCapability[];
  dsaProblem?: DsaProblemDetailView;
  initialDsaProgress?: DsaUserProblemProgressView | null;
  initialDsaSubmissions?: DsaSubmissionItem[];
  relatedRecommendations?: RecommendedProblemDTO[];
}

interface MonacoEditorInstanceLike {
  layout: (dimension?: { width: number; height: number }) => void;
  focus: () => void;
  getAction?: (id: string) => { run: () => Promise<void> | void } | null;
}

const PREFERRED_LANG_STORAGE_KEY = "capabl_arena_preferred_lang";
const PREFERRED_LANG_EVENT = "capabl-arena-preferred-lang";

function subscribePreferredLang(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(PREFERRED_LANG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PREFERRED_LANG_EVENT, callback);
  };
}

function getPreferredLangSnapshot(): ArenaLanguage | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PREFERRED_LANG_STORAGE_KEY);
    return isSupportedArenaLanguage(raw) ? raw : null;
  } catch {
    return null;
  }
}

function getServerPreferredLangSnapshot(): ArenaLanguage | null {
  return null;
}

interface EditorPrefs {
  fontSize: 12 | 13 | 14 | 15;
  tabSize: 2 | 4;
  wordWrap: "on" | "off";
  showMinimap: boolean;
}

const DEFAULT_EDITOR_PREFS: EditorPrefs = {
  fontSize: 13,
  tabSize: 2,
  wordWrap: "off",
  showMinimap: false,
};

const EDITOR_PREFS_STORAGE_KEY = "capabl_arena_editor_prefs";

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatMemoryKb(memoryKb: number | null | undefined): string | null {
  if (typeof memoryKb !== "number" || !Number.isFinite(memoryKb) || memoryKb <= 0) {
    return null;
  }
  if (memoryKb >= 1024) {
    return `${(memoryKb / 1024).toFixed(1)} MB`;
  }
  return `${Math.round(memoryKb)} KB`;
}

function getVerdictBadgeTone(verdict: string | undefined, status: string | undefined): string {
  if (verdict === "Accepted" || status === "passed") {
    return "border-[#91A58C]/45 bg-[#91A58C]/15 text-[#91A58C]";
  }
  if (verdict === "Time Limit Exceeded" || verdict === "Memory Limit Exceeded" || status === "timeout") {
    return "border-[#C6A56B]/45 bg-[#C6A56B]/15 text-[#C6A56B]";
  }
  return "border-[#C77D75]/45 bg-[#C77D75]/15 text-[#C77D75]";
}

function resolveVerifiedLanguageIds(
  sandboxCapabilities: VerifiedLanguageCapability[] | undefined,
  remoteSandboxEnabled: boolean
): Set<ArenaLanguage> {
  if (Array.isArray(sandboxCapabilities) && sandboxCapabilities.length > 0) {
    return new Set(
      sandboxCapabilities.filter((cap) => cap.available).map((cap) => cap.id)
    );
  }
  return remoteSandboxEnabled
    ? new Set(ARENA_LANGUAGE_ORDER)
    : new Set<ArenaLanguage>(["typescript", "javascript"]);
}

function resolveDefaultDsaLanguage(
  dsaProblem?: DsaProblemDetailView,
  initialProgress?: DsaUserProblemProgressView | null,
  verifiedSet?: Set<ArenaLanguage>
): ArenaLanguage {
  const allowedPool = dsaProblem?.supportedLanguages?.length
    ? dsaProblem.supportedLanguages.filter(isSupportedArenaLanguage)
    : [...ARENA_LANGUAGE_ORDER];
  const verifiedPool = verifiedSet
    ? allowedPool.filter((l) => verifiedSet.has(l))
    : allowedPool;
  const candidates = verifiedPool.length > 0 ? verifiedPool : allowedPool;

  if (
    initialProgress?.lastLanguage &&
    isSupportedArenaLanguage(initialProgress.lastLanguage) &&
    candidates.includes(initialProgress.lastLanguage)
  ) {
    return initialProgress.lastLanguage;
  }
  if (candidates.includes("typescript")) return "typescript";
  return candidates[0] ?? "typescript";
}

function formatDifficultyBadge(difficulty: string): string {
  if (difficulty === "Hard") {
    return "border-[#C77D75]/40 bg-[#C77D75]/10 text-[#C77D75]";
  }
  if (difficulty === "Easy") {
    return "border-[#91A58C]/40 bg-[#91A58C]/10 text-[#91A58C]";
  }
  return "border-[#C6A56B]/40 bg-[#C6A56B]/10 text-[#C6A56B]";
}

function formatSampleInputPreview(tc: DsaProblemSampleCaseView): string | null {
  if (tc.stdin !== undefined && tc.stdin.trim().length > 0) {
    return `Input: ${tc.stdin.trim()}`;
  }
  if (Array.isArray(tc.args) && tc.args.length > 0) {
    try {
      const serialized = JSON.stringify(tc.args);
      return `${tc.fnName ?? "solve"}(${serialized.slice(1, -1)})`;
    } catch {
      return null;
    }
  }
  return null;
}

export function CodingArenaWorkspace({
  challenges = [],
  initialSlug,
  initialSubmissions = [],
  externalPractice,
  remoteSandboxEnabled = false,
  sandboxCapabilities,
  dsaProblem,
  initialDsaProgress = null,
  initialDsaSubmissions = [],
  relatedRecommendations = [],
}: CodingArenaWorkspaceProps) {
  const isDsaMode = Boolean(dsaProblem);
  const verifiedLangSet = resolveVerifiedLanguageIds(
    sandboxCapabilities,
    remoteSandboxEnabled
  );
  const [leftTab, setLeftTab] = useState<
    "problem" | "submissions" | "recommended" | "practice"
  >("problem");
  const initialIndex = Math.max(
    0,
    challenges.findIndex((c) => c.slug === initialSlug)
  );
  const initialChallenge = challenges[initialIndex] ?? challenges[0];
  const initialLanguage = isDsaMode
    ? resolveDefaultDsaLanguage(dsaProblem, initialDsaProgress, verifiedLangSet)
    : (() => {
        const firstChallengeLangs = initialChallenge
          ? Object.keys(initialChallenge.starterCode || {}).filter(isSupportedArenaLanguage)
          : [...ARENA_LANGUAGE_ORDER];
        const verifiedFirst = firstChallengeLangs.filter((l) => verifiedLangSet.has(l));
        if (verifiedFirst.includes("typescript")) return "typescript";
        return verifiedFirst[0] ?? "typescript";
      })();
  const initialActiveSlug = dsaProblem?.slug ?? initialChallenge?.slug ?? "default";

  const [challengeIndex, setChallengeIndex] = useState(initialIndex);
  const [languageOverride, setLanguageOverride] = useState<ArenaLanguage | null>(null);
  const storedPreferredLang = useSyncExternalStore(
    subscribePreferredLang,
    getPreferredLangSnapshot,
    getServerPreferredLangSnapshot
  );
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const languageMenuRef = useRef<HTMLDivElement | null>(null);
  const [codeByKey, setCodeByKey] = useState<Record<string, string>>(() => {
    const initialMap: Record<string, string> = {};
    if (
      dsaProblem &&
      initialDsaProgress?.lastCode &&
      initialDsaProgress.lastCode.trim().length > 0 &&
      isSupportedArenaLanguage(initialDsaProgress.lastLanguage)
    ) {
      const progressKey = `${initialActiveSlug}:${initialDsaProgress.lastLanguage}`;
      initialMap[progressKey] = initialDsaProgress.lastCode;
    }
    if (typeof window === "undefined") return initialMap;
    try {
      for (const lang of ARENA_LANGUAGE_ORDER) {
        const key = `${initialActiveSlug}:${lang}`;
        const saved = window.localStorage.getItem(`capabl_arena_${key}`);
        if (saved !== null) {
          initialMap[key] = saved;
        }
      }
      return initialMap;
    } catch {
      return initialMap;
    }
  });
  const [elapsedSec, setElapsedSec] = useState(0);
  const [savedNotice, setSavedNotice] = useState("Ready");

  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [outputCollapsed, setOutputCollapsed] = useState(false);
  const [execution, setExecution] = useState<WorkspaceExecutionState | null>(
    null
  );
  const [evaluation, setEvaluation] = useState<CodeEvaluationResult | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submissions, setSubmissions] =
    useState<ArenaSubmissionSummary[]>(initialSubmissions);
  const [dsaProgress, setDsaProgress] =
    useState<DsaUserProblemProgressView | null>(initialDsaProgress);
  const [dsaSubmissions, setDsaSubmissions] =
    useState<DsaSubmissionItem[]>(initialDsaSubmissions);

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

  // IDE Focus Mode, Editor Prefs, Mobile Pane & Three-Panel Resize State
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [mobilePane, setMobilePane] = useState<"problem" | "editor" | "output">(
    "editor"
  );
  const [showEditorSettings, setShowEditorSettings] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [editorPrefs, setEditorPrefs] = useState<EditorPrefs>(() => {
    if (typeof window === "undefined") return DEFAULT_EDITOR_PREFS;
    try {
      const raw = window.localStorage.getItem(EDITOR_PREFS_STORAGE_KEY);
      if (!raw) return DEFAULT_EDITOR_PREFS;
      const parsed = JSON.parse(raw) as Partial<EditorPrefs>;
      return {
        fontSize:
          parsed.fontSize === 12 ||
          parsed.fontSize === 13 ||
          parsed.fontSize === 14 ||
          parsed.fontSize === 15
            ? parsed.fontSize
            : 13,
        tabSize: parsed.tabSize === 4 ? 4 : 2,
        wordWrap: parsed.wordWrap === "on" ? "on" : "off",
        showMinimap: Boolean(parsed.showMinimap),
      };
    } catch {
      return DEFAULT_EDITOR_PREFS;
    }
  });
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

  const challenge = !isDsaMode
    ? challenges[challengeIndex] ?? challenges[0]
    : undefined;
  const activeSlug = dsaProblem?.slug ?? challenge?.slug ?? "default";
  const problemPoolForPref = dsaProblem
    ? dsaProblem.supportedLanguages.filter(isSupportedArenaLanguage)
    : Object.keys(challenge?.starterCode || {}).filter(isSupportedArenaLanguage);
  const canUseStoredPref =
    !initialDsaProgress?.lastLanguage &&
    storedPreferredLang !== null &&
    verifiedLangSet.has(storedPreferredLang) &&
    (problemPoolForPref.length === 0 || problemPoolForPref.includes(storedPreferredLang));
  const language: ArenaLanguage =
    languageOverride ?? (canUseStoredPref ? storedPreferredLang! : initialLanguage);
  const draftKey = `${activeSlug}:${language}`;

  const starterForLang = isDsaMode
    ? dsaProblem?.starterCode?.[language] ||
      dsaProblem?.starterCode?.typescript ||
      dsaProblem?.starterCode?.python ||
      "// Write your solution here"
    : challenge?.starterCode?.[language] ||
      challenge?.starterCode?.typescript ||
      "// Write your solution here";

  const activeCode = codeByKey[draftKey] ?? starterForLang;
  const savedProgressCodeForLang =
    initialDsaProgress?.lastLanguage === language
      ? initialDsaProgress.lastCode ?? ""
      : "";
  const hasUnsavedDraft =
    activeCode.trim() !== starterForLang.trim() &&
    activeCode !== savedProgressCodeForLang;

  function updateEditorPrefs(patch: Partial<EditorPrefs>) {
    setEditorPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(
          EDITOR_PREFS_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  useEffect(() => {
    const id = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!hasUnsavedDraft || typeof window === "undefined") return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedDraft]);

  // Support Escape (Focus Mode exit), Cmd/Ctrl+Enter (Run), Cmd/Ctrl+Shift+Enter (Submit), and Cmd/Ctrl+. (Focus Mode)
  const shortcutHandlersRef = useRef({
    run: () => {},
    submit: () => {},
    canExecute: false,
  });

  useEffect(() => {
    shortcutHandlersRef.current = {
      run: () => void handleRunCode(),
      submit: () => void handleSubmitSolution(),
      canExecute:
        !running &&
        !submitting &&
        verifiedLangSet.has(language) &&
        !Boolean(dsaProblem && (!dsaProblem.isRunnable || dsaProblem.metadataOnly)),
    };
  });

  useEffect(() => {
    if (!showLanguageMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        languageMenuRef.current &&
        !languageMenuRef.current.contains(e.target as Node)
      ) {
        setShowLanguageMenu(false);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [showLanguageMenu]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (isFocusMode) {
          event.preventDefault();
          setIsFocusMode(false);
        }
        setShowEditorSettings(false);
        setShowShortcuts(false);
        setShowLanguageMenu(false);
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key === ".") {
        event.preventDefault();
        setIsFocusMode((prev) => !prev);
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        if (!shortcutHandlersRef.current.canExecute) return;
        event.preventDefault();
        if (event.shiftKey) {
          shortcutHandlersRef.current.submit();
        } else {
          shortcutHandlersRef.current.run();
        }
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
  }, [isFocusMode, mobilePane, layout.left, layout.center, layout.right]);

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
    setElapsedSec(0);
    setExecution(null);
    setEvaluation(null);
    setErrorMessage(null);
  }

  function handleLanguageChange(nextLang: ArenaLanguage) {
    setLanguageOverride(nextLang);
    setShowLanguageMenu(false);
    setErrorMessage(null);
    if (activeSlug) hydrateDraftIfSaved(activeSlug, nextLang);
    try {
      window.localStorage.setItem(PREFERRED_LANG_STORAGE_KEY, nextLang);
      window.dispatchEvent(new Event(PREFERRED_LANG_EVENT));
    } catch {
      // Ignore
    }
    const nextKey = `${activeSlug}:${nextLang}`;
    const hasDraft =
      codeByKey[nextKey] !== undefined ||
      (typeof window !== "undefined" &&
        window.localStorage.getItem(`capabl_arena_${nextKey}`) !== null);
    setSavedNotice(hasDraft ? "Draft restored" : "Starter loaded");
  }

  function handleFormatCode() {
    editorInstanceRef.current
      ?.getAction?.("editor.action.formatDocument")
      ?.run();
  }

  async function handleRunCode() {
    if (!dsaProblem && !challenge) return;
    setRunning(true);
    setErrorMessage(null);
    setOutputCollapsed(false);
    try {
      const endpoint = dsaProblem ? "/api/problems/run" : "/api/arena/run";
      const payload = dsaProblem
        ? {
            problemId: dsaProblem.id,
            language,
            code: activeCode,
          }
        : {
            challengeSlug: challenge!.slug,
            language,
            code: activeCode,
          };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.execution) setExecution(data.execution);
        setErrorMessage(
          formatFriendlyApiError({
            status: res.status,
            serverError: data.error,
            code: data.code,
            fallback: "Unable to run sample tests right now.",
          })
        );
        return;
      }
      setExecution(data.execution);
      if (data.execution?.status === "sandbox_unavailable") {
        setErrorMessage(
          formatFriendlyApiError({
            code: "SANDBOX_UNAVAILABLE",
            serverError: data.execution.error,
          })
        );
      }
    } catch {
      setErrorMessage("Unable to reach the code runner right now. Please try again.");
    } finally {
      setRunning(false);
    }
  }

  async function handleSubmitSolution() {
    if (!dsaProblem && !challenge) return;
    setSubmitting(true);
    setErrorMessage(null);
    setOutputCollapsed(false);
    try {
      const endpoint = dsaProblem ? "/api/problems/submit" : "/api/arena/submit";
      const payload = dsaProblem
        ? {
            problemId: dsaProblem.id,
            language,
            code: activeCode,
            timeTakenSec: elapsedSec,
          }
        : {
            challengeSlug: challenge!.slug,
            language,
            code: activeCode,
          };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.execution) setExecution(data.execution);
        setErrorMessage(
          formatFriendlyApiError({
            status: res.status,
            serverError: data.message || data.error,
            code: data.code,
            fallback: "Unable to grade your submission right now.",
          })
        );
        return;
      }

      setExecution(data.execution);
      setEvaluation(data.evaluation);

      if (dsaProblem) {
        if (data.submission) {
          setDsaSubmissions((prev) => [data.submission, ...prev]);
        }
        if (data.progress) {
          setDsaProgress({
            status: data.progress.status,
            attemptsCount: data.progress.attemptsCount,
            bestPassRate: data.progress.bestPassRate,
            bestScore: data.progress.bestScore ?? null,
            lastLanguage: data.progress.lastLanguage ?? language,
            lastCode: activeCode,
            bestTimeTakenSec: data.progress.bestTimeTakenSec ?? null,
            firstSolvedAt: data.progress.firstSolvedAt ?? null,
            lastAttemptAt: data.progress.lastAttemptAt ?? null,
          });
        }
        setSavedNotice(
          data.twinUpdated
            ? "Solved & synced to Digital Twin"
            : "Submission saved"
        );
      } else {
        if (data.submission) {
          setSubmissions((prev) => [data.submission, ...prev]);
        }
        setSavedNotice("Submitted & synced to Twin");
      }
    } catch {
      setErrorMessage("Unable to submit your solution right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!dsaProblem && !challenge) {
    return (
      <div className="rounded-lg border border-[#292929] bg-[#171717] p-8 text-center text-sm text-[#999999]">
        No coding challenges found.
      </div>
    );
  }

  const latestChallengeSubmission = challenge
    ? submissions.find((s) => s.challengeId === challenge.id)
    : undefined;
  const latestDsaSubmission = dsaProblem ? dsaSubmissions[0] : undefined;

  const displayQualityScore =
    evaluation?.codeQualityScore ??
    (isDsaMode
      ? latestDsaSubmission?.codeQualityScore
      : latestChallengeSubmission?.codeQualityScore) ??
    null;
  const displayTime =
    evaluation?.timeComplexity ??
    (isDsaMode
      ? latestDsaSubmission?.timeComplexity
      : latestChallengeSubmission?.timeComplexity) ??
    "—";
  const displaySpace =
    evaluation?.spaceComplexity ??
    (isDsaMode
      ? latestDsaSubmission?.spaceComplexity
      : latestChallengeSubmission?.spaceComplexity) ??
    "—";
  const displayFeedback =
    evaluation?.feedback ??
    (isDsaMode
      ? latestDsaSubmission?.aiFeedback
      : latestChallengeSubmission?.aiFeedback) ??
    null;
  const displayAiStatus =
    evaluation?.aiReviewStatus ??
    (isDsaMode
      ? latestDsaSubmission?.aiReviewStatus
      : latestChallengeSubmission?.aiReviewStatus) ??
    null;
  const displayAiModel =
    evaluation?.model ??
    (isDsaMode ? latestDsaSubmission?.aiModel : latestChallengeSubmission?.aiModel) ??
    null;

  const problemLanguagePool: ArenaLanguage[] = dsaProblem
    ? dsaProblem.supportedLanguages.filter(isSupportedArenaLanguage)
    : challenge
      ? (() => {
          const keys = Object.keys(challenge.starterCode || {}).filter(
            isSupportedArenaLanguage
          );
          return keys.length > 0 ? keys : [...ARENA_LANGUAGE_ORDER];
        })()
      : [...ARENA_LANGUAGE_ORDER];

  const capabilityById = new Map(
    (sandboxCapabilities ?? []).map((cap) => [cap.id, cap])
  );

  const availableLanguageOptions = problemLanguagePool
    .filter((id) => verifiedLangSet.has(id))
    .map((id) => {
      const ui = ARENA_LANGUAGE_UI_META[id];
      const cap = capabilityById.get(id);
      return {
        ...ui,
        verifiedVersion: cap?.verifiedVersion ?? ui.runtimeLabel,
      };
    });

  const unavailableProblemLanguages = problemLanguagePool
    .filter((id) => !verifiedLangSet.has(id))
    .map((id) => ({
      ...ARENA_LANGUAGE_UI_META[id],
      reason:
        capabilityById.get(id)?.unavailableReason ||
        "Runtime unavailable in current environment",
    }));

  const activeTitle = dsaProblem?.title ?? challenge?.title ?? "";
  const activeDifficulty = dsaProblem?.difficulty ?? challenge?.difficulty ?? "Medium";
  const dsaMetadataBlocked = Boolean(
    dsaProblem && (!dsaProblem.isRunnable || dsaProblem.metadataOnly)
  );

  const sandboxUnavailableForLanguage = !verifiedLangSet.has(language);
  const sandboxUnavailableForAll = availableLanguageOptions.length === 0;
  const executionBlockedByLocalMode =
    sandboxUnavailableForLanguage || sandboxUnavailableForAll;

  const activeLanguageMeta = ARENA_LANGUAGE_UI_META[language] ?? ARENA_LANGUAGE_UI_META.typescript;
  const activeLanguageCapability = capabilityById.get(language);
  const monacoLang = activeLanguageMeta.monacoId;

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

  const totalDisplayCaseCount = dsaProblem
    ? dsaProblem.sampleTestCases.length + dsaProblem.hiddenCaseCount
    : challenge?.totalCaseCount ?? 0;

  return (
    <div className="space-y-4">
      {dsaProblem && !isFocusMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#292929] bg-[#171717] px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/arena"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#292929] bg-[#1D1D1D] px-2.5 py-1.5 text-xs font-medium text-[#F5F3EE] transition-colors hover:border-[#C6B99F]/50 hover:text-[#C6B99F]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>Problem Bank</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "rounded border px-2 py-0.5 text-[11px] font-medium",
                  formatDifficultyBadge(dsaProblem.difficulty)
                )}
              >
                {dsaProblem.difficulty}
              </span>
              {dsaProgress?.status === "solved" ? (
                <span className="inline-flex items-center gap-1 rounded border border-[#91A58C]/40 bg-[#91A58C]/10 px-2 py-0.5 text-[11px] font-medium text-[#91A58C]">
                  <CheckCircle2 className="h-3 w-3" />
                  Solved
                </span>
              ) : dsaProgress?.status === "attempted" ? (
                <span className="rounded border border-[#C6A56B]/40 bg-[#C6A56B]/10 px-2 py-0.5 text-[11px] font-medium text-[#C6A56B]">
                  Attempted
                </span>
              ) : null}
              <span className="rounded border border-[#292929] bg-[#111111] px-2 py-0.5 text-[11px] text-[#999999]">
                {dsaProblem.source?.name ?? dsaProblem.sourcePlatform}
              </span>
              {typeof dsaProblem.acceptanceRate === "number" && (
                <span className="font-mono text-[11px] text-[#999999]">
                  {Math.round(dsaProblem.acceptanceRate)}% Acceptance
                </span>
              )}
              {dsaProblem.estimatedMinutes && (
                <span className="font-mono text-[11px] text-[#8E8C86]">
                  ~{dsaProblem.estimatedMinutes}m
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={dsaProblem.originalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#292929] bg-[#111111] px-2.5 py-1.5 text-xs text-[#999999] transition-colors hover:border-[#C6B99F]/40 hover:text-[#F5F3EE]"
            >
              <span>Source</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 px-4 py-3 text-xs font-medium text-[#C77D75]"
        >
          {errorMessage}
        </div>
      )}

      {/* Mobile / Tablet Pane Switcher */}
      <div
        role="tablist"
        aria-label="Workspace view"
        className="grid grid-cols-3 gap-1 rounded-lg border border-[#292929] bg-[#111111] p-1 lg:hidden"
      >
        {(
          [
            { id: "problem", label: "Problem" },
            { id: "editor", label: "Editor" },
            {
              id: "output",
              label: execution
                ? `Output (${execution.passedCount}/${execution.totalCount})`
                : "Test Output",
            },
          ] as const
        ).map((pane) => (
          <button
            key={pane.id}
            type="button"
            role="tab"
            aria-selected={mobilePane === pane.id}
            onClick={() => setMobilePane(pane.id)}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
              mobilePane === pane.id
                ? "bg-[#C6B99F] text-[#0B0B0B]"
                : "text-[#999999] hover:text-[#F5F3EE]"
            )}
          >
            {pane.label}
          </button>
        ))}
      </div>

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
            "min-h-0 flex-col overflow-hidden rounded-lg border border-[#292929] bg-[#171717]",
            mobilePane === "problem" ? "flex" : "hidden lg:flex",
            !draggingHandle &&
              "lg:transition-[flex-basis,width,opacity] lg:duration-200 lg:ease-out",
            isFocusMode
              ? "lg:pointer-events-none lg:flex lg:w-0 lg:min-w-0 lg:shrink-0 lg:basis-0 lg:border-0 lg:opacity-0"
              : "lg:shrink-0 lg:basis-[calc(var(--arena-left-w)-6px)] lg:opacity-100"
          )}
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#292929] bg-[#111111] px-4 py-3">
            {dsaProblem ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLeftTab("problem")}
                  className={cn(
                    "rounded border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    leftTab === "problem"
                      ? "border-[#C6B99F]/60 bg-[#C6B99F]/15 text-[#C6B99F]"
                      : "border-[#292929] bg-[#1D1D1D] text-[#999999] hover:text-[#F5F3EE]"
                  )}
                >
                  Problem
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab("submissions")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    leftTab === "submissions"
                      ? "border-[#C6B99F]/60 bg-[#C6B99F]/15 text-[#C6B99F]"
                      : "border-[#292929] bg-[#1D1D1D] text-[#999999] hover:text-[#F5F3EE]"
                  )}
                >
                  <History className="h-3 w-3" />
                  <span>Submissions ({dsaSubmissions.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab("recommended")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    leftTab === "recommended"
                      ? "border-[#C6B99F]/60 bg-[#C6B99F]/15 text-[#C6B99F]"
                      : "border-[#292929] bg-[#1D1D1D] text-[#999999] hover:text-[#F5F3EE]"
                  )}
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Next Picks ({relatedRecommendations.length})</span>
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#999999]">
                    Problem {challengeIndex + 1} of {challenges.length}
                  </span>
                  <span
                    className={cn(
                      "rounded border px-2 py-0.5 text-[11px] font-medium",
                      formatDifficultyBadge(activeDifficulty)
                    )}
                  >
                    {activeDifficulty}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {externalPractice && (
                    <button
                      type="button"
                      onClick={() =>
                        setLeftTab((prev) =>
                          prev === "problem" ? "practice" : "problem"
                        )
                      }
                      className={cn(
                        "rounded border px-2 py-1 text-[11px] font-medium transition-colors",
                        leftTab === "practice"
                          ? "border-[#C6B99F]/60 bg-[#C6B99F]/15 text-[#C6B99F]"
                          : "border-[#292929] bg-[#1D1D1D] text-[#999999] hover:text-[#F5F3EE]"
                      )}
                    >
                      {leftTab === "practice" ? "Back to Problem" : "Extra Practice"}
                    </button>
                  )}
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
              </>
            )}
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {dsaProblem ? (
              leftTab === "submissions" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                      Submission History
                    </h2>
                    <span className="font-mono text-[11px] text-[#8E8C86]">
                      {dsaProgress?.attemptsCount ?? dsaSubmissions.length} attempts
                    </span>
                  </div>

                  {dsaSubmissions.length === 0 ? (
                    <div className="rounded-md border border-[#292929] bg-[#111111] p-4 text-xs leading-relaxed text-[#999999]">
                      No submissions recorded for this problem yet. Run sample tests first or click Submit &amp; Save Score to record an attempt.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {dsaSubmissions.map((sub) => (
                        <div
                          key={sub.id}
                          className="space-y-2 rounded-md border border-[#292929] bg-[#111111] p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "rounded border px-2 py-0.5 text-[10px] font-semibold uppercase",
                                  sub.status === "passed"
                                    ? "border-[#91A58C]/40 bg-[#91A58C]/10 text-[#91A58C]"
                                    : "border-[#C77D75]/40 bg-[#C77D75]/10 text-[#C77D75]"
                                )}
                              >
                                {sub.status === "passed" ? "Passed" : sub.status}
                              </span>
                              <span className="font-mono text-[11px] text-[#F5F3EE]">
                                {sub.passedCount}/{sub.totalCount} tests
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-[#8E8C86]">
                              {sub.language}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#999999]">
                            {sub.codeQualityScore !== null && (
                              <span>Quality: {sub.codeQualityScore}/100</span>
                            )}
                            {sub.timeComplexity && (
                              <span className="font-mono">{sub.timeComplexity}</span>
                            )}
                            <span>
                              {new Date(sub.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          {sub.aiFeedback && (
                            <p className="text-xs leading-relaxed text-[#999999]">
                              {sub.aiFeedback}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : leftTab === "recommended" ? (
                <div className="space-y-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                      Related Next Picks
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#999999]">
                      Next problems selected from your skill profile and practice history.
                    </p>
                  </div>

                  {relatedRecommendations.length === 0 ? (
                    <div className="rounded-md border border-[#292929] bg-[#111111] p-4 text-xs text-[#999999]">
                      No additional recommendations right now. Browse the Problem Bank for more topics.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {relatedRecommendations.map((rec) => (
                        <Link
                          key={rec.problemId}
                          href={`/arena?problem=${encodeURIComponent(rec.slug)}`}
                          className="block space-y-2 rounded-md border border-[#292929] bg-[#111111] p-3.5 transition-colors hover:border-[#C6B99F]/50"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-display text-sm font-semibold text-[#F5F3EE]">
                              {rec.title}
                            </p>
                            <span
                              className={cn(
                                "shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium",
                                formatDifficultyBadge(rec.difficulty)
                              )}
                            >
                              {rec.difficulty}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-[#999999]">
                            {rec.whyRecommended}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#C6B99F]">
                            <span>{rec.targetSkill}</span>
                            {rec.topics.slice(0, 2).map((t) => (
                              <span
                                key={t.topicSlug}
                                className="rounded border border-[#292929] bg-[#171717] px-1.5 py-0.5 text-[#999999]"
                              >
                                {t.topicName}
                              </span>
                            ))}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {dsaProblem.topics.map((topic) => (
                        <Link
                          key={topic.topicSlug}
                          href={`/arena?topic=${encodeURIComponent(topic.topicSlug)}`}
                          className="rounded border border-[#292929] bg-[#111111] px-2 py-0.5 text-[10px] font-medium text-[#C6B99F] transition-colors hover:border-[#C6B99F]/40"
                        >
                          {topic.topicName}
                        </Link>
                      ))}
                    </div>
                    <h1 className="type-h2 font-display text-[#F5F3EE]">
                      {dsaProblem.title}
                    </h1>
                    {dsaMetadataBlocked && (
                      <div className="rounded-md border border-[#C6A56B]/40 bg-[#C6A56B]/10 p-3 text-xs text-[#C6A56B]">
                        This external problem is stored as metadata only and does not include an executable CAPABL test harness. You can open the original problem link above to practice externally.
                      </div>
                    )}
                    <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#D8D4CC]">
                      {dsaProblem.description}
                    </div>
                  </div>

                  {dsaProblem.examples.length > 0 && (
                    <div className="space-y-2.5">
                      <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#F5F3EE]">
                        Examples
                      </h2>
                      <div className="space-y-2.5">
                        {dsaProblem.examples.map((ex, idx) => (
                          <div
                            key={`${idx}-${ex.input ?? "ex"}`}
                            className="space-y-1.5 rounded-md border border-[#292929] bg-[#0B0B0B] p-3 font-mono text-xs leading-relaxed text-[#F5F3EE]"
                          >
                            {ex.input && (
                              <div>
                                <span className="text-[#8E8C86]">Input: </span>
                                <span className="whitespace-pre-wrap">{ex.input}</span>
                              </div>
                            )}
                            {ex.output && (
                              <div>
                                <span className="text-[#8E8C86]">Output: </span>
                                <span className="whitespace-pre-wrap text-[#C6B99F]">
                                  {ex.output}
                                </span>
                              </div>
                            )}
                            {ex.explanation && (
                              <div className="font-sans text-[11px] text-[#999999]">
                                {ex.explanation}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(dsaProblem.inputFormat || dsaProblem.outputFormat) && (
                    <div className="space-y-2.5">
                      {dsaProblem.inputFormat && (
                        <div className="space-y-1">
                          <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#F5F3EE]">
                            Input Format
                          </h2>
                          <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#999999]">
                            {dsaProblem.inputFormat}
                          </p>
                        </div>
                      )}
                      {dsaProblem.outputFormat && (
                        <div className="space-y-1">
                          <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#F5F3EE]">
                            Output Format
                          </h2>
                          <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#999999]">
                            {dsaProblem.outputFormat}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {(dsaProblem.constraintsText ||
                    dsaProblem.timeComplexity ||
                    dsaProblem.spaceComplexity) && (
                    <div className="space-y-2">
                      <h2 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#F5F3EE]">
                        Constraints &amp; Targets
                      </h2>
                      {dsaProblem.constraintsText && (
                        <pre className="whitespace-pre-wrap rounded-md border border-[#292929] bg-[#111111] p-3 font-mono text-[11px] leading-relaxed text-[#999999]">
                          {dsaProblem.constraintsText}
                        </pre>
                      )}
                      {(dsaProblem.timeComplexity || dsaProblem.spaceComplexity) && (
                        <div className="flex flex-wrap gap-2">
                          {dsaProblem.timeComplexity && (
                            <span className="rounded border border-[#292929] bg-[#111111] px-2.5 py-1 font-mono text-[11px] text-[#999999]">
                              Target Time: {dsaProblem.timeComplexity}
                            </span>
                          )}
                          {dsaProblem.spaceComplexity && (
                            <span className="rounded border border-[#292929] bg-[#111111] px-2.5 py-1 font-mono text-[11px] text-[#999999]">
                              Target Space: {dsaProblem.spaceComplexity}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {dsaProblem.source && (
                    <div className="space-y-1 rounded-md border border-[#292929] bg-[#111111] p-3 text-[11px] text-[#8E8C86]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[#999999]">
                          {dsaProblem.source.name} • {dsaProblem.source.licenseName}
                        </span>
                        <a
                          href={dsaProblem.originalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#C6B99F] hover:underline"
                        >
                          <span>Original Problem</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      {dsaProblem.source.attributionText && (
                        <p>{dsaProblem.source.attributionText}</p>
                      )}
                    </div>
                  )}
                </>
              )
            ) : leftTab === "practice" && externalPractice ? (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                    External Practice (Codeforces)
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#999999]">
                    {externalPractice.disclaimer}
                  </p>
                  {externalPractice.notice && (
                    <p className="mt-2 rounded border border-[#C6A56B]/30 bg-[#C6A56B]/10 px-2.5 py-1.5 text-[11px] text-[#C6A56B]">
                      {externalPractice.notice}
                    </p>
                  )}
                </div>

                {externalPractice.problems.length === 0 ? (
                  <p className="rounded border border-[#292929] bg-[#111111] p-4 text-xs text-[#8E8C86]">
                    No Codeforces problems cached yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {externalPractice.problems.map((prob) => (
                      <a
                        key={prob.id}
                        href={prob.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-start justify-between gap-2 rounded-md border border-[#292929] bg-[#111111] p-3 hover:border-[#C6B99F]/50"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#F5F3EE]">
                            {prob.externalId} · {prob.title}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="rounded border border-[#292929] bg-[#171717] px-1.5 py-0.5 text-[10px] text-[#C6B99F]">
                              {prob.difficulty}
                              {prob.rating ? ` (${prob.rating})` : ""}
                            </span>
                            {prob.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="rounded border border-[#292929] px-1.5 py-0.5 text-[10px] text-[#8E8C86]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                        <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#999999]" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ) : challenge ? (
              <>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
                {challenge.constraints.domain || "Systems"} •{" "}
                {challenge.constraints.skillName || "Engineering"}
              </p>
              <h1 className="type-h2 mt-1 font-display text-[#F5F3EE]">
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
              </>
            ) : null}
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
                  "h-3.5 w-3.5 shrink-0 text-[#8E8C86] opacity-0 transition-opacity group-hover:text-[#C6B99F] group-hover:opacity-100 group-focus-visible:opacity-100",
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
            "min-h-[480px] min-w-0 flex-1 flex-col overflow-hidden rounded-lg border bg-[#171717] transition-colors duration-200 lg:flex lg:min-h-0",
            mobilePane === "editor" ? "flex" : "hidden lg:flex",
            isFocusMode ? "border-[#C6B99F]/45" : "border-[#292929]"
          )}
        >
          <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-[#292929] bg-[#111111] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <div ref={languageMenuRef} className="relative">
                <button
                  id="arena-language"
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={showLanguageMenu}
                  aria-label="Select programming language"
                  onClick={() => setShowLanguageMenu((prev) => !prev)}
                  className="inline-flex h-8 items-center gap-2 rounded-md border border-[#292929] bg-[#1D1D1D] px-2.5 text-xs font-medium text-[#F5F3EE] transition-colors hover:border-[#C6B99F]/55 focus:border-[#C6B99F] focus:outline-none"
                >
                  <BrandIcon
                    name={activeLanguageMeta.brandIcon}
                    size={14}
                    tone="champagne"
                  />
                  <span>{activeLanguageMeta.label}</span>
                  <span className="hidden rounded border border-[#292929] bg-[#111111] px-1.5 py-0.5 font-mono text-[10px] text-[#8E8C86] sm:inline-block">
                    {activeLanguageMeta.shortLabel}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#8E8C86]" />
                </button>

                {showLanguageMenu && (
                  <div
                    role="listbox"
                    aria-label="Available programming languages"
                    className="absolute left-0 top-10 z-40 w-72 overflow-hidden rounded-lg border border-[#343434] bg-[#171717] p-1.5 shadow-[0_20px_44px_-16px_rgba(0,0,0,0.92)]"
                  >
                    <div className="px-2 py-1 text-[10px] font-medium uppercase tracking-[0.08em] text-[#8E8C86]">
                      Verified Languages ({availableLanguageOptions.length})
                    </div>
                    {availableLanguageOptions.length === 0 ? (
                      <div className="rounded-md px-2.5 py-2 text-xs text-[#C77D75]">
                        {CAPABL_COPY.states.sandboxUnavailable}
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        {availableLanguageOptions.map((opt) => {
                          const isSelected = opt.id === language;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => handleLanguageChange(opt.id)}
                              className={cn(
                                "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors",
                                isSelected
                                  ? "border border-[#C6B99F]/40 bg-[#C6B99F]/15 text-[#F5F3EE]"
                                  : "border border-transparent text-[#D8D4CC] hover:bg-[#1D1D1D] hover:text-[#F5F3EE]"
                              )}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <BrandIcon
                                  name={opt.brandIcon}
                                  size={14}
                                  tone={isSelected ? "champagne" : "monochrome"}
                                />
                                <div className="min-w-0">
                                  <div className="font-medium text-[#F5F3EE]">
                                    {opt.label}
                                  </div>
                                  <div className="truncate font-mono text-[10px] text-[#8E8C86]">
                                    {opt.verifiedVersion || opt.runtimeLabel}
                                  </div>
                                </div>
                              </div>
                              {isSelected && (
                                <Check className="h-3.5 w-3.5 shrink-0 text-[#C6B99F]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {unavailableProblemLanguages.length > 0 && (
                      <div className="mt-1.5 border-t border-[#292929] px-2.5 pb-1 pt-2 text-[11px] text-[#8E8C86]">
                        <span className="font-medium text-[#999999]">
                          Unavailable in this environment:{" "}
                        </span>
                        {unavailableProblemLanguages.map((u) => u.label).join(", ")}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {isFocusMode && (
                <span className="hidden truncate rounded border border-[#292929] bg-[#171717] px-2.5 py-1 text-xs text-[#999999] sm:inline-block">
                  {activeTitle}
                </span>
              )}
              {hasUnsavedDraft && (
                <Badge variant="champagne" className="hidden sm:inline-flex">
                  Unsaved
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="Format code"
                title="Format code"
                onClick={handleFormatCode}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#999999] transition-colors hover:border-[#C6B99F]/50 hover:text-[#F5F3EE]"
              >
                <AlignLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                aria-expanded={showShortcuts}
                aria-label="Keyboard shortcuts"
                title="Keyboard shortcuts"
                onClick={() => {
                  setShowShortcuts((p) => !p);
                  setShowEditorSettings(false);
                }}
                className={cn(
                  "inline-flex h-8 w-8 items-center justify-center rounded-md border text-xs transition-colors",
                  showShortcuts
                    ? "border-[#C6B99F]/55 bg-[#C6B99F]/15 text-[#C6B99F]"
                    : "border-[#292929] bg-[#1D1D1D] text-[#999999] hover:border-[#C6B99F]/50 hover:text-[#F5F3EE]"
                )}
              >
                <Keyboard className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>

              <button
                type="button"
                aria-expanded={showEditorSettings}
                aria-label="Editor settings"
                title="Editor settings"
                onClick={() => {
                  setShowEditorSettings((p) => !p);
                  setShowShortcuts(false);
                }}
                className={cn(
                  "inline-flex h-8 w-8 items-center justify-center rounded-md border text-xs transition-colors",
                  showEditorSettings
                    ? "border-[#C6B99F]/55 bg-[#C6B99F]/15 text-[#C6B99F]"
                    : "border-[#292929] bg-[#1D1D1D] text-[#999999] hover:border-[#C6B99F]/50 hover:text-[#F5F3EE]"
                )}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>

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
                      : "border-[#292929]/70 bg-[#171717] text-[#8E8C86] opacity-60 cursor-default"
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

            {showEditorSettings && (
              <div className="absolute right-4 top-12 z-30 w-64 space-y-3 rounded-lg border border-[#343434] bg-[#171717] p-3.5 text-xs shadow-[0_20px_44px_-16px_rgba(0,0,0,0.88)]">
                <div className="flex items-center justify-between border-b border-[#292929] pb-2">
                  <span className="font-semibold text-[#F5F3EE]">
                    Editor Settings
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowEditorSettings(false)}
                    className="text-[11px] text-[#8E8C86] hover:text-[#F5F3EE]"
                  >
                    Done
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#999999]">Font Size</span>
                  <select
                    aria-label="Editor font size"
                    value={editorPrefs.fontSize}
                    onChange={(e) =>
                      updateEditorPrefs({
                        fontSize: Number(e.target.value) as 12 | 13 | 14 | 15,
                      })
                    }
                    className="h-7 rounded border border-[#292929] bg-[#111111] px-2 font-mono text-xs text-[#F5F3EE]"
                  >
                    <option value={12}>12 px</option>
                    <option value={13}>13 px</option>
                    <option value={14}>14 px</option>
                    <option value={15}>15 px</option>
                  </select>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#999999]">Tab Width</span>
                  <select
                    aria-label="Editor tab size"
                    value={editorPrefs.tabSize}
                    onChange={(e) =>
                      updateEditorPrefs({
                        tabSize: Number(e.target.value) as 2 | 4,
                      })
                    }
                    className="h-7 rounded border border-[#292929] bg-[#111111] px-2 font-mono text-xs text-[#F5F3EE]"
                  >
                    <option value={2}>2 spaces</option>
                    <option value={4}>4 spaces</option>
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between">
                  <span className="text-[#999999]">Word Wrap</span>
                  <input
                    type="checkbox"
                    checked={editorPrefs.wordWrap === "on"}
                    onChange={(e) =>
                      updateEditorPrefs({
                        wordWrap: e.target.checked ? "on" : "off",
                      })
                    }
                    className="h-3.5 w-3.5 accent-[#C6B99F]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between">
                  <span className="text-[#999999]">Minimap</span>
                  <input
                    type="checkbox"
                    checked={editorPrefs.showMinimap}
                    onChange={(e) =>
                      updateEditorPrefs({ showMinimap: e.target.checked })
                    }
                    className="h-3.5 w-3.5 accent-[#C6B99F]"
                  />
                </label>
              </div>
            )}

            {showShortcuts && (
              <div className="absolute right-4 top-12 z-30 w-64 space-y-2 rounded-lg border border-[#343434] bg-[#171717] p-3.5 text-xs shadow-[0_20px_44px_-16px_rgba(0,0,0,0.88)]">
                <div className="flex items-center justify-between border-b border-[#292929] pb-2">
                  <span className="font-semibold text-[#F5F3EE]">
                    Keyboard Shortcuts
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowShortcuts(false)}
                    className="text-[11px] text-[#8E8C86] hover:text-[#F5F3EE]"
                  >
                    Close
                  </button>
                </div>
                <div className="flex items-center justify-between text-[#999999]">
                  <span>Run sample tests</span>
                  <kbd className="rounded border border-[#292929] bg-[#111111] px-1.5 py-0.5 font-mono text-[10px] text-[#C6B99F]">
                    ⌘ / Ctrl + Enter
                  </kbd>
                </div>
                <div className="flex items-center justify-between text-[#999999]">
                  <span>Submit &amp; save score</span>
                  <kbd className="rounded border border-[#292929] bg-[#111111] px-1.5 py-0.5 font-mono text-[10px] text-[#C6B99F]">
                    ⌘ + Shift + Enter
                  </kbd>
                </div>
                <div className="flex items-center justify-between text-[#999999]">
                  <span>Toggle focus mode</span>
                  <kbd className="rounded border border-[#292929] bg-[#111111] px-1.5 py-0.5 font-mono text-[10px] text-[#C6B99F]">
                    ⌘ / Ctrl + .
                  </kbd>
                </div>
              </div>
            )}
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
                  className="h-full w-full flex-1 resize-none bg-[#0B0B0B] p-4 font-mono text-[13px] leading-relaxed text-[#F5F3EE] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#C6B99F]"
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
                  minimap: { enabled: isFocusMode || editorPrefs.showMinimap },
                  fontSize: editorPrefs.fontSize,
                  tabSize: editorPrefs.tabSize,
                  wordWrap: editorPrefs.wordWrap,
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
              <span className="font-mono text-[11px] text-[#8E8C86]">
                {savedNotice}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (hasUnsavedDraft) {
                    setConfirmResetOpen(true);
                  } else {
                    handleResetStarter();
                  }
                }}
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
                disabled={
                  running ||
                  submitting ||
                  executionBlockedByLocalMode ||
                  dsaMetadataBlocked
                }
                title={
                  dsaMetadataBlocked
                    ? "External metadata-only problem cannot run locally"
                    : executionBlockedByLocalMode
                      ? `${activeLanguageMeta.label} execution requires an active verified sandbox`
                      : "Run against visible sample test cases without saving a score"
                }
                onClick={handleRunCode}
              >
                {running ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                <span>
                  {dsaMetadataBlocked
                    ? "Metadata Only"
                    : executionBlockedByLocalMode
                      ? "Runner unavailable"
                      : running
                        ? "Running..."
                        : "Run Sample Tests"}
                </span>
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={
                  running ||
                  submitting ||
                  executionBlockedByLocalMode ||
                  dsaMetadataBlocked
                }
                title="Execute full hidden + visible test suite and save to Digital Twin"
                onClick={handleSubmitSolution}
              >
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>{submitting ? "Grading..." : "Submit & Save Score"}</span>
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
                  "h-3.5 w-3.5 shrink-0 text-[#8E8C86] opacity-0 transition-opacity group-hover:text-[#C6B99F] group-hover:opacity-100 group-focus-visible:opacity-100",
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
            "min-h-0 flex-col overflow-hidden rounded-lg border border-[#292929] bg-[#171717]",
            mobilePane === "output" ? "flex" : "hidden lg:flex",
            !draggingHandle &&
              "lg:transition-[flex-basis,width,opacity] lg:duration-200 lg:ease-out",
            isFocusMode
              ? "lg:pointer-events-none lg:flex lg:w-0 lg:min-w-0 lg:shrink-0 lg:basis-0 lg:border-0 lg:opacity-0"
              : "lg:shrink-0 lg:basis-[calc(var(--arena-right-w)-6px)] lg:opacity-100"
          )}
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#292929] bg-[#111111] px-4 py-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  running || submitting
                    ? "bg-[#C6B99F]"
                    : execution
                      ? execution.status === "passed"
                        ? "bg-[#91A58C]"
                        : "bg-[#C77D75]"
                      : (latestDsaSubmission ?? latestChallengeSubmission)
                            ?.status === "passed"
                        ? "bg-[#91A58C]"
                        : "bg-[#8E8C86]"
                )}
              />
              {execution?.verdict && (
                <span
                  className={cn(
                    "rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em]",
                    getVerdictBadgeTone(execution.verdict, execution.status)
                  )}
                >
                  {execution.verdict}
                </span>
              )}
              <span className="text-xs font-semibold text-[#F5F3EE]">
                {execution
                  ? `${execution.passedCount}/${execution.totalCount} Passed`
                  : (latestDsaSubmission ?? latestChallengeSubmission)
                    ? `Last: ${(latestDsaSubmission ?? latestChallengeSubmission)!.passedCount}/${(latestDsaSubmission ?? latestChallengeSubmission)!.totalCount}`
                    : `${totalDisplayCaseCount} Test Cases`}
              </span>
              {typeof execution?.durationMs === "number" && (
                <span className="font-mono text-[11px] tabular-nums text-[#8E8C86]">
                  · {execution.durationMs}ms
                </span>
              )}
              {formatMemoryKb(execution?.memoryKb) && (
                <span className="font-mono text-[11px] tabular-nums text-[#8E8C86]">
                  · {formatMemoryKb(execution?.memoryKb)}
                </span>
              )}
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
              {sandboxUnavailableForAll && (
                <div className="rounded-md border border-[#C6A56B]/40 bg-[#C6A56B]/10 p-3 text-xs leading-relaxed text-[#C6A56B]">
                  {CAPABL_COPY.states.sandboxUnavailable}
                </div>
              )}

              {(execution?.runtimeVersion || activeLanguageCapability?.verifiedVersion) && (
                <div className="flex items-center justify-between rounded border border-[#292929] bg-[#111111] px-3 py-1.5 text-[11px] text-[#8E8C86]">
                  <span>Runtime</span>
                  <span className="truncate font-mono text-[#D8D4CC]">
                    {execution?.runtimeVersion ||
                      activeLanguageCapability?.verifiedVersion ||
                      activeLanguageMeta.runtimeLabel}
                  </span>
                </div>
              )}

              {/* Compilation Error Output */}
              {execution?.compileError && (
                <div className="space-y-1.5 rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#C77D75]">
                    Compilation Error
                  </div>
                  <pre className="max-h-40 overflow-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#F5F3EE]">
                    {execution.compileError}
                  </pre>
                </div>
              )}

              {/* Runtime Error Output */}
              {execution?.runtimeError && !execution.compileError && (
                <div className="space-y-1.5 rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#C77D75]">
                    Runtime Error
                  </div>
                  <pre className="max-h-40 overflow-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#F5F3EE]">
                    {execution.runtimeError}
                  </pre>
                </div>
              )}
              {/* Code Quality Card */}
              <div className="space-y-3 rounded-md border border-[#292929] bg-[#111111] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8E8C86]">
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
                    <span className="block text-[10px] uppercase text-[#8E8C86]">
                      Time
                    </span>
                    <span className="mt-0.5 block font-mono text-xs font-medium text-[#F5F3EE]">
                      {displayTime}
                    </span>
                  </div>
                  <div className="rounded border border-[#292929] bg-[#171717] p-2">
                    <span className="block text-[10px] uppercase text-[#8E8C86]">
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
                <h2 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8E8C86]">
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
                          {!tc.passed && tc.hidden && (
                            <p className="mt-1 font-mono text-[11px] text-[#C77D75]">
                              {tc.error || "Hidden test assertion failed."}
                            </p>
                          )}
                          {!tc.passed &&
                            !tc.hidden &&
                            (tc.error || tc.actual !== undefined) && (
                              <div className="mt-1.5 space-y-1 font-mono text-[11px]">
                                {tc.error ? (
                                  <p className="text-[#C77D75]">{tc.error}</p>
                                ) : (
                                  <>
                                    <div className="rounded border border-[#292929] bg-[#0B0B0B] px-2 py-1 text-[#91A58C]">
                                      <span className="text-[#8E8C86]">Expected: </span>
                                      <span className="whitespace-pre-wrap">{tc.expected}</span>
                                    </div>
                                    <div className="rounded border border-[#C77D75]/30 bg-[#C77D75]/10 px-2 py-1 text-[#C77D75]">
                                      <span className="text-[#8E8C86]">Actual: </span>
                                      <span className="whitespace-pre-wrap">{tc.actual}</span>
                                    </div>
                                  </>
                                )}
                              </div>
                            )}
                        </div>
                      ))
                    : dsaProblem
                      ? dsaProblem.sampleTestCases.map((tc) => {
                          const preview = formatSampleInputPreview(tc);
                          return (
                            <div
                              key={tc.id}
                              className="space-y-1 rounded border border-[#292929] bg-[#111111] px-3 py-2 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-[#F5F3EE]">
                                  {tc.name}
                                </span>
                                <span className="font-mono text-[10px] text-[#8E8C86]">
                                  Sample
                                </span>
                              </div>
                              {preview && (
                                <p className="truncate font-mono text-[11px] text-[#8E8C86]">
                                  {preview}
                                </p>
                              )}
                            </div>
                          );
                        })
                      : challenge?.publicCases.map((tc) => (
                          <div
                            key={tc.id}
                            className="flex items-center justify-between rounded border border-[#292929] bg-[#111111] px-3 py-2 text-xs"
                          >
                            <span className="truncate text-[#999999]">
                              {tc.name}
                            </span>
                            <span className="font-mono text-[10px] text-[#8E8C86]">
                              Ready
                            </span>
                          </div>
                        ))}
                  {!execution && dsaProblem && dsaProblem.hiddenCaseCount > 0 && (
                    <div className="rounded border border-[#292929] bg-[#0B0B0B] px-3 py-2 text-[11px] text-[#8E8C86]">
                      +{dsaProblem.hiddenCaseCount} hidden test{" "}
                      {dsaProblem.hiddenCaseCount === 1 ? "case" : "cases"} will
                      run when you submit.
                    </div>
                  )}
                </div>
              </div>

              {/* Console Output (stdout / stderr) */}
              {(execution?.stdout || execution?.stderr) && (
                <div className="space-y-2 rounded-md border border-[#292929] bg-[#111111] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#8E8C86]">
                    <Terminal className="h-3.5 w-3.5 text-[#C6B99F]" />
                    <span>Console Output</span>
                  </div>
                  {execution.stdout && (
                    <pre className="max-h-32 overflow-auto rounded border border-[#292929] bg-[#0B0B0B] p-2 font-mono text-[11px] text-[#F5F3EE]">
                      {execution.stdout}
                    </pre>
                  )}
                  {execution.stderr && (
                    <pre className="max-h-32 overflow-auto rounded border border-[#C77D75]/30 bg-[#C77D75]/10 p-2 font-mono text-[11px] text-[#C77D75]">
                      {execution.stderr}
                    </pre>
                  )}
                </div>
              )}

              {/* AI Twin Feedback */}
              <div className="space-y-2 rounded-md border border-[#292929] bg-[#111111] p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#C6B99F]" />
                    <span className="text-xs font-semibold text-[#F5F3EE]">
                      AI Code Review
                    </span>
                  </div>
                  {displayAiStatus && (
                    <AiStatusBadge
                      status={displayAiStatus}
                      provider={displayAiStatus === "completed" ? "gemini" : "none"}
                      model={displayAiModel}
                    />
                  )}
                </div>

                {displayAiStatus === "unavailable" ? (
                  <p className="rounded border border-[#C6A56B]/30 bg-[#C6A56B]/10 px-2.5 py-2 text-xs leading-relaxed text-[#C6A56B]">
                    Your sandbox tests ran cleanly, but AI code review is temporarily unavailable.
                  </p>
                ) : (
                  <p className="text-xs leading-relaxed text-[#999999]">
                    {displayFeedback ||
                      "Submit your solution to run all visible and hidden test cases and generate an AI review."}
                  </p>
                )}
              </div>

              <div className="flex items-start gap-2 rounded border border-[#292929] bg-[#111111] p-2.5 text-[11px] text-[#8E8C86]">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C6A56B]" />
                <span>
                  Coding results update your Capabl profile and are not formal certifications.
                </span>
              </div>
            </div>
          )}
        </section>
      </div>

      <ConfirmActionDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        tone="warning"
        title="Reset starter code?"
        description="This replaces your current unsaved editor code with the starter template for this language."
        confirmLabel="Reset Code"
        onConfirm={() => {
          handleResetStarter();
          setConfirmResetOpen(false);
        }}
      />
    </div>
  );
}
