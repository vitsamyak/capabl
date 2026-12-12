import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  InterviewWorkspace,
  type SerializedInterviewSession,
} from "@/components/interview/InterviewWorkspace";

export const metadata: Metadata = {
  title: "AI Interview | CAPABL",
  description:
    "Practice live architecture and technical interviews with adaptive follow-up questions and structured rubric feedback.",
};

export default async function InterviewPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth?callbackUrl=/interview");
  }

  const [sessions, user] = await Promise.all([
    db.interviewSession.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        turns: {
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    db.user.findUnique({
      where: { id: session.user.id },
      select: { targetRole: true },
    }),
  ]);

  const serializedSessions: SerializedInterviewSession[] = sessions.map((s) => ({
    id: s.id,
    targetRole: s.targetRole,
    difficulty: s.difficulty,
    durationMinutes: s.durationMinutes,
    category: s.category,
    status: s.status,
    overallScore: s.overallScore,
    technicalAccuracy: s.technicalAccuracy,
    communicationScore: s.communicationScore,
    problemSolvingScore: s.problemSolvingScore,
    clarityScore: s.clarityScore,
    accuracyScore: s.accuracyScore,
    provider: s.provider,
    model: s.model,
    strengths: Array.isArray(s.strengths)
      ? s.strengths.filter((item): item is string => typeof item === "string")
      : [],
    improvements: Array.isArray(s.improvements)
      ? s.improvements.filter((item): item is string => typeof item === "string")
      : [],
    recommendedSteps: s.recommendedSteps,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
    turns: s.turns.map((t) => ({
      id: t.id,
      sessionId: t.sessionId,
      speaker: t.speaker,
      content: t.content,
      focusArea: t.focusArea,
      createdAt: t.createdAt.toISOString(),
    })),
  }));

  return (
    <InterviewWorkspace
      initialSessions={serializedSessions}
      defaultTargetRole={user?.targetRole || "Senior Full-Stack Engineer"}
    />
  );
}
