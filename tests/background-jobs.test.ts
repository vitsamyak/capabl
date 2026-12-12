import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAuth = vi.fn();
const mockBgFindFirst = vi.fn();
const mockBgFindMany = vi.fn();
const mockBgCreate = vi.fn();
const mockBgUpdate = vi.fn();
const mockBgUpdateMany = vi.fn();
const mockActivityFindMany = vi.fn();
const mockUserFindUnique = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    backgroundJob: {
      findFirst: (...args: unknown[]) => mockBgFindFirst(...args),
      findMany: (...args: unknown[]) => mockBgFindMany(...args),
      create: (...args: unknown[]) => mockBgCreate(...args),
      update: (...args: unknown[]) => mockBgUpdate(...args),
      updateMany: (...args: unknown[]) => mockBgUpdateMany(...args),
    },
    twinActivityEvent: {
      findMany: (...args: unknown[]) => mockActivityFindMany(...args),
    },
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
    },
  },
}));

import {
  enqueueBackgroundJob,
  getWorkspaceJobById,
  getWorkspaceJobFeed,
  isTwinStale,
  recoverStalledJobs,
} from "@/lib/jobs/runner";
import { GET as listJobsGet } from "@/app/api/jobs/route";
import { GET as singleJobGet } from "@/app/api/jobs/[id]/route";

describe("Wave 8 BackgroundJob Queue, Stale Twin Detection & Polling APIs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBgUpdateMany.mockResolvedValue({ count: 0 });
  });

  it("detects stale Digital Twin accurately using evidenceUpdatedAt vs lastSyncedAt", () => {
    expect(isTwinStale(null, new Date())).toBe(false);
    expect(
      isTwinStale(
        new Date("2026-12-06T10:05:00Z"),
        new Date("2026-12-06T10:00:00Z")
      )
    ).toBe(true);
    expect(
      isTwinStale(
        new Date("2026-12-06T10:00:00Z"),
        new Date("2026-12-06T10:05:00Z")
      )
    ).toBe(false);
    expect(isTwinStale(new Date("2026-12-06T10:00:00Z"), null)).toBe(true);
  });

  it("deduplicates concurrent active background jobs for the same user and kind", async () => {
    const existingRow = {
      id: "job_existing_1",
      userId: "user_1",
      kind: "twin_build",
      status: "running",
      progress: 45,
      stepLabel: "Analyzing your uploaded work...",
      error: null,
      createdAt: new Date("2026-12-06T10:00:00Z"),
      updatedAt: new Date("2026-12-06T10:00:10Z"),
      finishedAt: null,
    };
    mockBgFindFirst.mockResolvedValueOnce(existingRow);

    const out = await enqueueBackgroundJob({
      userId: "user_1",
      kind: "twin_build",
      initialLabel: "Starting...",
      run: async () => {},
    });

    expect(out.deduplicated).toBe(true);
    expect(out.job.id).toBe("job_existing_1");
    expect(mockBgCreate).not.toHaveBeenCalled();
  });

  it("recovers stalled jobs older than 5 minutes cleanly as failed", async () => {
    mockBgUpdateMany.mockResolvedValueOnce({ count: 2 });
    const count = await recoverStalledJobs("user_1");
    expect(count).toBe(2);
    expect(mockBgUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "user_1",
          status: { in: ["queued", "running"] },
        }),
        data: expect.objectContaining({
          status: "failed",
        }),
      })
    );
  });

  it("enforces 401 and strict cross-user 404 ownership across /api/jobs routes", async () => {
    mockAuth.mockResolvedValueOnce(null);
    expect((await listJobsGet()).status).toBe(401);

    mockAuth.mockResolvedValueOnce({ user: { id: "user_b" } });
    mockBgFindFirst.mockResolvedValueOnce(null);

    const foreignRes = await singleJobGet(
      new Request("http://localhost:3000/api/jobs/job_of_user_a"),
      { params: Promise.resolve({ id: "job_of_user_a" }) }
    );
    expect(foreignRes.status).toBe(404);
    expect(mockBgFindFirst).toHaveBeenCalledWith({
      where: { id: "job_of_user_a", userId: "user_b" },
    });

    const jobNull = await getWorkspaceJobById("user_b", "job_of_user_a");
    expect(jobNull).toBeNull();
  });

  it("returns active jobs, activity notifications, and staleTwin flag from getWorkspaceJobFeed", async () => {
    mockBgFindMany.mockResolvedValueOnce([
      {
        id: "job_1",
        kind: "github_sync",
        status: "running",
        progress: 60,
        stepLabel: "Analyzing repositories...",
        error: null,
        createdAt: new Date("2026-12-06T10:00:00Z"),
        updatedAt: new Date("2026-12-06T10:00:20Z"),
        finishedAt: null,
      },
    ]);
    mockActivityFindMany.mockResolvedValueOnce([
      {
        id: "evt_1",
        kind: "resume_uploaded",
        title: "Resume Uploaded",
        description: "Ready for review",
        scoreDelta: 0,
        createdAt: new Date("2026-12-06T10:00:00Z"),
      },
    ]);
    mockUserFindUnique.mockResolvedValueOnce({
      evidenceUpdatedAt: new Date("2026-12-06T10:05:00Z"),
      digitalTwins: [{ lastSyncedAt: new Date("2026-12-06T10:00:00Z") }],
    });

    const feed = await getWorkspaceJobFeed("user_1");
    expect(feed.jobs).toHaveLength(1);
    expect(feed.notifications).toHaveLength(1);
    expect(feed.staleTwin).toBe(true);
  });
});
