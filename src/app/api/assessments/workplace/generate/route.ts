import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { aiUnavailableNextResponse } from "@/lib/ai/client";
import { generateCustomWorkplaceScenario } from "@/lib/ai/workplace-generator";
import { slugifySkill } from "@/lib/ai/extract-skills";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";

export const maxDuration = 60;

const generateRequestSchema = z.object({
  taskType: z
    .enum([
      "bugfix",
      "pr_review",
      "db_schema",
      "performance",
      "frontend",
      "docs",
      "architecture",
    ])
    .default("architecture"),
  difficulty: z.enum(["Easy", "Medium", "Hard"]).default("Medium"),
});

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

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const parsed = generateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please select a valid scenario type and difficulty." },
      { status: 400 }
    );
  }

  const [user, activeTwin] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: { targetRole: true, selectedSkills: true },
    }),
    db.digitalTwin.findFirst({
      where: { userId, status: "active" },
      orderBy: { updatedAt: "desc" },
      select: {
        skills: {
          orderBy: { score: "asc" },
          take: 5,
          select: { skill: { select: { name: true } } },
        },
      },
    }),
  ]);

  const targetRole = user?.targetRole || "Senior Full-Stack Engineer";
  const focusSkills =
    activeTwin?.skills.map((s) => s.skill.name) ?? user?.selectedSkills ?? [];

  const generated = await generateCustomWorkplaceScenario({
    targetRole,
    taskType: parsed.data.taskType,
    difficulty: parsed.data.difficulty,
    focusSkills,
  });

  if (!generated.ok) {
    return aiUnavailableNextResponse(generated);
  }

  const g = generated.data;
  const slug = `custom-${parsed.data.taskType}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;

  const created = await db.assessmentChallenge.create({
    data: {
      slug,
      ownerUserId: userId,
      title: g.title,
      kind: "workplace",
      difficulty: g.difficulty,
      prompt: g.prompt,
      constraints: {
        domain: g.domain,
        skillSlug: slugifySkill(g.skillName),
        skillName: g.skillName,
        stakeholder: g.stakeholder,
        contextBullets: g.contextBullets,
        rubricCriteria: g.rubricCriteria,
        estimatedMinutes: g.estimatedMinutes,
        generatedBy: generated.provider,
        generatedModel: generated.model,
      } as unknown as Prisma.InputJsonValue,
      testCases: [] as unknown as Prisma.InputJsonValue,
      starterCode: {
        architectureChoice: "",
        tradeoffs: "",
        executionPlan: "",
      } as unknown as Prisma.InputJsonValue,
    },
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
  });

  return NextResponse.json(
    {
      scenario: created,
      provider: generated.provider,
      model: generated.model,
    },
    { status: 201 }
  );
}
