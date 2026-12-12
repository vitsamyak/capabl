import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getUserDsaProgress } from "@/lib/dsa/progress";
import { CANONICAL_DSA_TOPICS } from "@/lib/dsa/topics";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const [groupedCounts, progress] = await Promise.all([
    db.problemTopic.groupBy({
      by: ["topicSlug"],
      where: {
        problem: {
          isRunnable: true,
          metadataOnly: false,
          licenseVerified: true,
        },
      },
      _count: { problemId: true },
    }),
    getUserDsaProgress(userId),
  ]);

  const countBySlug = new Map(
    groupedCounts.map((row) => [row.topicSlug, row._count.problemId])
  );
  const userTopicBySlug = new Map(
    progress.topicBreakdown.map((t) => [t.topicSlug, t])
  );

  const topics = CANONICAL_DSA_TOPICS.map((topic) => {
    const userMetrics = userTopicBySlug.get(topic.slug);
    return {
      slug: topic.slug,
      name: topic.name,
      twinSkillSlug: topic.twinSkillSlug,
      twinDomain: topic.twinDomain,
      problemCount: countBySlug.get(topic.slug) ?? 0,
      solvedCount: userMetrics?.solvedCount ?? 0,
      attemptedCount: userMetrics?.attemptedCount ?? 0,
      proficiencyScore: userMetrics?.proficiencyScore ?? null,
      isWeakTopic: userMetrics?.isWeakTopic ?? false,
    };
  });

  return NextResponse.json({ topics });
}
