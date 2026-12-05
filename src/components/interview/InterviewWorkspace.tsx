"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { motion } from "motion/react";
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
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { ReadinessRing } from "@/components/charts/ReadinessRing";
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

  const speechSupported = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getSpeechRecognitionConstructor()),
    () => false
  );
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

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
    () =>
      (activeSession?.turns ?? []).filter((t) => t.speaker === "aria"),
    [activeSession]
  );

  const currentPrompt =
    ariaTurns[ariaTurns.length - 1]?.content ??
    "Configure your target role, difficulty, and domain above, then launch a live adaptive interview with Aria.";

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
      setStatusMessage("Live interview session initialized with Aria.");
    } catch {
      setErrorMessage("Network error while starting interview session.");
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
      setStatusMessage("Aria recorded your turn and generated the next probe.");
    } catch {
      setErrorMessage("Network error while submitting interview turn.");
    } finally {
      setSendingTurn(false);
    }
  }

  async function handleCompleteSession() {
    if (!activeSession || activeSession.status !== "active") return;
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
        "Interview completed — rubric scores synced into your Digital Twin."
      );
    } catch {
      setErrorMessage("Network error while grading interview session.");
    } finally {
      setCompleting(false);
    }
  }

  function startVoiceCapture() {
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) return;
    setErrorMessage(null);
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
            prev ? `${prev.trim()} ${finalTranscript.trim()}` : finalTranscript.trim()
          );
        }
        setInterimVoice(interim);
      };

      recognition.onerror = () => {
        setRecording(false);
        setInterimVoice("");
        setErrorMessage(
          "Microphone capture interrupted; continue typing seamlessly below."
        );
      };

      recognition.onend = () => {
        setRecording(false);
        setInterimVoice("");
      };

      recognitionRef.current = recognition;
      recognition.start();
      setRecording(true);
    } catch {
      setRecording(false);
      setErrorMessage("Unable to access microphone; continue via keyboard.");
    }
  }

  function stopVoiceCapture() {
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

  return (
    <div className="space-y-6">
      {/* Header & Session Setup Bar */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-xl border border-[#292929] bg-[#171717] p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
              Adaptive Technical Interview
            </span>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
              AI Interview Simulation
            </h1>
            <p className="mt-1 text-sm text-[#999999]">
              Interactive architecture &amp; system-design probing with structured rubric feedback synced to your Digital Twin.
            </p>
          </div>

          <Button
            type="button"
            onClick={handleStartSession}
            disabled={starting}
          >
            <Play className="h-4 w-4" strokeWidth={1.6} />
            {starting ? "Initializing..." : "Start New Interview"}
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
              className="h-9 rounded-md border border-[#292929] bg-[#1D1D1D] px-3 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs">
            <span className="font-medium text-[#999999]">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as InterviewCategory)}
              className="h-9 rounded-md border border-[#292929] bg-[#1D1D1D] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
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
              className="h-9 rounded-md border border-[#292929] bg-[#1D1D1D] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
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
              className="h-9 rounded-md border border-[#292929] bg-[#1D1D1D] px-3 text-sm text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
            >
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
            </select>
          </label>
        </div>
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 Columns: Active Interview Session + Composer + Transcript */}
        <section className="space-y-4 lg:col-span-8">
          <div className="rounded-xl border border-[#292929] bg-[#171717] p-5">
            {/* Session Status Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#292929] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#C6B99F]/40 bg-[#1D1D1D] font-display text-sm font-semibold text-[#C6B99F]">
                  A
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-semibold text-[#F5F3EE]">
                      Aria · AI Principal Architect
                    </span>
                    {activeSession && (
                      <span
                        className={cn(
                          "rounded-md border px-2 py-0.5 text-[11px] font-medium",
                          isCompleted
                            ? "border-[#C6B99F]/35 bg-[#C6B99F]/10 text-[#C6B99F]"
                            : "border-[#91A58C]/35 bg-[#91A58C]/10 text-[#91A58C]"
                        )}
                      >
                        {isCompleted ? "Completed" : "Live"}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#707070]">
                    {activeSession
                      ? `${activeSession.category} · ${activeSession.difficulty} · ${activeSession.targetRole}`
                      : "No active session selected"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 rounded-md border border-[#292929] bg-[#1D1D1D] px-3 py-1.5 text-xs text-[#999999]">
                  <span>
                    Turn{" "}
                    <strong className="tabular-nums text-[#F5F3EE]">
                      {Math.min(5, Math.max(1, ariaTurns.length || 1))}
                    </strong>{" "}
                    of 5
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
                    onClick={handleCompleteSession}
                    disabled={completing}
                  >
                    {completing ? "Grading..." : "End & Grade"}
                  </Button>
                )}
              </div>
            </div>

            {/* Current Prompt Card */}
            <div className="mt-4 rounded-lg border border-[#292929] bg-[#111111] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Current Prompt
                </span>
                {(focusArea || providerLabel) && (
                  <span className="text-[11px] text-[#707070]">
                    {focusArea ? `${focusArea}` : ""}
                    {focusArea && providerLabel ? " · " : ""}
                    {providerLabel === "deterministic-fallback"
                      ? "Deterministic Heuristic Mode"
                      : providerLabel === "gemini"
                        ? "Gemini Adaptive Engine"
                        : ""}
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[#F5F3EE]">
                {currentPrompt}
              </p>
            </div>

            {/* Composer & Optional Voice Capture */}
            {activeSession && activeSession.status === "active" && (
              <div className="mt-4 space-y-3">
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
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#292929] bg-[#1D1D1D] px-2.5 py-1.5 text-xs text-[#707070]">
                        <MicOff className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Voice unavailable in this browser — type response below
                      </span>
                    )}

                    {recording && (
                      <div
                        aria-label="Microphone capture active"
                        className="flex items-end gap-1 px-1"
                      >
                        {[10, 16, 12, 18, 11].map((heightPx, i) => (
                          <span
                            key={i}
                            className="w-1 rounded-sm bg-[#C6B99F] transition-all duration-150"
                            style={{ height: `${heightPx}px` }}
                          />
                        ))}
                        <span className="ml-1.5 text-xs text-[#C6B99F]">
                          Listening...
                        </span>
                      </div>
                    )}
                  </div>

                  <span className="font-mono text-[11px] tabular-nums text-[#707070]">
                    {draft.length} / 8000
                  </span>
                </div>

                {interimVoice && (
                  <p className="rounded-md border border-[#292929] bg-[#111111] px-3 py-1.5 text-xs italic text-[#999999]">
                    Live voice interim: {interimVoice}
                  </p>
                )}

                <textarea
                  rows={4}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Outline your architectural trade-offs, failure modes, and observability invariants..."
                  className="w-full rounded-lg border border-[#292929] bg-[#111111] p-3.5 text-sm leading-relaxed text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
                />

                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-[#707070]">
                    Aim for concrete latency, consistency, and failure-recovery details across 3–5 turns.
                  </p>
                  <Button
                    type="button"
                    onClick={handleSubmitTurn}
                    disabled={sendingTurn || draft.trim().length < 10}
                  >
                    <Send className="h-3.5 w-3.5" strokeWidth={1.6} />
                    {sendingTurn ? "Aria Reviewing..." : "Send Response"}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Live Transcription Log */}
          <div className="rounded-xl border border-[#292929] bg-[#171717] p-5">
            <div className="flex items-center justify-between border-b border-[#292929] pb-3">
              <h2 className="font-display text-sm font-semibold text-[#F5F3EE]">
                Live Transcription
              </h2>
              <span className="text-xs text-[#707070]">
                {activeSession?.turns.length ?? 0} recorded turn(s)
              </span>
            </div>

            {!activeSession || activeSession.turns.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#707070]">
                Start an interview session to view the structured multi-turn transcript.
              </p>
            ) : (
              <div className="mt-4 max-h-[380px] space-y-3 overflow-y-auto pr-1">
                {activeSession.turns.map((turn) => {
                  const isAria = turn.speaker === "aria";
                  return (
                    <div
                      key={turn.id}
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
                        <span className="font-mono tabular-nums text-[#707070]">
                          {new Date(turn.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#F5F3EE]">
                        {turn.content}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right 4 Columns: Evaluation Summary + Past Sessions */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-[#292929] bg-[#171717] p-5">
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
              Evaluation Summary
            </span>
            <h2 className="mt-1 font-display text-base font-semibold text-[#F5F3EE]">
              Interview Rubric Report
            </h2>

            <div className="mt-5 flex justify-center">
              <ReadinessRing
                value={activeSession?.overallScore ?? 0}
                suffix="/100"
                label={isCompleted ? "Overall Rubric" : "Pending Completion"}
                size={152}
              />
            </div>

            <div className="mt-6 space-y-3.5 border-t border-[#292929] pt-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-[#999999]">Technical Accuracy</span>
                  <span className="font-mono tabular-nums text-[#F5F3EE]">
                    {typeof activeSession?.technicalAccuracy === "number"
                      ? `${activeSession.technicalAccuracy}/100`
                      : "--"}
                  </span>
                </div>
                <ProgressBar
                  value={activeSession?.technicalAccuracy ?? 0}
                  tone="champagne"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-[#999999]">Communication Score</span>
                  <span className="font-mono tabular-nums text-[#F5F3EE]">
                    {typeof activeSession?.communicationScore === "number"
                      ? `${activeSession.communicationScore}/100`
                      : "--"}
                  </span>
                </div>
                <ProgressBar
                  value={activeSession?.communicationScore ?? 0}
                  tone="sage"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-[#999999]">Problem-Solving Score</span>
                  <span className="font-mono tabular-nums text-[#F5F3EE]">
                    {typeof activeSession?.problemSolvingScore === "number"
                      ? `${activeSession.problemSolvingScore}/100`
                      : "--"}
                  </span>
                </div>
                <ProgressBar
                  value={activeSession?.problemSolvingScore ?? 0}
                  tone="champagne"
                />
              </div>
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
                    <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#C6B99F]">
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

            <p className="mt-5 border-t border-[#292929] pt-3 text-[11px] leading-relaxed text-[#707070]">
              Simulated AI rubric scores calibrate your CAPABL Digital Twin and are not formally accredited certifications.
            </p>
          </div>

          {/* Past Interview Sessions */}
          <div className="rounded-xl border border-[#292929] bg-[#171717] p-5">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-[#F5F3EE]">
                <History className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                Session History
              </h3>
              <span className="text-xs text-[#707070]">{sessions.length}</span>
            </div>

            {sessions.length === 0 ? (
              <p className="mt-3 text-xs text-[#707070]">
                No completed or active interviews yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {sessions.slice(0, 6).map((item) => {
                  const selected = item.id === activeSession?.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedSessionId(item.id)}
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
                      <p className="mt-1 truncate text-[11px] text-[#707070]">
                        {item.difficulty} · {item.turns.length} turns
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
