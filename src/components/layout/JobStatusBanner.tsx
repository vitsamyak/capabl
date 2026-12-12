"use client";

import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BackgroundJobView } from "@/lib/jobs/runner";

interface JobStatusBannerProps {
  activeJobs: BackgroundJobView[];
  staleTwin: boolean;
  refreshingTwin: boolean;
  onRefreshTwin: () => void;
}

const JOB_KIND_LABELS: Record<string, string> = {
  github_sync: "GitHub",
  resume_extract: "Resume Parser",
  twin_build: "Digital Twin",
  roadmap_refresh: "Career Roadmap",
};

export function JobStatusBanner({
  activeJobs,
  staleTwin,
  refreshingTwin,
  onRefreshTwin,
}: JobStatusBannerProps) {
  const currentJob = activeJobs[0];
  const visible = Boolean(currentJob || staleTwin);

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          key={currentJob ? `job-${currentJob.id}` : "stale-twin"}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          role="status"
          aria-live="polite"
          className="border-b border-[#292929] bg-[#111111] px-4 py-2.5 lg:px-6"
        >
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 text-xs">
            {currentJob ? (
              <div className="flex flex-1 items-center gap-3">
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#C6B99F]" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="rounded border border-[#C6B99F]/35 bg-[#C6B99F]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#C6B99F]">
                        {JOB_KIND_LABELS[currentJob.kind] ?? "Sync"}
                      </span>
                      <span className="truncate font-medium text-[#F5F3EE]">
                        {currentJob.stepLabel || "Synchronizing..."}
                      </span>
                      {activeJobs.length > 1 && (
                        <span className="font-mono text-[10px] text-[#999999]">
                          (+{activeJobs.length - 1} active)
                        </span>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-[#C6B99F]">
                      {currentJob.progress}%
                    </span>
                  </div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#292929]">
                    <div
                      className="h-full bg-[#C6B99F] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(8, currentJob.progress))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#C6A56B]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    New work was added—refresh your Digital Twin scores to include your latest updates.
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={refreshingTwin}
                  onClick={onRefreshTwin}
                >
                  <RefreshCw
                    className={`h-3 w-3 ${refreshingTwin ? "animate-spin" : ""}`}
                  />
                  <span>{refreshingTwin ? "Recalculating..." : "Refresh Scores"}</span>
                </Button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
