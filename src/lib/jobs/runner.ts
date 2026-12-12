import type { Prisma } from "@prisma/client";
import { after } from "next/server";
import { db } from "@/lib/db";
import { formatFriendlyApiError } from "@/lib/copy/plain-english";

export type BackgroundJobKind =
  | "github_sync"
  | "resume_extract"
  | "twin_build"
  | "roadmap_refresh";

export interface BackgroundJobView {
  id: string;
  kind: string;
  status: string;
  progress: number;
  stepLabel: string | null;
  error: string | null;
  result?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  finishedAt: string | null;
}

const STALL_TIMEOUT_MS = 5 * 60 * 1000;

export function isTwinStale(
  evidenceUpdatedAt: Date | string | null | undefined,
  lastSyncedAt: Date | string | null | undefined
): boolean {
  if (!evidenceUpdatedAt) return false;
  const evMs = new Date(evidenceUpdatedAt).getTime();
  if (!Number.isFinite(evMs)) return false;
  if (!lastSyncedAt) return true;
  const syncMs = new Date(lastSyncedAt).getTime();
  if (!Number.isFinite(syncMs)) return true;
  return evMs > syncMs + 1000;
}

export async function touchUserEvidenceTimestamp(userId: string): Promise<void> {
  if (typeof db.user?.update !== "function") return;
  try {
    await db.user.update({
      where: { id: userId },
      data: { evidenceUpdatedAt: new Date() },
    });
  } catch {
    // Non-fatal timestamp marker
  }
}

export async function recoverStalledJobs(userId: string): Promise<number> {
  if (typeof db.backgroundJob?.updateMany !== "function") return 0;
  const cutoff = new Date(Date.now() - STALL_TIMEOUT_MS);
  const res = await db.backgroundJob.updateMany({
    where: {
      userId,
      status: { in: ["queued", "running"] },
      updatedAt: { lt: cutoff },
    },
    data: {
      status: "failed",
      error: "This update timed out after 5 minutes. Please try again.",
      finishedAt: new Date(),
    },
  });
  return res.count;
}

export function serializeJob(row: {
  id: string;
  kind: string;
  status: string;
  progress: number;
  stepLabel: string | null;
  error: string | null;
  result?: unknown;
  createdAt: Date;
  updatedAt: Date;
  finishedAt: Date | null;
}): BackgroundJobView {
  const resultObj =
    row.result && typeof row.result === "object" && !Array.isArray(row.result)
      ? (row.result as Record<string, unknown>)
      : null;
  return {
    id: row.id,
    kind: row.kind,
    status: row.status,
    progress: row.progress,
    stepLabel: row.stepLabel,
    error: row.error,
    ...(resultObj ? { result: resultObj } : {}),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    finishedAt: row.finishedAt ? row.finishedAt.toISOString() : null,
  };
}

export async function enqueueBackgroundJob(params: {
  userId: string;
  kind: BackgroundJobKind;
  initialLabel: string;
  run: (helpers: {
    setProgress: (progress: number, stepLabel: string) => Promise<void>;
  }) => Promise<Record<string, unknown> | void>;
}): Promise<{ job: BackgroundJobView; deduplicated: boolean }> {
  await recoverStalledJobs(params.userId);

  const existing = await db.backgroundJob.findFirst({
    where: {
      userId: params.userId,
      kind: params.kind,
      status: { in: ["queued", "running"] },
    },
    orderBy: { createdAt: "desc" },
  });

  if (existing) {
    return { job: serializeJob(existing), deduplicated: true };
  }

  const created = await db.backgroundJob.create({
    data: {
      userId: params.userId,
      kind: params.kind,
      status: "running",
      progress: 15,
      stepLabel: params.initialLabel,
    },
  });

  const jobId = created.id;

  const setProgress = async (progress: number, stepLabel: string) => {
    try {
      await db.backgroundJob.update({
        where: { id: jobId },
        data: {
          progress: Math.max(0, Math.min(99, Math.round(progress))),
          stepLabel,
        },
      });
    } catch {
      // ignore
    }
  };

  const executeTask = async () => {
    try {
      const resultPayload = await params.run({ setProgress });
      await db.backgroundJob.update({
        where: { id: jobId },
        data: {
          status: "completed",
          progress: 100,
          stepLabel: "Finished updating your profile",
          result: (resultPayload ?? {}) as Prisma.InputJsonValue,
          finishedAt: new Date(),
        },
      });
    } catch (err) {
      const friendly = formatFriendlyApiError({
        serverError: err instanceof Error ? err.message : undefined,
      });
      await db.backgroundJob
        .update({
          where: { id: jobId },
          data: {
            status: "failed",
            error: friendly,
            finishedAt: new Date(),
          },
        })
        .catch(() => {});
    }
  };

  try {
    after(executeTask);
  } catch {
    // Invoked outside a Next.js request scope (e.g., automated unit tests)
    void executeTask();
  }

  return { job: serializeJob(created), deduplicated: false };
}

export async function getWorkspaceJobFeed(userId: string) {
  await recoverStalledJobs(userId);

  const [jobs, notifications, userRow] = await Promise.all([
    db.backgroundJob.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    db.twinActivityEvent.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        kind: true,
        title: true,
        description: true,
        scoreDelta: true,
        createdAt: true,
      },
    }),
    db.user.findUnique({
      where: { id: userId },
      select: {
        evidenceUpdatedAt: true,
        digitalTwins: {
          where: { status: "active" },
          orderBy: { updatedAt: "desc" },
          take: 1,
          select: { lastSyncedAt: true },
        },
      },
    }),
  ]);

  const evidenceUpdatedAt = userRow?.evidenceUpdatedAt ?? null;
  const lastSyncedAt = userRow?.digitalTwins[0]?.lastSyncedAt ?? null;

  return {
    jobs: jobs.map(serializeJob),
    notifications: notifications.map((n) => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
    })),
    staleTwin: isTwinStale(evidenceUpdatedAt, lastSyncedAt),
    evidenceUpdatedAt: evidenceUpdatedAt ? evidenceUpdatedAt.toISOString() : null,
    lastSyncedAt: lastSyncedAt ? lastSyncedAt.toISOString() : null,
  };
}

export async function getWorkspaceJobById(userId: string, jobId: string) {
  await recoverStalledJobs(userId);
  const job = await db.backgroundJob.findFirst({
    where: { id: jobId, userId },
  });
  return job ? serializeJob(job) : null;
}
