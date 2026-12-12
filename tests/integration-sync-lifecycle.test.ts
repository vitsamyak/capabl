import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BackgroundJobView } from "@/lib/jobs/runner";
import {
  createInitialSyncRecord,
  createIntegrationSyncController,
  isSyncInProgress,
  mapBackendJobToSyncUpdate,
  type SyncStorageAdapter,
} from "@/lib/sync/lifecycle";

const mockAuth = vi.fn();
const mockAccountFindFirst = vi.fn();
const mockUserFindUnique = vi.fn();
const mockArtifactFindMany = vi.fn();
const mockEnqueueBackgroundJob = vi.fn();
const mockSyncGitHubRepositories = vi.fn();
const mockAnalyzeGitHubRepositories = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    account: { findFirst: (...args: unknown[]) => mockAccountFindFirst(...args) },
    user: { findUnique: (...args: unknown[]) => mockUserFindUnique(...args) },
    evidenceArtifact: {
      findMany: (...args: unknown[]) => mockArtifactFindMany(...args),
    },
  },
}));

vi.mock("@/lib/jobs/runner", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/jobs/runner")>();
  return {
    ...actual,
    enqueueBackgroundJob: (...args: unknown[]) =>
      mockEnqueueBackgroundJob(...args),
  };
});

vi.mock("@/lib/github/sync", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/github/sync")>();
  return {
    ...actual,
    syncGitHubRepositories: (...args: unknown[]) =>
      mockSyncGitHubRepositories(...args),
  };
});

vi.mock("@/lib/github/analyze", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/github/analyze")>();
  return {
    ...actual,
    analyzeGitHubRepositories: (...args: unknown[]) =>
      mockAnalyzeGitHubRepositories(...args),
  };
});

vi.mock("@/lib/roadmap/engine", () => ({
  triggerContinuousProfileSync: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/security/demo-guard", () => ({
  requireNonDemoUser: vi.fn().mockResolvedValue({ allowed: true, user: null }),
}));

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    motion: new Proxy(
      {},
      {
        get:
          (_target, tag: string) =>
          ({
            children,
            ...props
          }: {
            children?: React.ReactNode;
            [key: string]: unknown;
          }) =>
            React.createElement(
              typeof tag === "string" ? tag : "div",
              props,
              children
            ),
      }
    ),
  };
});

import { POST as githubPost } from "@/app/api/integrations/github/route";
import { IntegrationSyncBanner } from "@/components/ui/IntegrationSyncBanner";

function createMemoryStorage(): SyncStorageAdapter {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe("Per-Integration Sync Lifecycle, Progress, Recovery & UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("isolates loading state to the syncing integration so other integrations remain interactive", async () => {
    const controller = createIntegrationSyncController({
      platforms: ["github", "resume", "digital_twin"],
    });

    let resolveGithub!: () => void;
    const githubPromise = controller.runSync(
      "github",
      async ({ setStage }) => {
        setStage("syncing", "Fetching repositories from GitHub...");
        await new Promise<void>((res) => {
          resolveGithub = res;
        });
        return { importedCount: 7 };
      },
      { syncedCount: (d) => d.importedCount }
    );

    const mid = controller.getRecords();
    expect(isSyncInProgress(mid.github.state)).toBe(true);
    expect(mid.github.state).toBe("syncing");
    expect(mid.github.progress).toBeNull(); // Never fabricates percentage for synchronous call
    expect(mid.resume.state).toBe("idle");
    expect(mid.digital_twin.state).toBe("idle");

    // Concurrent sync on another platform works independently while GitHub runs
    const resumeResult = await controller.runSync(
      "resume",
      async () => ({ charCount: 2400 }),
      { syncedCount: (d) => d.charCount }
    );
    expect(resumeResult.ok).toBe(true);
    expect(controller.getRecords().resume.state).toBe("completed");
    expect(controller.getRecords().resume.syncedCount).toBe(2400);
    expect(controller.getRecords().github.state).toBe("syncing");

    resolveGithub();
    const ghResult = await githubPromise;
    expect(ghResult.ok).toBe(true);
    expect(controller.getRecords().github.state).toBe("completed");
    expect(controller.getRecords().github.syncedCount).toBe(7);
  });

  it("prevents duplicate concurrent sync requests for the same integration", async () => {
    const controller = createIntegrationSyncController({
      platforms: ["github"],
    });
    const executor = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 20));
      return { count: 3 };
    });

    const p1 = controller.runSync("github", executor);
    const p2 = controller.runSync("github", executor);

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(false);
    expect(r2.skippedDuplicate).toBe(true);
    expect(executor).toHaveBeenCalledTimes(1);
  });

  it("preserves previously synchronized data and counts when a subsequent sync fails", async () => {
    const controller = createIntegrationSyncController({
      platforms: ["github"],
    });

    await controller.runSync(
      "github",
      async () => ({ importedCount: 12 }),
      {
        syncedCount: (d) => d.importedCount,
        completedMessage: (d) => `Synced ${d.importedCount} repositories from GitHub.`,
      }
    );

    const failed = await controller.runSync("github", async () => {
      throw new Error("GitHub API rate limit exceeded. Try again in 5 minutes.");
    });

    expect(failed.ok).toBe(false);
    const rec = controller.getRecords().github;
    expect(rec.state).toBe("failed");
    expect(rec.error).toContain("rate limit");
    expect(rec.lastSyncedCount).toBe(12);
    expect(rec.lastSyncedSummary).toBe("Synced 12 repositories from GitHub.");
  });

  it("handles network timeouts gracefully via AbortController", async () => {
    const controller = createIntegrationSyncController({
      platforms: ["roadmap"],
    });

    const outcome = await controller.runSync(
      "roadmap",
      ({ signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => {
            reject(new DOMException("Timed out", "AbortError"));
          });
        }),
      { timeoutMs: 25 }
    );

    expect(outcome.ok).toBe(false);
    const rec = controller.getRecords().roadmap;
    expect(rec.state).toBe("failed");
    expect(rec.error).toContain("timed out");
    expect(rec.progress).toBeNull();
  });

  it("resumes in-progress background job telemetry after page refresh and converts interrupted non-job syncs cleanly", async () => {
    const storage = createMemoryStorage();
    storage.setItem(
      "capabl_integration_sync_v1_github",
      JSON.stringify({
        platform: "github",
        state: "syncing",
        jobId: "job_gh_99",
        progress: 45,
        message: "Syncing GitHub repositories...",
        lastSyncedSummary: "Synced 5 repositories from GitHub.",
        lastSyncedCount: 5,
      })
    );
    storage.setItem(
      "capabl_integration_sync_v1_resume",
      JSON.stringify({
        platform: "resume",
        state: "processing",
        jobId: null,
        message: "Extracting skills...",
        lastSyncedSummary: "Resume on file: cv.pdf",
      })
    );

    let pollStep = 0;
    const onResumedJobComplete = vi.fn();

    const controller = createIntegrationSyncController({
      platforms: ["github", "resume"],
      storage,
      pollIntervalMs: 5,
      fetchJob: async (jobId): Promise<BackgroundJobView | null> => {
        pollStep += 1;
        if (pollStep === 1) {
          return {
            id: jobId,
            kind: "github_sync",
            status: "running",
            progress: 85,
            stepLabel: "Saving repository evidence...",
            error: null,
            createdAt: "2026-12-06T10:00:00Z",
            updatedAt: "2026-12-06T10:00:02Z",
            finishedAt: null,
          };
        }
        return {
          id: jobId,
          kind: "github_sync",
          status: "completed",
          progress: 100,
          stepLabel: "Finished updating your profile",
          error: null,
          result: { importedCount: 9, githubUsername: "vitsamyak" },
          createdAt: "2026-12-06T10:00:00Z",
          updatedAt: "2026-12-06T10:00:04Z",
          finishedAt: "2026-12-06T10:00:04Z",
        };
      },
      onResumedJobComplete,
    });

    const resumed = controller.resumeStoredSyncs();
    // Non-job interrupted upload must immediately fail with Retry and preserve prior data
    expect(controller.getRecords().resume.state).toBe("failed");
    expect(controller.getRecords().resume.error).toContain("interrupted");
    expect(controller.getRecords().resume.lastSyncedSummary).toBe(
      "Resume on file: cv.pdf"
    );

    await Promise.all(resumed);
    expect(onResumedJobComplete).toHaveBeenCalledTimes(1);
    const gh = controller.getRecords().github;
    expect(gh.state).toBe("completed");
    expect(gh.progress).toBe(100);
    expect(gh.syncedCount).toBe(9);
    expect(gh.message).toContain("9 repositories");
  });

  it("maps genuine backend BackgroundJob percentages accurately across lifecycle stages", () => {
    const queued = mapBackendJobToSyncUpdate("github", {
      id: "j1",
      kind: "github_sync",
      status: "queued",
      progress: 0,
      stepLabel: "Queued...",
      error: null,
      createdAt: "",
      updatedAt: "",
      finishedAt: null,
    });
    expect(queued.state).toBe("connecting");
    expect(queued.progress).toBe(0);

    const syncing = mapBackendJobToSyncUpdate("github", {
      id: "j1",
      kind: "github_sync",
      status: "running",
      progress: 55,
      stepLabel: "Syncing 8 repositories...",
      error: null,
      createdAt: "",
      updatedAt: "",
      finishedAt: null,
    });
    expect(syncing.state).toBe("syncing");
    expect(syncing.progress).toBe(55);

    const processing = mapBackendJobToSyncUpdate("github", {
      id: "j1",
      kind: "github_sync",
      status: "running",
      progress: 85,
      stepLabel: "Saving repository evidence...",
      error: null,
      createdAt: "",
      updatedAt: "",
      finishedAt: null,
    });
    expect(processing.state).toBe("processing");
    expect(processing.progress).toBe(85);
  });

  it("queues github_sync background job with 202 when POST /api/integrations/github?async=true is called", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "u1", isDemo: false } });
    mockAccountFindFirst.mockResolvedValueOnce({ access_token: "gho_plain_tok" });
    mockUserFindUnique.mockResolvedValueOnce({
      targetRole: "Backend Engineer",
      githubSyncEtag: null,
      githubPrivateCodeConsent: false,
    });
    mockArtifactFindMany.mockResolvedValueOnce([]);
    mockEnqueueBackgroundJob.mockResolvedValueOnce({
      job: {
        id: "job_gh_async_1",
        kind: "github_sync",
        status: "running",
        progress: 15,
        stepLabel: "Connecting to GitHub API...",
        error: null,
        createdAt: "2026-12-06T10:00:00Z",
        updatedAt: "2026-12-06T10:00:00Z",
        finishedAt: null,
      },
      deduplicated: false,
    });

    const res = await githubPost(
      new Request("http://localhost:3000/api/integrations/github?async=true", {
        method: "POST",
        headers: { Origin: "http://localhost:3000" },
      })
    );
    expect(res.status).toBe(202);
    const json = await res.json();
    expect(json.queued).toBe(true);
    expect(json.job.id).toBe("job_gh_async_1");
    expect(json.job.kind).toBe("github_sync");
  });

  it("renders IntegrationSyncBanner cleanly for active progress, completion counts, and error with Retry & preserved summary", () => {
    const activeHtml = renderToStaticMarkup(
      React.createElement(IntegrationSyncBanner, {
        record: {
          ...createInitialSyncRecord("github"),
          state: "syncing",
          progress: 55,
          message: "Syncing your repositories...",
        },
      })
    );
    expect(activeHtml).toContain("GitHub");
    expect(activeHtml).toContain("Syncing...");
    expect(activeHtml).toContain("55%");

    // Without genuine backend %, percentage must NOT be fabricated
    const noPctHtml = renderToStaticMarkup(
      React.createElement(IntegrationSyncBanner, {
        record: {
          ...createInitialSyncRecord("resume"),
          state: "processing",
          progress: null,
          message: "Extracting skills...",
        },
      })
    );
    expect(noPctHtml).toContain("Processing...");
    expect(noPctHtml).not.toContain("%");

    const failedHtml = renderToStaticMarkup(
      React.createElement(IntegrationSyncBanner, {
        record: {
          ...createInitialSyncRecord("github", {
            lastSyncedSummary: "Synced 8 repositories from GitHub.",
            lastSyncedCount: 8,
          }),
          state: "failed",
          error: "Network timeout connecting to GitHub.",
          message: "Could not sync GitHub repositories right now.",
        },
        onRetry: () => {},
      })
    );
    expect(failedHtml).toContain("Failed");
    expect(failedHtml).toContain("Network timeout connecting to GitHub.");
    expect(failedHtml).toContain("Retry");
    expect(failedHtml).toContain("Previously synced data is preserved");
  });
});
