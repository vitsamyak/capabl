import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureChallengesSeeded } from "@/lib/assessments/catalog";
import {
  AssessmentsHub,
  type AssessmentChallengeSummary,
} from "@/components/assessments/AssessmentsHub";

export default async function AssessmentsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth?callbackUrl=/assessments");
  }

  await ensureChallengesSeeded();

  const [challenges, submissions] = await Promise.all([
    db.assessmentChallenge.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        slug: true,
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
    createdAt: s.createdAt.toISOString(),
  }));

  return (
    <AssessmentsHub
      challenges={serializedChallenges}
      initialSubmissions={serializedSubmissions}
    />
  );
}
