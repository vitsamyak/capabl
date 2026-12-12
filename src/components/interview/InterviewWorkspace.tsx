"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  History,
  Mic,
  MicOff,
  Play,
  Send,
  ShieldAlert,
  Sparkles,
  Volume2,
} from "lucide-react";
import { ReadinessRing } from "@/components/charts/ReadinessRing";
import BlurText from "@/components/BlurText";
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
import { staggerContainer, staggerItem } from "@/lib/motion/variants";
import { cn } from "@/lib/utils";
import {
  INTERVIEW_CATEGORIES,
  INTERVIEW_DIFFICULTIES,
  type InterviewCategory,
  type InterviewDifficulty,
} from "@/lib/validation";

export interface SerializedInterviewTurn {
  id: string;
  sessionId: string;
  speaker: string;
  content: string;
  focusArea?: string | null;
  createdAt: string;
}

export interface SerializedInterviewSession {
  id: string;
  targetRole: string;
  difficulty: string;
  durationMinutes: number;
  category: string;
  status: string;
  overallScore: number | null;
  technicalAccuracy: number | null;
  communicationScore: number | null;
  problemSolvingScore: number | null;
  clarityScore: number | null;
  accuracyScore: number | null;
  provider?: string | null;
  model?: string | null;
  strengths: string[];
  improvements: string[];
  recommendedSteps: string | null;
  createdAt: string;
  updatedAt: string;
  turns: SerializedInterviewTurn[];
}

interface InterviewWorkspaceProps {
  initialSessions: SerializedInterviewSession[];
  defaultTargetRole: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const emptySubscribe = () => () => {};

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function formatClock(secondsRemaining: number): string {
  const safe = Math.max(0, Math.floor(secondsRemaining));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function InterviewWorkspace({
  initialSessions,
  defaultTargetRole,
}: InterviewWorkspaceProps) {
  const [sessions, setSessions] =
    useState<SerializedInterviewSession[]>(initialSessions);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    initialSessions[0]?.id ?? null
  );

  const [targetRole, setTargetRole] = useState(defaultTargetRole);
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>("Hard");
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [category, setCategory] = useState<InterviewCategory>("System Design");

  const [draft, setDraft] = useState("");
  const [interimVoice, setInterimVoice] = useState("");
  const [focusArea, setFocusArea] = useState<string | null>(null);
  const [providerLabel, setProviderLabel] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [starting, setStarting] = useState(false);
  const [sendingTurn, setSendingTurn] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);

  const speechSupported = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getSpeechRecognitionConstructor()),
    () => false
  );
  const [recording, setRecording] = useState(false);
  const [micBars, setMicBars] = useState<number[]>([8, 12, 10, 14, 9]);
  const [micNote, setMicNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) ?? sessions[0] ?? null,
    [sessions, selectedSessionId]
  );

  useEffect(() => {
    if (!activeSession || activeSession.status !== "active") return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [activeSession]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioContextRef.current?.close().catch(() => {});
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore teardown errors
      }
    };
  }, []);

  const secondsRemaining = useMemo(() => {
    if (!activeSession) return durationMinutes * 60;
    if (activeSession.status !== "active") return 0;
    const startedMs = new Date(activeSession.createdAt).getTime();
    const totalSec = activeSession.durationMinutes * 60;
    const elapsedSec = Math.max(0, Math.floor((nowMs - startedMs) / 1000));
    return Math.max(0, totalSec - elapsedSec);
  }, [activeSession, durationMinutes, nowMs]);

  const ariaTurns = useMemo(
    () => (activeSession?.turns ?? []).filter((t) => t.speaker === "aria"),
    [activeSession]
  );

  const candidateTurnCount = useMemo(
    () =>
      (activeSession?.turns ?? []).filter((t) => t.speaker === "candidate")
        .length,
    [activeSession]
  );

  const currentPrompt =
    ariaTurns[ariaTurns.length - 1]?.content ??
    "Choose your target job, topic, difficulty, and time above, then start a live AI interview.";

  function handleSelectSession(sessionId: string) {
    if (recording) {
      stopVoiceCapture();
    }
    setSelectedSessionId(sessionId);
    setDraft("");
    setInterimVoice("");
    setErrorMessage(null);
    setStatusMessage(null);
    setMicNote(null);
    const next = sessions.find((s) => s.id === sessionId);
    const lastAria = next?.turns
      .filter((t) => t.speaker === "aria")
      .slice(-1)[0];
    setFocusArea(lastAria?.focusArea ?? null);
    setProviderLabel(next?.provider ?? null);
  }

  function speakPrompt() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentPrompt);
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }

  async function handleStartSession() {
    setStarting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/interview/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: targetRole.trim() || defaultTargetRole,
          difficulty,
          durationMinutes,
          category,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to start interview session.");
        return;
      }

      const created: SerializedInterviewSession = {
        ...data.session,
        strengths: [],
        improvements: [],
      };
      setSessions((prev) => [created, ...prev]);
      setSelectedSessionId(created.id);
      setFocusArea(data.focusArea ?? null);
      setProviderLabel(data.provider ?? null);
      setDraft("");
      setNowMs(Date.now());
      setStatusMessage("Interview started — Aria's first question is ready.");
    } catch {
      setErrorMessage("Connection error while starting your interview.");
    } finally {
      setStarting(false);
    }
  }

  async function handleSubmitTurn() {
    if (!activeSession || activeSession.status !== "active") return;
    const responseText = draft.trim();
    if (responseText.length < 10) {
      setErrorMessage("Please enter at least 10 characters before submitting.");
      return;
    }

    if (recording) {
      stopVoiceCapture();
    }

    setSendingTurn(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/interview/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSession.id,
          response: responseText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Unable to submit response.");
        return;
      }

      const updated: SerializedInterviewSession = {
        ...activeSession,
        turns: data.session.turns,
      };
      setSessions((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s))
      );
      setFocusArea(data.focusArea ?? null);
      setProviderLabel(data.provider ?? null);
      setDraft("");
      setInterimVoice("");
      setStatusMessage("Answer saved — Aria asked a follow-up question.");
    } catch {
      setErrorMessage("Connection error while sending your answer.");
    } finally {
      setSendingTurn(false);
    }
  }

  function requestCompleteSession() {
    if (!activeSession || activeSession.status !== "active") return;
    if (candidateTurnCount === 0) {
      setErrorMessage(
        "Answer at least one question before finishing your interview so Aria can evaluate your responses."
      );
      return;
    }
    if (candidateTurnCount < 3) {
      setConfirmEndOpen(true);
      return;
    }
    void handleCompleteSession();
  }

  async function handleCompleteSession() {
    if (!activeSession || activeSession.status !== "active") return;
    setConfirmEndOpen(false);
    if (recording) {
      stopVoiceCapture();
    }

    setCompleting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/interview/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: activeSession.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Unable to grade interview session.");
        return;
      }

      const completedSession: SerializedInterviewSession = {
        ...data.session,
        strengths: Array.isArray(data.session.strengths)
          ? data.session.strengths
          : [],
        improvements: Array.isArray(data.session.improvements)
          ? data.session.improvements
          : [],
      };
      setSessions((prev) =>
        prev.map((s) => (s.id === completedSession.id ? completedSession : s))
      );
      setProviderLabel(data.evaluation?.provider ?? null);
      setStatusMessage(
        "Interview finished — your feedback and scores have been saved to your profile."
      );
    } catch {
      setErrorMessage("Connection error while grading your interview.");
    } finally {
      setCompleting(false);
    }
  }

  async function startVoiceCapture() {
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) return;
    setErrorMessage(null);
    setMicNote(null);
    try {
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event) => {
        let finalTranscript = "";
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          const text = item[0]?.transcript ?? "";
          if (item.isFinal) {
            finalTranscript += `${text} `;
          } else {
            interim += text;
          }
        }
        if (finalTranscript.trim()) {
          setDraft((prev) =>
            prev
              ? `${prev.trim()} ${finalTranscript.trim()}`
              : finalTranscript.trim()
          );
        }
        setInterimVoice(interim);
      };

      recognition.onerror = (evt) => {
        stopVoiceCapture();
        if (evt.error === "not-allowed" || evt.error === "service-not-allowed") {
          setMicNote(
            "Microphone permission was denied — enable mic access in browser settings or type your answer below."
          );
        } else {
          setMicNote(
            "Voice capture stopped — you can keep typing your answer below."
          );
        }
      };

      recognition.onend = () => {
        stopVoiceCapture();
      };

      recognitionRef.current = recognition;
      recognition.start();
      setRecording(true);

      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
          mediaStreamRef.current = stream;
          const AudioCtx =
            window.AudioContext ||
            (
              window as unknown as {
                webkitAudioContext: typeof AudioContext;
              }
            ).webkitAudioContext;
          const ctx = new AudioCtx();
          audioContextRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 32;
          source.connect(analyser);
          const bins = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            analyser.getByteFrequencyData(bins);
            setMicBars([
              Math.max(6, Math.min(22, Math.round((bins[0] ?? 20) / 10))),
              Math.max(6, Math.min(22, Math.round((bins[2] ?? 30) / 9))),
              Math.max(6, Math.min(22, Math.round((bins[4] ?? 25) / 10))),
              Math.max(6, Math.min(22, Math.round((bins[6] ?? 28) / 9))),
              Math.max(6, Math.min(22, Math.round((bins[8] ?? 20) / 10))),
            ]);
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        } catch {
          // SpeechRecognition may still run even if AudioContext visualization is restricted
        }
      }
    } catch {
      stopVoiceCapture();
      setMicNote("Unable to access your microphone; type your answer below.");
    }
  }

  function stopVoiceCapture() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    audioContextRef.current?.close().catch(() => {});
    audioContextRef.current = null;
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setRecording(false);
    setInterimVoice("");
  }

  const isCompleted = activeSession?.status === "completed";
  const strengths = activeSession?.strengths ?? [];
  const improvements = activeSession?.improvements ?? [];
  const currentTurnNumber = Math.min(5, Math.max(1, ariaTurns.length || 1));

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Setup Calibration Header */}
      <motion.section variants={staggerItem}>
        <InteractiveCard padding="lg" featured>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <Badge variant="champagne" dot>
                Practice Technical Interview
              </Badge>
              <PageHeading as="h1" className="mt-2">
                <span className="sr-only">AI Interview Practice</span>
                <span
                  aria-hidden="true"
                  className="inline-flex flex-wrap items-baseline gap-x-2"
                >
                  <BlurText
                    as="span"
                    text="AI Interview"
                    delay={28}
                    animateBy="words"
                    direction="top"
                    trigger="load"
                    className="inline-flex font-display"
                  />
                  <EditorialText tone="champagne">Practice</EditorialText>
                </span>
              </PageHeading>
              <p className="type-body-sm mt-1 text-[#999999]">
                Answer real architecture and engineering questions with adaptive
                follow-ups and structured feedback.
              </p>
            </div>

            <Button
              type="button"
              onClick={handleStartSession}
              disabled={starting}
            >
              <Play className="h-4 w-4" strokeWidth={1.6} />
              {starting ? "Starting..." : "Start New Interview"}
            </Button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#292929] pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1.5 text-xs">
              <span className="font-medium text-[#999999]">Target Role</span>
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Senior Full-Stack Engineer"
                className="h-9 rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs">
              <span className="font-medium text-[#999999]">Category</span>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as InterviewCategory)
                }
                className="h-9 rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
              >
                {INTERVIEW_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs">
              <span className="font-medium text-[#999999]">Difficulty</span>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as InterviewDifficulty)
                }
                className="h-9 rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
              >
                {INTERVIEW_DIFFICULTIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs">
              <span className="font-medium text-[#999999]">Duration</span>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="h-9 rounded-md border border-[#292929] bg-[#111111] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
              >
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
              </select>
            </label>
          </div>
        </InteractiveCard>
      </motion.section>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[#C77D75]/40 bg-[#C77D75]/10 px-4 py-3 text-sm text-[#C77D75]"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" strokeWidth={1.6} />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && !errorMessage && (
        <div className="flex items-center gap-2 rounded-lg border border-[#91A58C]/35 bg-[#91A58C]/10 px-4 py-2.5 text-xs text-[#91A58C]">
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.6} />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Main 12-Col Split Workspace */}
      <motion.div
        variants={staggerItem}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        {/* Left 8 Columns: Active Interview Session + Composer + Transcript */}
        <section className="space-y-4 lg:col-span-8">
          <Card padding="lg" className="space-y-4">
            {/* Session Status Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#292929] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#C6B99F]/40 bg-[#111111] font-display text-sm font-semibold text-[#C6B99F]">
                  A
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-semibold text-[#F5F3EE]">
                      Aria · AI Interviewer
                    </span>
                    {activeSession && (
                      <Badge
                        variant={isCompleted ? "champagne" : "verified"}
                        dot
                      >
                        {isCompleted ? "Completed" : "Live"}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#8E8C86]">
                    {activeSession
                      ? `${activeSession.category} · ${activeSession.difficulty} · ${activeSession.targetRole}`
                      : "No active session selected"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 rounded-md border border-[#292929] bg-[#111111] px-3 py-1.5 text-xs text-[#999999]">
                  <span className="flex items-center gap-1.5">
                    <span>
                      Turn{" "}
                      <strong className="tabular-nums text-[#F5F3EE]">
                        {currentTurnNumber}
                      </strong>{" "}
                      of 5
                    </span>
                    <span className="hidden items-center gap-1 sm:inline-flex">
                      {[1, 2, 3, 4, 5].map((step) => (
                        <span
                          key={step}
                          className={cn(
                            "h-1.5 w-3 rounded-full",
                            step <= currentTurnNumber
                              ? "bg-[#C6B99F]"
                              : "bg-[#292929]"
                          )}
                        />
                      ))}
                    </span>
                  </span>
                  <span className="text-[#292929]">|</span>
                  <Clock className="h-3.5 w-3.5 text-[#C6B99F]" strokeWidth={1.6} />
                  <span className="font-mono tabular-nums text-[#F5F3EE]">
                    {formatClock(secondsRemaining)}
                  </span>
                </div>

                {activeSession && activeSession.status === "active" && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={requestCompleteSession}
                    disabled={completing}
                  >
                    {completing ? "Grading..." : "End & Grade"}
                  </Button>
                )}
              </div>
            </div>

            {/* Current Prompt Card */}
            <div className="rounded-lg border border-[#292929] bg-[#111111] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#C6B99F]">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Current Prompt
                </span>
                <div className="flex items-center gap-2.5">
                  {focusArea && (
                    <Badge variant="neutral">{focusArea}</Badge>
                  )}
                  {(providerLabel || activeSession?.provider) && (
                    <AiStatusBadge
                      provider={providerLabel || activeSession?.provider}
                      model={activeSession?.model}
                    />
                  )}
                  <button
                    type="button"
                    onClick={speakPrompt}
                    title="Read question aloud"
                    className="inline-flex items-center gap-1 rounded border border-[#292929] bg-[#171717] px-2 py-0.5 text-[11px] text-[#999999] transition-colors hover:text-[#F5F3EE]"
                  >
                    <Volume2 className="h-3 w-3" />
                    Read Aloud
                  </button>
                </div>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[#F5F3EE]">
                {currentPrompt}
              </p>
            </div>

            {activeSession?.status === "active" && secondsRemaining === 0 && (
              <div className="rounded-lg border border-[#C6A56B]/40 bg-[#C6A56B]/10 px-4 py-2.5 text-xs text-[#C6A56B]">
                Session time is up — submit your final thought or click End &amp;
                Grade when ready.
              </div>
            )}

            {/* Composer & Optional Voice Capture */}
            {activeSession && activeSession.status === "active" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {speechSupported ? (
                      <Button
                        type="button"
                        variant={recording ? "default" : "secondary"}
                        size="sm"
                        onClick={recording ? stopVoiceCapture : startVoiceCapture}
                      >
                        {recording ? (
                          <>
                            <MicOff className="h-3.5 w-3.5" strokeWidth={1.6} />
                            Stop Voice Capture
                          </>
                        ) : (
                          <>
                            <Mic className="h-3.5 w-3.5" strokeWidth={1.6} />
                            Speak Answer
                          </>
                        )}
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#292929] bg-[#1D1D1D] px-2.5 py-1.5 text-xs text-[#8E8C86]">
                        <MicOff className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Voice unavailable in this browser — type response below
                      </span>
                    )}

                    {recording && (
                      <div
                        aria-label="Microphone capture active"
                        className="flex items-end gap-1 px-1"
                      >
                        {micBars.map((heightPx, i) => (
                          <span
                            key={i}
                            className="w-1 rounded-sm bg-[#C6B99F] transition-all duration-100"
                            style={{ height: `${heightPx}px` }}
                          />
                        ))}
                        <span className="ml-1.5 text-xs text-[#C6B99F]">
                          Listening...
                        </span>
                      </div>
                    )}
                  </div>

                  <span className="font-mono text-[11px] tabular-nums text-[#8E8C86]">
                    {draft.length} / 8000
                  </span>
                </div>

                {micNote && (
                  <p className="rounded-md border border-[#C6A56B]/30 bg-[#C6A56B]/10 px-3 py-1.5 text-xs text-[#C6A56B]">
                    {micNote}
                  </p>
                )}

                {interimVoice && (
                  <p className="rounded-md border border-[#292929] bg-[#111111] px-3 py-1.5 text-xs italic text-[#999999]">
                    Live voice interim: {interimVoice}
                  </p>
                )}

                <textarea
                  rows={4}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      (e.metaKey || e.ctrlKey) &&
                      e.key === "Enter" &&
                      !sendingTurn &&
                      draft.trim().length >= 10
                    ) {
                      e.preventDefault();
                      void handleSubmitTurn();
                    }
                  }}
                  placeholder="Write your answer here — explain how you would design it, key trade-offs, and failure handling..."
                  className="w-full rounded-lg border border-[#292929] bg-[#111111] p-3.5 text-sm leading-relaxed text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#8E8C86]">
                    Share specific examples and trade-offs (min 10 chars ·
                    Ctrl/⌘ + Enter to send).
                  </p>
                  <Button
                    type="button"
                    onClick={handleSubmitTurn}
                    disabled={sendingTurn || draft.trim().length < 10}
                  >
                    <Send className="h-3.5 w-3.5" strokeWidth={1.6} />
                    {sendingTurn ? "Aria is reviewing..." : "Send Answer"}
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Live Transcription Log */}
          <Card padding="lg" className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#292929] pb-3">
              <h2 className="font-display text-sm font-semibold text-[#F5F3EE]">
                Live Transcription
              </h2>
              <Badge variant="neutral">
                {activeSession?.turns.length ?? 0} turn(s)
              </Badge>
            </div>

            {!activeSession || activeSession.turns.length === 0 ? (
              <EmptyState
                compact
                icon={Mic}
                title="No transcript yet"
                description="Start a new interview session above to capture your structured multi-turn Q&A with Aria."
              />
            ) : (
              <div className="max-h-[380px] space-y-3 overflow-y-auto pr-1">
                <AnimatePresence initial={false}>
                  {activeSession.turns.map((turn) => {
                    const isAria = turn.speaker === "aria";
                    return (
                      <motion.div
                        key={turn.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18 }}
                        className={cn(
                          "rounded-lg border p-3.5",
                          isAria
                            ? "border-[#C6B99F]/30 bg-[#111111]"
                            : "border-[#292929] bg-[#1D1D1D]"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span
                            className={cn(
                              "font-semibold uppercase tracking-[0.06em]",
                              isAria ? "text-[#C6B99F]" : "text-[#F5F3EE]"
                            )}
                          >
                            {isAria ? "Aria · Interviewer" : "You · Candidate"}
                          </span>
                          <span className="font-mono tabular-nums text-[#8E8C86]">
                            {new Date(turn.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#F5F3EE]">
                          {turn.content}
                        </p>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </Card>
        </section>

        {/* Right 4 Columns: Evaluation Summary + Past Sessions */}
        <aside className="space-y-4 lg:col-span-4">
          <InteractiveCard padding="lg" featured>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#C6B99F]">
                Interview Summary
              </span>
              {activeSession?.provider && (
                <AiStatusBadge
                  provider={activeSession.provider}
                  model={activeSession.model}
                />
              )}
            </div>
            <h2 className="mt-1 font-display text-base font-semibold text-[#F5F3EE]">
              Your Interview Feedback
            </h2>

            <div className="mt-5 flex justify-center">
              <ReadinessRing
                value={activeSession?.overallScore ?? 0}
                suffix="/100"
                label={isCompleted ? "Overall Rubric" : "Pending Completion"}
                size={152}
                tone={
                  (activeSession?.overallScore ?? 0) >= 75
                    ? "sage"
                    : "champagne"
                }
              />
            </div>

            <div className="mt-6 space-y-3.5 border-t border-[#292929] pt-4">
              {(
                [
                  {
                    label: "Technical Knowledge",
                    val: activeSession?.technicalAccuracy,
                    tone: "champagne",
                  },
                  {
                    label: "Problem-Solving",
                    val: activeSession?.problemSolvingScore,
                    tone: "champagne",
                  },
                  {
                    label: "Communication",
                    val: activeSession?.communicationScore,
                    tone: "sage",
                  },
                  {
                    label: "Clarity",
                    val: activeSession?.clarityScore,
                    tone: "sage",
                  },
                  {
                    label: "Accuracy",
                    val: activeSession?.accuracyScore,
                    tone: "champagne",
                  },
                ] as const
              ).map((metric) => (
                <div key={metric.label}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-[#999999]">{metric.label}</span>
                    <span className="font-mono tabular-nums text-[#F5F3EE]">
                      {typeof metric.val === "number"
                        ? `${metric.val}/100`
                        : "--"}
                    </span>
                  </div>
                  <ProgressBar value={metric.val ?? 0} tone={metric.tone} />
                </div>
              ))}
            </div>

            {isCompleted && (
              <div className="mt-5 space-y-4 border-t border-[#292929] pt-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#91A58C]">
                    Strengths
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#F5F3EE]">
                    {strengths.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#91A58C]"
                          strokeWidth={1.6}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#C6A56B]">
                    Areas of Improvement
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#999999]">
                    {improvements.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <AlertCircle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C6A56B]"
                          strokeWidth={1.6}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {activeSession?.recommendedSteps && (
                  <div className="rounded-lg border border-[#292929] bg-[#111111] p-3">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#C6B99F]">
                      Recommended Next Steps
                    </span>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#999999]">
                      {activeSession.recommendedSteps}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link
                        href="/analytics"
                        className={cn(
                          buttonVariants({ variant: "secondary", size: "sm" })
                        )}
                      >
                        Career Analytics
                        <ArrowRight className="h-3 w-3" strokeWidth={1.6} />
                      </Link>
                      <Link
                        href="/arena"
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" })
                        )}
                      >
                        Coding Arena
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            <p className="mt-5 border-t border-[#292929] pt-3 text-[11px] leading-relaxed text-[#8E8C86]">
              Generated by Capabl AI Interviewer (not human feedback or a formal
              certification).
            </p>
          </InteractiveCard>

          {/* Past Interview Sessions */}
          <Card padding="lg" className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-[#F5F3EE]">
                <History className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                Session History
              </h3>
              <Badge variant="neutral">{sessions.length}</Badge>
            </div>

            {sessions.length === 0 ? (
              <p className="text-xs text-[#8E8C86]">
                No completed or active interviews yet.
              </p>
            ) : (
              <div className="space-y-2">
                {sessions.slice(0, 6).map((item) => {
                  const selected = item.id === activeSession?.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSession(item.id)}
                      className={cn(
                        "w-full rounded-lg border p-3 text-left transition-colors duration-150",
                        selected
                          ? "border-[#C6B99F]/60 bg-[#1D1D1D]"
                          : "border-[#292929] bg-[#111111] hover:border-[#3D3D3D]"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-[#F5F3EE]">
                          {item.category}
                        </span>
                        <span className="font-mono tabular-nums text-[#C6B99F]">
                          {typeof item.overallScore === "number"
                            ? `${item.overallScore}/100`
                            : "Live"}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[11px] text-[#8E8C86]">
                        {item.difficulty} · {item.turns.length} turns
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </aside>
      </motion.div>

      <ConfirmActionDialog
        open={confirmEndOpen}
        onOpenChange={setConfirmEndOpen}
        tone="warning"
        title="End interview and grade now?"
        description={`You have completed ${candidateTurnCount} answer(s) so far. Aria will grade the conversation now and sync the scores to your Digital Twin.`}
        confirmLabel="End & Grade"
        busy={completing}
        busyLabel="Grading..."
        onConfirm={handleCompleteSession}
      />
    </motion.div>
  );
}
