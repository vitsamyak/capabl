import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { extractSkillsFromEvidence } from "@/lib/ai/extract-skills";
import { syncCareerRoadmapForUser } from "@/lib/roadmap/engine";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.aiSynthesis,
    userId,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      targetRole: true,
      selectedSkills: true,
      evidenceArtifacts: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          type: true,
          title: true,
          subtitle: true,
          sourceUrl: true,
          metadata: true,
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const targetRole = user.targetRole || "Senior Full-Stack Engineer";
  const artifacts = user.evidenceArtifacts.map((item) => ({
    ...item,
    metadata:
      item.metadata && typeof item.metadata === "object"
        ? (item.metadata as Record<string, unknown>)
        : null,
  }));

  const extraction = await extractSkillsFromEvidence({
    targetRole,
    selectedSkills: user.selectedSkills,
    artifacts,
  });

  const overallScore = extraction.skills.length
    ? Math.round(
        extraction.skills.reduce((sum, item) => sum + item.score, 0) /
          extraction.skills.length
      )
    : 0;
  const evidenceBoost = Math.min(10, artifacts.length * 2);
  const readinessScore = Math.min(100, overallScore + evidenceBoost);

  const validArtifactIds = new Set(artifacts.map((a) => a.id));

  const synthesized = await db.$transaction(async (tx) => {
    let twin = await tx.digitalTwin.findFirst({
      where: { userId, status: "active" },
      orderBy: { updatedAt: "desc" },
    });

    if (!twin) {
      twin = await tx.digitalTwin.create({
        data: {
          userId,
          version: "v1.0",
          targetRole,
          overallScore,
          readinessScore,
          status: "active",
        },
      });
    } else {
      twin = await tx.digitalTwin.update({
        where: { id: twin.id },
        data: {
          targetRole,
          overallScore,
          readinessScore,
          lastSyncedAt: new Date(),
        },
      });
    }

    let linkedCount = 0;

    for (const extracted of extraction.skills) {
      const skill = await tx.skill.upsert({
        where: { slug: extracted.slug },
        update: {
          name: extracted.name,
          domain: extracted.domain,
        },
        create: {
          slug: extracted.slug,
          name: extracted.name,
          domain: extracted.domain,
        },
      });

      const validLinks = extracted.artifactIds.filter((id) =>
        validArtifactIds.has(id)
      );
      const verificationStatus =
        validLinks.length > 0 ? "Inferred" : "Unverified";

      const twinSkill = await tx.twinSkill.upsert({
        where: {
          twinId_skillId: {
            twinId: twin.id,
            skillId: skill.id,
          },
        },
        update: {
          score: extracted.score,
          confidence: extracted.confidence,
          verificationStatus,
        },
        create: {
          twinId: twin.id,
          skillId: skill.id,
          score: extracted.score,
          targetBenchmark: 80,
          verificationStatus,
          confidence: extracted.confidence,
        },
      });

      for (const artifactId of validLinks) {
        await tx.skillEvidenceLink.upsert({
          where: {
            twinSkillId_artifactId: {
              twinSkillId: twinSkill.id,
              artifactId,
            },
          },
          update: { weight: 1.0 },
          create: {
            twinSkillId: twinSkill.id,
            artifactId,
            weight: 1.0,
          },
        });
        linkedCount += 1;
      }
    }

    await tx.user.update({
      where: { id: userId },
      data: {
        onboardingCompleted: true,
        onboardingStep: 8,
      },
    });

    await tx.twinActivityEvent.create({
      data: {
        userId,
        kind: "twin_synthesized",
        title: "Digital Twin baseline synthesized",
        description: `Extracted ${extraction.skills.length} skills and linked ${linkedCount} evidence associations (${extraction.provider}).`,
        scoreDelta: overallScore,
      },
    });

    return { twin, skillsCount: extraction.skills.length, linkedCount };
  });

  await syncCareerRoadmapForUser(userId);

  return NextResponse.json({
    twin: synthesized.twin,
    skillsCount: synthesized.skillsCount,
    linkedCount: synthesized.linkedCount,
    provider: extraction.provider,
  });
}
