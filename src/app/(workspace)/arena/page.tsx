import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureChallengesSeeded } from "@/lib/assessments/catalog";
import type { SandboxTestCase } from "@/lib/sandbox/runner";
import {
  CodingArenaWorkspace,
  type ArenaChallengeView,
} from "@/components/arena/CodingArenaWorkspace";

export default async function CodingArenaPage({
  searchParams,
}: {
  searchParams: Promise<{ challenge?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth?callbackUrl=/arena");
  }

  const { challenge: initialSlug } = await searchParams;
  await ensureChallengesSeeded();

  const [challenges, submissions] = await Promise.all([
    db.assessmentChallenge.findMany({
      where: { kind: "coding" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        difficulty: true,
        prompt: true,
        constraints: true,
        testCases: true,
        starterCode: true,
      },
    }),
    db.submission.findMany({
      where: {
        userId: session.user.id,
        challenge: { kind: "coding" },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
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
      },
    }),
  ]);

  const serializedChallenges: ArenaChallengeView[] = challenges.map((c) => {
    const cases = Array.isArray(c.testCases)
      ? (c.testCases as unknown as SandboxTestCase[])
      : [];
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      difficulty: c.difficulty,
      prompt: c.prompt,
      constraints:
        c.constraints && typeof c.constraints === "object"
          ? (c.constraints as ArenaChallengeView["constraints"])
          : {},
      publicCases: cases
        .filter((tc) => !tc.hidden)
        .map((tc) => ({ id: tc.id, name: tc.name, expected: tc.expected })),
      totalCaseCount: cases.length,
      starterCode:
        c.starterCode && typeof c.starterCode === "object"
          ? (c.starterCode as Record<string, string>)
          : {},
    };
  });

  const serializedSubmissions = submissions.map((s) => ({
    ...s,
    createdAt: s.createdAt.toISOString(),
  }));

  return (
    <CodingArenaWorkspace
      challenges={serializedChallenges}
      initialSlug={initialSlug}
      initialSubmissions={serializedSubmissions}
    />
  );
}
