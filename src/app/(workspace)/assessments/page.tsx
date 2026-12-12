import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureChallengesSeeded } from "@/lib/assessments/catalog";
import {
  AssessmentsHub,
  type AssessmentChallengeSummary,
} from "@/components/assessments/AssessmentsHub";

export const metadata: Metadata = {
  title: "Skill Assessments | CAPABL",
  description:
    "Solve coding challenges and realistic workplace engineering scenarios graded against weighted rubrics.",
};

export default async function AssessmentsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth?callbackUrl=/assessments");
  }

  await ensureChallengesSeeded();

  const [challenges, submissions] = await Promise.all([
    db.assessmentChallenge.findMany({
      where: {
        OR: [{ ownerUserId: null }, { ownerUserId: session.user.id }],
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        slug: true,
        ownerUserId: true,
        title: true,
        kind: true,
        difficulty: true,
        prompt: true,
        constraints: true,
      },
    }),
    db.submission.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        challengeId: true,
        language: true,
        passedCount: true,
        totalCount: true,
        codeQualityScore: true,
        timeComplexity: true,
        spaceComplexity: true,
        aiFeedback: true,
        rubricBreakdown: true,
        provider: true,
        aiProvider: true,
        aiModel: true,
        status: true,
        createdAt: true,
        challenge: {
          select: {
            slug: true,
            title: true,
            kind: true,
            difficulty: true,
          },
        },
      },
    }),
  ]);

  const serializedChallenges: AssessmentChallengeSummary[] = challenges.map(
    (c) => ({
      ...c,
      constraints:
        c.constraints && typeof c.constraints === "object"
          ? (c.constraints as AssessmentChallengeSummary["constraints"])
          : {},
    })
  );

  const serializedSubmissions = submissions.map((s) => ({
    ...s,
    rubricBreakdown:
      s.rubricBreakdown && typeof s.rubricBreakdown === "object"
        ? (s.rubricBreakdown as {
            criteriaScores?: Array<{ name: string; score: number; summary: string }>;
            strengths?: string[];
            improvements?: string[];
          })
        : null,
    createdAt: s.createdAt.toISOString(),
  }));

  return (
    <AssessmentsHub
      challenges={serializedChallenges}
      initialSubmissions={serializedSubmissions}
    />
  );
}
