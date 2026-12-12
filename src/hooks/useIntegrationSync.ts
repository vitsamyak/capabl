"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BackgroundJobView } from "@/lib/jobs/runner";
import {
  buildInitialSyncMap,
  createIntegrationSyncController,
  type IntegrationPlatformId,
  type IntegrationSyncRecord,
  type RunSyncOptions,
  type SyncRunResult,
  type SyncSeedEntry,
  type SyncStageControls,
} from "@/lib/sync/lifecycle";

export type { SyncRunResult, SyncStageControls, RunSyncOptions };

export function useIntegrationSync(params: {
  platforms: IntegrationPlatformId[];
  initialSeeds?: Partial<Record<IntegrationPlatformId, SyncSeedEntry>>;
  onResumedJobComplete?: (
    platform: IntegrationPlatformId,
    job: BackgroundJobView
  ) => void | Promise<void>;
}) {
  const { platforms, initialSeeds, onResumedJobComplete } = params;
  const platformsKey = platforms.join(",");

  const [records, setRecords] = useState<
    Record<IntegrationPlatformId, IntegrationSyncRecord>
  >(() => buildInitialSyncMap(platforms, initialSeeds));

  const onResumedRef = useRef(onResumedJobComplete);
  useEffect(() => {
    onResumedRef.current = onResumedJobComplete;
  }, [onResumedJobComplete]);

  const initialSeedsRef = useRef(initialSeeds);
  useEffect(() => {
    initialSeedsRef.current = initialSeeds;
  }, [initialSeeds]);

  const controllerRef = useRef<ReturnType<
    typeof createIntegrationSyncController
  > | null>(null);

  useEffect(() => {
    const platformList = platformsKey
      .split(",")
      .filter(Boolean) as IntegrationPlatformId[];

    const ctrl = createIntegrationSyncController({
      platforms: platformList,
      initialSeeds: initialSeedsRef.current,
      storage: typeof window !== "undefined" ? window.sessionStorage : null,
      onChange: (nextRecords) => {
        setRecords({ ...nextRecords });
      },
      onResumedJobComplete: (platform, job) =>
        onResumedRef.current?.(platform, job),
    });

    controllerRef.current = ctrl;
    ctrl.resumeStoredSyncs();

    return () => {
      ctrl.dispose();
      if (controllerRef.current === ctrl) {
        controllerRef.current = null;
      }
    };
  }, [platformsKey]);

  const runSync = useCallback(
    async <T,>(
      platform: IntegrationPlatformId,
      executor: (controls: SyncStageControls) => Promise<T>,
      options?: RunSyncOptions<T>
    ): Promise<SyncRunResult<T>> => {
      const ctrl = controllerRef.current;
      if (!ctrl) {
        return { ok: false };
      }
      return ctrl.runSync(platform, executor, options);
    },
    []
  );

  const resetSyncState = useCallback((platform: IntegrationPlatformId) => {
    controllerRef.current?.resetSyncState(platform);
  }, []);

  return {
    records,
    runSync,
    resetSyncState,
  };
}
