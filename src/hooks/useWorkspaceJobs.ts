"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { BackgroundJobView } from "@/lib/jobs/runner";

export interface WorkspaceNotificationItem {
  id: string;
  kind: string;
  title: string;
  description: string | null;
  scoreDelta: number | null;
  createdAt: string;
}

export interface WorkspaceJobFeedState {
  jobs: BackgroundJobView[];
  notifications: WorkspaceNotificationItem[];
  staleTwin: boolean;
  evidenceUpdatedAt: string | null;
  lastSyncedAt: string | null;
}

export function useWorkspaceJobs() {
  const router = useRouter();
  const [feed, setFeed] = useState<WorkspaceJobFeedState>({
    jobs: [],
    notifications: [],
    staleTwin: false,
    evidenceUpdatedAt: null,
    lastSyncedAt: null,
  });
  const [loading, setLoading] = useState(false);
  const hadActiveRef = useRef(false);

  const fetchFeed = useCallback(async () => {
    try {
      const res = await fetch("/api/jobs", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as WorkspaceJobFeedState;
      setFeed(data);

      const hasActiveNow = data.jobs.some(
        (j) => j.status === "queued" || j.status === "running"
      );
      if (hadActiveRef.current && !hasActiveNow) {
        router.refresh();
      }
      hadActiveRef.current = hasActiveNow;
    } catch {
      // Ignore transient network errors during background polling
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    fetch("/api/jobs", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<WorkspaceJobFeedState>) : null))
      .then((data) => {
        if (!active || !data) return;
        setFeed(data);
        hadActiveRef.current = data.jobs.some(
          (j) => j.status === "queued" || j.status === "running"
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeJobs = feed.jobs.filter(
    (j) => j.status === "queued" || j.status === "running"
  );
  const hasActiveJobs = activeJobs.length > 0;

  useEffect(() => {
    if (!hasActiveJobs) return;
    const timer = window.setInterval(() => {
      void fetchFeed();
    }, 1500);
    return () => window.clearInterval(timer);
  }, [hasActiveJobs, fetchFeed]);

  const triggerSyncRefresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/twin/recalculate", { method: "POST" });
      if (res.ok) {
        await fetchFeed();
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }, [fetchFeed, router]);

  return {
    ...feed,
    activeJobs,
    hasActiveJobs,
    refreshingTwin: loading,
    reloadFeed: fetchFeed,
    triggerSyncRefresh,
  };
}
