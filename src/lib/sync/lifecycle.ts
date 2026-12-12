import { formatFriendlyApiError } from "@/lib/copy/plain-english";
import type { BackgroundJobView } from "@/lib/jobs/runner";

export type SyncLifecycleState =
  | "idle"
  | "connecting"
  | "syncing"
  | "processing"
  | "completed"
  | "failed";

export type IntegrationPlatformId =
  | "github"
  | "resume"
  | "portfolio"
  | "digital_twin"
  | "roadmap"
  | "dsa_recommendations";

export interface IntegrationPlatformMeta {
  id: IntegrationPlatformId;
  name: string;
  connectingMessage: string;
  syncingMessage: string;
  processingMessage: string;
  completedFallbackMessage: string;
  failedFallbackMessage: string;
  unitLabel: string;
  jobKind?: "github_sync" | "resume_extract" | "twin_build" | "roadmap_refresh";
}

export const INTEGRATION_PLATFORM_META: Record<
  IntegrationPlatformId,
  IntegrationPlatformMeta
> = {
  github: {
    id: "github",
    name: "GitHub",
    connectingMessage: "Connecting to GitHub API...",
    syncingMessage: "Syncing your repositories, languages, and commit activity...",
    processingMessage: "Processing repository evidence for your Digital Twin...",
    completedFallbackMessage: "GitHub repositories synchronized.",
    failedFallbackMessage: "Could not sync GitHub repositories right now.",
    unitLabel: "repositories",
    jobKind: "github_sync",
  },
  resume: {
    id: "resume",
    name: "Resume Parser",
    connectingMessage: "Uploading resume document...",
    syncingMessage: "Reading PDF or DOCX document contents...",
    processingMessage: "Extracting structured experience and skill evidence...",
    completedFallbackMessage: "Resume parsed and stored.",
    failedFallbackMessage: "Could not parse your resume right now.",
    unitLabel: "characters read",
    jobKind: "resume_extract",
  },
  portfolio: {
    id: "portfolio",
    name: "Projects & Certificates",
    connectingMessage: "Validating work artifact details...",
    syncingMessage: "Saving artifact to your evidence ledger...",
    processingMessage: "Updating your Digital Twin activity...",
    completedFallbackMessage: "Work artifact added to your profile.",
    failedFallbackMessage: "Could not save this work artifact right now.",
    unitLabel: "items",
  },
  digital_twin: {
    id: "digital_twin",
    name: "Digital Twin Engine",
    connectingMessage: "Connecting to Digital Twin engine...",
    syncingMessage: "Gathering verified skills and coding assessments...",
    processingMessage: "Recalculating domain and job readiness scores...",
    completedFallbackMessage: "Your Digital Twin scores are up to date.",
    failedFallbackMessage: "Could not update your Digital Twin scores right now.",
    unitLabel: "skills",
    jobKind: "twin_build",
  },
  roadmap: {
    id: "roadmap",
    name: "Career Roadmap",
    connectingMessage: "Connecting to roadmap engine...",
    syncingMessage: "Evaluating skill gaps for your target role...",
    processingMessage: "Updating milestones and recommended practice tasks...",
    completedFallbackMessage: "Your learning roadmap is up to date.",
    failedFallbackMessage: "Could not update your learning roadmap right now.",
    unitLabel: "milestones",
    jobKind: "roadmap_refresh",
  },
  dsa_recommendations: {
    id: "dsa_recommendations",
    name: "Coding Arena Picks",
    connectingMessage: "Connecting to Coding Arena engine...",
    syncingMessage: "Reviewing recent submissions and weak topics...",
    processingMessage: "Ranking personalized Easy and Medium practice problems...",
    completedFallbackMessage: "Personalized coding recommendations updated.",
    failedFallbackMessage: "Could not refresh problem recommendations right now.",
    unitLabel: "picks",
  },
};

export interface IntegrationSyncRecord {
  platform: IntegrationPlatformId;
  state: SyncLifecycleState;
  message: string;
  /** Genuine server-provided percentage (0-100) only; null for non-telemetered synchronous endpoints */
  progress: number | null;
  syncedCount: number | null;
  error: string | null;
  jobId: string | null;
  startedAt: string | null;
  updatedAt: string | null;
  lastSyncedAt: string | null;
  lastSyncedSummary: string | null;
  lastSyncedCount: number | null;
}

export interface SyncSeedEntry {
  lastSyncedSummary?: string | null;
  lastSyncedCount?: number | null;
  lastSyncedAt?: string | null;
}

export function createInitialSyncRecord(
  platform: IntegrationPlatformId,
  initial?: SyncSeedEntry
): IntegrationSyncRecord {
  return {
    platform,
    state: "idle",
    message: "",
    progress: null,
    syncedCount: initial?.lastSyncedCount ?? null,
    error: null,
    jobId: null,
    startedAt: null,
    updatedAt: null,
    lastSyncedAt: initial?.lastSyncedAt ?? null,
    lastSyncedSummary: initial?.lastSyncedSummary ?? null,
    lastSyncedCount: initial?.lastSyncedCount ?? null,
  };
}

export function buildInitialSyncMap(
  platforms: IntegrationPlatformId[],
  seeds?: Partial<Record<IntegrationPlatformId, SyncSeedEntry>>
): Record<IntegrationPlatformId, IntegrationSyncRecord> {
  const map = {} as Record<IntegrationPlatformId, IntegrationSyncRecord>;
  for (const p of platforms) {
    map[p] = createInitialSyncRecord(p, seeds?.[p]);
  }
  return map;
}

export function isSyncInProgress(state: SyncLifecycleState): boolean {
  return (
    state === "connecting" || state === "syncing" || state === "processing"
  );
}

export function getSyncStateLabel(state: SyncLifecycleState): string {
  switch (state) {
    case "connecting":
      return "Connecting...";
    case "syncing":
      return "Syncing...";
    case "processing":
      return "Processing...";
    case "completed":
      return "Completed";
    case "failed":
      return "Failed";
    case "idle":
    default:
      return "Idle";
  }
}

export function extractBackendSyncedCount(payload: unknown): number | null {
  if (!payload || typeof payload !== "object") return null;
  const obj = payload as Record<string, unknown>;
  for (const key of [
    "importedCount",
    "syncedCount",
    "count",
    "skillsUpdated",
    "charCount",
  ]) {
    const val = obj[key];
    if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
      return val;
    }
  }
  if (Array.isArray(obj.artifacts)) {
    return obj.artifacts.length;
  }
  if (Array.isArray(obj.recommendations)) {
    return obj.recommendations.length;
  }
  return null;
}

export function mapBackendJobToSyncUpdate(
  platform: IntegrationPlatformId,
  job: BackgroundJobView
): {
  state: SyncLifecycleState;
  progress: number | null;
  message: string;
  error: string | null;
  syncedCount: number | null;
} {
  const meta = INTEGRATION_PLATFORM_META[platform];
  const countFromResult = extractBackendSyncedCount(job.result);

  if (job.status === "completed") {
    const message =
      countFromResult !== null
        ? `Synchronized ${countFromResult} ${meta.unitLabel} from ${meta.name}.`
        : job.stepLabel || meta.completedFallbackMessage;
    return {
      state: "completed",
      progress: 100,
      message,
      error: null,
      syncedCount: countFromResult,
    };
  }

  if (job.status === "failed") {
    return {
      state: "failed",
      progress: null,
      message: meta.failedFallbackMessage,
      error: job.error || meta.failedFallbackMessage,
      syncedCount: null,
    };
  }

  if (job.status === "queued") {
    return {
      state: "connecting",
      progress: typeof job.progress === "number" ? job.progress : null,
      message: job.stepLabel || meta.connectingMessage,
      error: null,
      syncedCount: null,
    };
  }

  const pct = typeof job.progress === "number" ? job.progress : null;
  const derivedState: SyncLifecycleState =
    pct === null
      ? "syncing"
      : pct < 35
        ? "connecting"
        : pct < 75
          ? "syncing"
          : "processing";

  return {
    state: derivedState,
    progress: pct,
    message: job.stepLabel || meta.syncingMessage,
    error: null,
    syncedCount: null,
  };
}

export interface SyncStorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SyncStageControls {
  signal: AbortSignal;
  setStage: (
    state: Exclude<SyncLifecycleState, "idle" | "completed" | "failed">,
    message?: string,
    progress?: number | null
  ) => void;
  pollJob: (jobId: string) => Promise<BackgroundJobView>;
}

export interface SyncRunResult<T = unknown> {
  ok: boolean;
  skippedDuplicate?: boolean;
  data?: T;
  error?: string;
}

export interface RunSyncOptions<T> {
  timeoutMs?: number;
  syncedCount?: (data: T) => number | null;
  completedMessage?: (data: T) => string;
}

const SYNC_STORAGE_PREFIX = "capabl_integration_sync_v1_";
const DEFAULT_SYNC_TIMEOUT_MS = 45_000;
const DEFAULT_POLL_INTERVAL_MS = 1200;

/**
 * Shared client-safe multi-integration sync coordinator.
 * Enforces independent per-platform loading states, duplicate request prevention,
 * timeout aborts, genuine-only percentage progress, prior-data preservation on error,
 * and background-job resumption across browser page refreshes.
 */
export function createIntegrationSyncController(params: {
  platforms: IntegrationPlatformId[];
  initialSeeds?: Partial<Record<IntegrationPlatformId, SyncSeedEntry>>;
  storage?: SyncStorageAdapter | null;
  fetchJob?: (jobId: string, signal: AbortSignal) => Promise<BackgroundJobView | null>;
  pollIntervalMs?: number;
  onChange?: (records: Record<IntegrationPlatformId, IntegrationSyncRecord>) => void;
  onResumedJobComplete?: (
    platform: IntegrationPlatformId,
    job: BackgroundJobView
  ) => void | Promise<void>;
}) {
  let records = buildInitialSyncMap(params.platforms, params.initialSeeds);
  const inFlight = new Map<IntegrationPlatformId, AbortController>();
  const pollIntervalMs = params.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;

  const defaultFetchJob = async (
    jobId: string,
    signal: AbortSignal
  ): Promise<BackgroundJobView | null> => {
    const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
      cache: "no-store",
      signal,
    });
    if (res.status === 404) return null;
    if (!res.ok) {
      throw new Error("Unable to check synchronization status right now.");
    }
    const json = (await res.json()) as { job?: BackgroundJobView };
    return json.job ?? null;
  };

  const fetchJob = params.fetchJob ?? defaultFetchJob;

  function persist(record: IntegrationSyncRecord) {
    if (!params.storage) return;
    try {
      params.storage.setItem(
        `${SYNC_STORAGE_PREFIX}${record.platform}`,
        JSON.stringify(record)
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  function updateRecord(
    platform: IntegrationPlatformId,
    updater: (prev: IntegrationSyncRecord) => IntegrationSyncRecord
  ) {
    const current = records[platform] ?? createInitialSyncRecord(platform);
    const next = updater(current);
    records = { ...records, [platform]: next };
    persist(next);
    params.onChange?.(records);
  }

  async function pollBackgroundJobUntilSettled(
    platform: IntegrationPlatformId,
    jobId: string,
    signal: AbortSignal
  ): Promise<BackgroundJobView> {
    while (true) {
      if (signal.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      const job = await fetchJob(jobId, signal);
      if (!job) {
        throw new Error("Synchronization job was no longer found.");
      }

      const mapped = mapBackendJobToSyncUpdate(platform, job);
      if (job.status === "completed") {
        return job;
      }
      if (job.status === "failed") {
        throw new Error(
          mapped.error || INTEGRATION_PLATFORM_META[platform].failedFallbackMessage
        );
      }

      updateRecord(platform, (prev) => ({
        ...prev,
        state: mapped.state,
        progress: mapped.progress,
        message: mapped.message,
        jobId: job.id,
        updatedAt: new Date().toISOString(),
      }));

      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          signal.removeEventListener("abort", onAbort);
          resolve();
        }, pollIntervalMs);

        function onAbort() {
          clearTimeout(timer);
          reject(new DOMException("Aborted", "AbortError"));
        }

        signal.addEventListener("abort", onAbort, { once: true });
      });
    }
  }

  async function runSync<T>(
    platform: IntegrationPlatformId,
    executor: (controls: SyncStageControls) => Promise<T>,
    options?: RunSyncOptions<T>
  ): Promise<SyncRunResult<T>> {
    if (inFlight.has(platform)) {
      return { ok: false, skippedDuplicate: true };
    }

    const meta = INTEGRATION_PLATFORM_META[platform];
    const ctrl = new AbortController();
    inFlight.set(platform, ctrl);

    const timeoutMs = options?.timeoutMs ?? DEFAULT_SYNC_TIMEOUT_MS;
    const timer = setTimeout(() => {
      ctrl.abort("timeout");
    }, timeoutMs);

    const startedAt = new Date().toISOString();
    updateRecord(platform, (prev) => ({
      ...prev,
      state: "connecting",
      message: meta.connectingMessage,
      progress: null,
      syncedCount: null,
      error: null,
      jobId: null,
      startedAt,
      updatedAt: startedAt,
    }));

    const setStage: SyncStageControls["setStage"] = (
      state,
      message,
      progress
    ) => {
      const defaultMsg =
        state === "connecting"
          ? meta.connectingMessage
          : state === "syncing"
            ? meta.syncingMessage
            : meta.processingMessage;
      updateRecord(platform, (prev) => ({
        ...prev,
        state,
        message: message || defaultMsg,
        progress: progress === undefined ? prev.progress : progress,
        updatedAt: new Date().toISOString(),
      }));
    };

    const pollJob = async (jobId: string) => {
      updateRecord(platform, (prev) => ({
        ...prev,
        jobId,
        updatedAt: new Date().toISOString(),
      }));
      return pollBackgroundJobUntilSettled(platform, jobId, ctrl.signal);
    };

    try {
      const data = await executor({
        signal: ctrl.signal,
        setStage,
        pollJob,
      });

      const count = options?.syncedCount ? options.syncedCount(data) : null;
      const doneMsg = options?.completedMessage
        ? options.completedMessage(data)
        : count !== null
          ? `${meta.name} synced (${count} ${meta.unitLabel}).`
          : meta.completedFallbackMessage;
      const nowIso = new Date().toISOString();

      updateRecord(platform, (prev) => ({
        ...prev,
        state: "completed",
        message: doneMsg,
        progress: prev.progress !== null ? 100 : null,
        syncedCount: count,
        error: null,
        jobId: null,
        updatedAt: nowIso,
        lastSyncedAt: nowIso,
        lastSyncedSummary: doneMsg,
        lastSyncedCount: count !== null ? count : prev.lastSyncedCount,
      }));

      return { ok: true, data };
    } catch (err) {
      if (ctrl.signal.reason === "unmount") {
        return { ok: false };
      }

      const isTimeout =
        ctrl.signal.reason === "timeout" ||
        (err instanceof DOMException && err.name === "AbortError");
      const friendlyError = isTimeout
        ? `${meta.name} synchronization timed out. Your previous data is still saved—please try again.`
        : formatFriendlyApiError({
            serverError: err instanceof Error ? err.message : undefined,
            fallback: meta.failedFallbackMessage,
          });

      updateRecord(platform, (prev) => ({
        ...prev,
        state: "failed",
        progress: null,
        jobId: null,
        message: meta.failedFallbackMessage,
        error: friendlyError,
        updatedAt: new Date().toISOString(),
      }));

      return { ok: false, error: friendlyError };
    } finally {
      clearTimeout(timer);
      if (inFlight.get(platform) === ctrl) {
        inFlight.delete(platform);
      }
    }
  }

  function resumeStoredSyncs(): Array<Promise<void>> {
    if (!params.storage) return [];
    const resumedPromises: Array<Promise<void>> = [];

    for (const platform of params.platforms) {
      let stored: Partial<IntegrationSyncRecord> | null = null;
      try {
        const raw = params.storage.getItem(`${SYNC_STORAGE_PREFIX}${platform}`);
        if (raw) stored = JSON.parse(raw) as Partial<IntegrationSyncRecord>;
      } catch {
        stored = null;
      }
      if (!stored) continue;

      if (stored.state && isSyncInProgress(stored.state)) {
        if (stored.jobId) {
          const jobId = stored.jobId;
          const ctrl = new AbortController();
          inFlight.set(platform, ctrl);

          updateRecord(platform, (prev) => ({
            ...prev,
            state: "syncing",
            jobId,
            progress:
              typeof stored?.progress === "number" ? stored.progress : null,
            message:
              stored?.message ||
              `Resuming ${INTEGRATION_PLATFORM_META[platform].name} synchronization...`,
            error: null,
            lastSyncedAt: prev.lastSyncedAt ?? stored?.lastSyncedAt ?? null,
            lastSyncedSummary:
              prev.lastSyncedSummary ?? stored?.lastSyncedSummary ?? null,
            lastSyncedCount:
              prev.lastSyncedCount ?? stored?.lastSyncedCount ?? null,
          }));

          const jobPromise = pollBackgroundJobUntilSettled(
            platform,
            jobId,
            ctrl.signal
          )
            .then(async (completedJob) => {
              const mapped = mapBackendJobToSyncUpdate(platform, completedJob);
              const nowIso = new Date().toISOString();
              updateRecord(platform, (prev) => ({
                ...prev,
                state: "completed",
                progress: 100,
                message: mapped.message,
                syncedCount: mapped.syncedCount,
                error: null,
                jobId: null,
                updatedAt: nowIso,
                lastSyncedAt: nowIso,
                lastSyncedSummary: mapped.message,
                lastSyncedCount:
                  mapped.syncedCount !== null
                    ? mapped.syncedCount
                    : prev.lastSyncedCount,
              }));
              await params.onResumedJobComplete?.(platform, completedJob);
            })
            .catch((err) => {
              if (ctrl.signal.reason === "unmount") return;
              const errMsg = formatFriendlyApiError({
                serverError: err instanceof Error ? err.message : undefined,
                fallback: INTEGRATION_PLATFORM_META[platform].failedFallbackMessage,
              });
              updateRecord(platform, (prev) => ({
                ...prev,
                state: "failed",
                progress: null,
                jobId: null,
                error: errMsg,
                message: INTEGRATION_PLATFORM_META[platform].failedFallbackMessage,
                updatedAt: new Date().toISOString(),
              }));
            })
            .finally(() => {
              if (inFlight.get(platform) === ctrl) {
                inFlight.delete(platform);
              }
            });

          resumedPromises.push(jobPromise);
        } else {
          const meta = INTEGRATION_PLATFORM_META[platform];
          updateRecord(platform, (prev) => ({
            ...prev,
            state: "failed",
            progress: null,
            jobId: null,
            error: `${meta.name} synchronization was interrupted when the page reloaded. Please click Retry.`,
            message: `${meta.name} sync interrupted.`,
            updatedAt: new Date().toISOString(),
            lastSyncedAt: prev.lastSyncedAt ?? stored?.lastSyncedAt ?? null,
            lastSyncedSummary:
              prev.lastSyncedSummary ?? stored?.lastSyncedSummary ?? null,
            lastSyncedCount:
              prev.lastSyncedCount ?? stored?.lastSyncedCount ?? null,
          }));
        }
      } else if (stored.lastSyncedSummary || stored.lastSyncedAt) {
        updateRecord(platform, (prev) => ({
          ...prev,
          lastSyncedAt: prev.lastSyncedAt ?? stored?.lastSyncedAt ?? null,
          lastSyncedSummary:
            prev.lastSyncedSummary ?? stored?.lastSyncedSummary ?? null,
          lastSyncedCount:
            prev.lastSyncedCount ?? stored?.lastSyncedCount ?? null,
        }));
      }
    }

    return resumedPromises;
  }

  function resetSyncState(platform: IntegrationPlatformId) {
    updateRecord(platform, (prev) => ({
      ...createInitialSyncRecord(platform),
      lastSyncedAt: prev.lastSyncedAt,
      lastSyncedSummary: prev.lastSyncedSummary,
      lastSyncedCount: prev.lastSyncedCount,
    }));
  }

  function dispose() {
    for (const ctrl of inFlight.values()) {
      ctrl.abort("unmount");
    }
    inFlight.clear();
  }

  return {
    getRecords: () => records,
    runSync,
    resumeStoredSyncs,
    resetSyncState,
    dispose,
  };
}
