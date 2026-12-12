import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { aiUnavailableNextResponse } from "@/lib/ai/client";
import { extractSkillsFromEvidence } from "@/lib/ai/extract-skills";
import { enqueueBackgroundJob } from "@/lib/jobs/runner";
import { syncCareerRoadmapForUser } from "@/lib/roadmap/engine";
import { computeOverallAndReadiness } from "@/lib/twin/engine";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";

export const maxDuration = 120;

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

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

  const { searchParams } = new URL(req.url);
  if (searchParams.get("async") === "true") {
    const queued = await enqueueBackgroundJob({
      userId,
      kind: "twin_build",
      initialLabel: "Updating your Digital Twin scores...",
      run: async ({ setProgress }) => {
        await setProgress(45, "Analyzing your uploaded work with AI...");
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
        if (!extraction.ok) {
          throw new Error(extraction.message);
        }
        await setProgress(80, "Saving skill links and recalculating scores...");
        const counts = await db.user.findUnique({
          where: { id: userId },
          select: {
            _count: {
              select: { submissions: true, interviewSessions: true },
            },
          },
        });
        const { overallScore, readinessScore, breakdown } =
          computeOverallAndReadiness({
            skills: extraction.skills.map((s) => ({
              score: s.score,
              verificationStatus:
                s.artifactIds.length > 0 ? "Inferred" : "Unverified",
            })),
            artifactsCount: artifacts.length,
            submissionsCount: counts?._count.submissions ?? 0,
            interviewsCount: counts?._count.interviewSessions ?? 0,
          });
        const validArtifactIds = new Set(artifacts.map((a) => a.id));
        await db.$transaction(async (tx) => {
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
                aiStatus: extraction.aiStatus,
                aiProvider: extraction.provider,
                aiModel: extraction.model,
                scoreBreakdown: breakdown as unknown as Prisma.InputJsonValue,
                lastSyncedAt: new Date(),
              },
            });
          } else {
            twin = await tx.digitalTwin.update({
              where: { id: twin.id },
              data: {
                targetRole,
                overallScore,
                readinessScore,
                aiStatus: extraction.aiStatus,
                aiProvider: extraction.provider,
                aiModel: extraction.model,
                scoreBreakdown: breakdown as unknown as Prisma.InputJsonValue,
                lastSyncedAt: new Date(),
              },
            });
          }
          for (const extracted of extraction.skills) {
            const skill = await tx.skill.upsert({
              where: { slug: extracted.slug },
              update: { name: extracted.name, domain: extracted.domain },
              create: {
                slug: extracted.slug,
                name: extracted.name,
                domain: extracted.domain,
              },
            });
            const validLinks = extracted.artifactIds.filter((id) =>
              validArtifactIds.has(id)
            );
            const sourceKind = validLinks.length > 0 ? "inferred" : "declared";
            const verificationStatus =
              validLinks.length > 0 ? "Inferred" : "Unverified";
            const twinSkill = await tx.twinSkill.upsert({
              where: {
                twinId_skillId: { twinId: twin.id, skillId: skill.id },
              },
              update: {
                score: extracted.score,
                confidence: extracted.confidence,
                verificationStatus,
                rationale: extracted.rationale,
                sourceKind,
                aiProvider: extraction.provider,
                aiModel: extraction.model,
              },
              create: {
                twinId: twin.id,
                skillId: skill.id,
                score: extracted.score,
                targetBenchmark: 80,
                verificationStatus,
                confidence: extracted.confidence,
                rationale: extracted.rationale,
                sourceKind,
                aiProvider: extraction.provider,
                aiModel: extraction.model,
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
            }
          }
        });
        await syncCareerRoadmapForUser(userId).catch(() => {});
        return { skillsCount: extraction.skills.length };
      },
    });
    return NextResponse.json(
      { async: true, job: queued.job, deduplicated: queued.deduplicated },
      { status: 202 }
    );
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

  if (!extraction.ok) {
    return aiUnavailableNextResponse(extraction);
  }

  const counts = await db.user.findUnique({
    where: { id: userId },
    select: {
      _count: {
        select: {
          submissions: true,
          interviewSessions: true,
        },
      },
    },
  });

  const { overallScore, readinessScore, breakdown } = computeOverallAndReadiness({
    skills: extraction.skills.map((s) => ({
      score: s.score,
      verificationStatus: s.artifactIds.length > 0 ? "Inferred" : "Unverified",
    })),
    artifactsCount: artifacts.length,
    submissionsCount: counts?._count.submissions ?? 0,
    interviewsCount: counts?._count.interviewSessions ?? 0,
  });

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
          aiStatus: extraction.aiStatus,
          aiProvider: extraction.provider,
          aiModel: extraction.model,
          scoreBreakdown: breakdown as unknown as Prisma.InputJsonValue,
          lastSyncedAt: new Date(),
        },
      });
    } else {
      twin = await tx.digitalTwin.update({
        where: { id: twin.id },
        data: {
          targetRole,
          overallScore,
          readinessScore,
          aiStatus: extraction.aiStatus,
          aiProvider: extraction.provider,
          aiModel: extraction.model,
          scoreBreakdown: breakdown as unknown as Prisma.InputJsonValue,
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
      const sourceKind = validLinks.length > 0 ? "inferred" : "declared";
      const verificationStatus = validLinks.length > 0 ? "Inferred" : "Unverified";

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
          rationale: extracted.rationale,
          sourceKind,
          aiProvider: extraction.provider,
          aiModel: extraction.model,
        },
        create: {
          twinId: twin.id,
          skillId: skill.id,
          score: extracted.score,
          targetBenchmark: 80,
          verificationStatus,
          confidence: extracted.confidence,
          rationale: extracted.rationale,
          sourceKind,
          aiProvider: extraction.provider,
          aiModel: extraction.model,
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
        title: "Digital Twin Built",
        description: `Analyzed ${extraction.skills.length} skills with ${linkedCount} supporting work link(s) via ${extraction.provider} (${extraction.model}).`,
        scoreDelta: overallScore,
      },
    });

    return { twin, skillsCount: extraction.skills.length, linkedCount };
  });

  await syncCareerRoadmapForUser(userId).catch(() => {});

  return NextResponse.json({
    twin: synthesized.twin,
    skillsCount: synthesized.skillsCount,
    linkedCount: synthesized.linkedCount,
    aiStatus: extraction.aiStatus,
    provider: extraction.provider,
    model: extraction.model,
    breakdown,
  });
}
