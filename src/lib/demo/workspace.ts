import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export const JUDGE_WORKSPACE_COOKIE = "capabl_judge_ws";
export const JUDGE_WORKSPACE_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 14; // 14 days
const DEFAULT_JUDGE_DEMO_TTL_HOURS = 168; // 7 days inactive retention

export function resolveJudgeDemoTtlHours(
  env: Record<string, string | undefined> = process.env
): number {
  const parsed = Number(env.JUDGE_DEMO_TTL_HOURS);
  if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 24 * 90) {
    return Math.floor(parsed);
  }
  return DEFAULT_JUDGE_DEMO_TTL_HOURS;
}

export function getWorkspaceExpirationCutoff(
  nowMs: number = Date.now(),
  env: Record<string, string | undefined> = process.env
): Date {
  const ttlMs = resolveJudgeDemoTtlHours(env) * 60 * 60 * 1000;
  return new Date(nowMs - ttlMs);
}

export function hashWorkspaceToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}

export interface ProvisionedJudgeWorkspaceResult {
  user: {
    id: string;
    email: string;
    name: string | null;
    isDemo: boolean;
    role: string;
    onboardingCompleted: boolean;
  };
  workspaceCookieValue: string | null;
  created: boolean;
}

/**
 * Restores the caller browser's dedicated Judge Demo workspace from its server-signed
 * opaque HttpOnly cookie or provisions a brand-new empty workspace from zero.
 * Never uses IP address or browser fingerprinting.
 */
export async function provisionOrRestoreJudgeWorkspace(
  rawCookieToken?: string | null
): Promise<ProvisionedJudgeWorkspaceResult> {
  const now = new Date();
  const cutoff = getWorkspaceExpirationCutoff(now.getTime());

  const normalizedCookie = rawCookieToken?.trim();
  if (normalizedCookie && normalizedCookie.length >= 16) {
    const tokenHash = hashWorkspaceToken(normalizedCookie);
    const existing = await db.user.findUnique({
      where: { demoWorkspaceHash: tokenHash },
      select: {
        id: true,
        email: true,
        name: true,
        isDemo: true,
        role: true,
        onboardingCompleted: true,
        demoLastActiveAt: true,
      },
    });

    if (
      existing &&
      existing.isDemo &&
      existing.role === "judge_demo" &&
      (!existing.demoLastActiveAt || existing.demoLastActiveAt > cutoff)
    ) {
      await db.user.update({
        where: { id: existing.id },
        data: { demoLastActiveAt: now },
      });

      return {
        user: {
          id: existing.id,
          email: existing.email,
          name: existing.name,
          isDemo: existing.isDemo,
          role: existing.role,
          onboardingCompleted: existing.onboardingCompleted,
        },
        workspaceCookieValue: null,
        created: false,
      };
    }
  }

  const rawWorkspaceToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashWorkspaceToken(rawWorkspaceToken);
  const shortId = crypto.randomBytes(6).toString("hex");
  const email = `judge+${shortId}@sandbox.capabl.invalid`;
  const publicHandle = `judge-${shortId}`;

  const created = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`capabl-judge-ws:${tokenHash}`}))`;

    const user = await tx.user.create({
      data: {
        email,
        name: null,
        passwordHash: null,
        publicHandle,
        isPublic: false,
        targetRole: "Senior Full-Stack Engineer",
        selectedSkills: [],
        onboardingStep: 1,
        onboardingCompleted: false,
        accentColor: "#C6B99F",
        isDemo: true,
        role: "judge_demo",
        demoWorkspaceHash: tokenHash,
        demoLastActiveAt: now,
      },
      select: {
        id: true,
        email: true,
        name: true,
        isDemo: true,
        role: true,
        onboardingCompleted: true,
      },
    });

    await tx.digitalTwin.create({
      data: {
        userId: user.id,
        version: "v1.0",
        targetRole: "Senior Full-Stack Engineer",
        overallScore: 0,
        readinessScore: 0,
        status: "draft",
      },
    });

    return user;
  });

  return {
    user: created,
    workspaceCookieValue: rawWorkspaceToken,
    created: true,
  };
}

export async function clearUserSandboxRecords(
  tx: Prisma.TransactionClient,
  userId: string
): Promise<void> {
  await tx.skillEvidenceLink.deleteMany({
    where: { artifact: { userId } },
  });
  await tx.evidenceArtifact.deleteMany({ where: { userId } });
  await tx.twinSkill.deleteMany({ where: { twin: { userId } } });
  await tx.digitalTwin.deleteMany({ where: { userId } });
  await tx.submission.deleteMany({ where: { userId } });
  if (typeof tx.assessmentChallenge?.deleteMany === "function") {
    await tx.assessmentChallenge.deleteMany({ where: { ownerUserId: userId } });
  }
  await tx.interviewTurn.deleteMany({ where: { session: { userId } } });
  await tx.interviewSession.deleteMany({ where: { userId } });
  await tx.milestoneTask.deleteMany({
    where: { milestone: { roadmap: { userId } } },
  });
  await tx.roadmapMilestone.deleteMany({ where: { roadmap: { userId } } });
  await tx.careerRoadmap.deleteMany({ where: { userId } });
  await tx.twinActivityEvent.deleteMany({ where: { userId } });
  await tx.passwordResetToken.deleteMany({ where: { userId } });
  if (typeof tx.backgroundJob?.deleteMany === "function") {
    await tx.backgroundJob.deleteMany({ where: { userId } });
  }
  if (typeof tx.problemRecommendation?.deleteMany === "function") {
    await tx.problemRecommendation.deleteMany({ where: { userId } });
  }
  if (typeof tx.problemSubmission?.deleteMany === "function") {
    await tx.problemSubmission.deleteMany({ where: { userId } });
  }
  if (typeof tx.userProblemProgress?.deleteMany === "function") {
    await tx.userProblemProgress.deleteMany({ where: { userId } });
  }
}

/**
 * Concurrency-safe atomic reset returning ONLY the caller's Judge Demo workspace
 * to an empty initial state ready for Step 1 onboarding while preserving its
 * active session cookie and leaving all other workspaces & real users untouched.
 */
export async function resetJudgeWorkspace(userId: string) {
  return db.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, isDemo: true, role: true },
    });

    if (!target || !target.isDemo || target.role !== "judge_demo") {
      throw new Error(
        "Workspace reset is restricted strictly to individual Judge Demo workspaces."
      );
    }

    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`capabl-judge-reset:${target.id}`}))`;

    await clearUserSandboxRecords(tx, target.id);

    await tx.user.update({
      where: { id: target.id },
      data: {
        name: null,
        image: null,
        bio: null,
        location: null,
        headline: null,
        educationInstitution: null,
        educationDegree: null,
        graduationYear: null,
        targetRole: "Senior Full-Stack Engineer",
        selectedSkills: [],
        githubUsername: null,
        githubConnectedAt: null,
        resumeFileName: null,
        resumeParsedAt: null,
        onboardingStep: 1,
        onboardingCompleted: false,
        isPublic: false,
        accentColor: "#C6B99F",
        demoLastActiveAt: new Date(),
      },
    });

    await tx.digitalTwin.create({
      data: {
        userId: target.id,
        version: "v1.0",
        targetRole: "Senior Full-Stack Engineer",
        overallScore: 0,
        readinessScore: 0,
        status: "draft",
      },
    });

    return {
      reset: true,
      userId: target.id,
      redirectTo: "/onboarding",
    };
  });
}

/**
 * Bounded background/opportunistic cleanup of expired inactive individual judge
 * sandboxes. Preserves active judges, real users (isDemo=false), and any legacy
 * unhashed rows (demoWorkspaceHash=null).
 */
export async function cleanupExpiredJudgeWorkspaces(
  maxBatch = 5,
  nowMs: number = Date.now()
): Promise<number> {
  if (typeof db.user?.findMany !== "function") {
    return 0;
  }
  const cutoff = getWorkspaceExpirationCutoff(nowMs);
  const expired = await db.user.findMany({
    where: {
      isDemo: true,
      role: "judge_demo",
      demoWorkspaceHash: { not: null },
      demoLastActiveAt: { lt: cutoff },
    },
    select: { id: true },
    take: maxBatch,
  });

  if (expired.length === 0) {
    return 0;
  }

  const deleted = await db.user.deleteMany({
    where: {
      id: { in: expired.map((u) => u.id) },
      isDemo: true,
      role: "judge_demo",
      demoWorkspaceHash: { not: null },
    },
  });

  return deleted.count;
}
