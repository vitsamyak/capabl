"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getSyncStateLabel,
  INTEGRATION_PLATFORM_META,
  isSyncInProgress,
  type IntegrationSyncRecord,
} from "@/lib/sync/lifecycle";
import { cn } from "@/lib/utils";

interface IntegrationSyncBannerProps {
  record: IntegrationSyncRecord;
  onRetry?: () => void;
  retryDisabled?: boolean;
  className?: string;
}

export function IntegrationSyncBanner({
  record,
  onRetry,
  retryDisabled = false,
  className,
}: IntegrationSyncBannerProps) {
  const active = isSyncInProgress(record.state);
  const showBanner =
    active || record.state === "completed" || record.state === "failed";
  const meta = INTEGRATION_PLATFORM_META[record.platform];

  return (
    <AnimatePresence initial={false} mode="wait">
      {showBanner && (
        <motion.div
          key={`${record.platform}-${record.state}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          role={record.state === "failed" ? "alert" : "status"}
          aria-live="polite"
          className={cn(
            "rounded-md border px-3.5 py-3 text-xs",
            record.state === "failed"
              ? "border-[#C77D75]/40 bg-[#C77D75]/10 text-[#F5F3EE]"
              : record.state === "completed"
                ? "border-[#91A58C]/40 bg-[#91A58C]/10 text-[#F5F3EE]"
                : "border-[#C6B99F]/35 bg-[#111111] text-[#F5F3EE]",
            className
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              {active ? (
                <Loader2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-[#C6B99F]"
                  strokeWidth={1.8}
                />
              ) : record.state === "completed" ? (
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#91A58C]"
                  strokeWidth={1.8}
                />
              ) : (
                <AlertCircle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C77D75]"
                  strokeWidth={1.8}
                />
              )}

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-[#F5F3EE]">
                    {meta.name}
                  </span>
                  <span
                    className={cn(
                      "rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide",
                      record.state === "failed"
                        ? "border-[#C77D75]/40 bg-[#C77D75]/15 text-[#C77D75]"
                        : record.state === "completed"
                          ? "border-[#91A58C]/40 bg-[#91A58C]/15 text-[#91A58C]"
                          : "border-[#C6B99F]/35 bg-[#C6B99F]/10 text-[#C6B99F]"
                    )}
                  >
                    {getSyncStateLabel(record.state)}
                  </span>
                  {active && typeof record.progress === "number" && (
                    <span className="font-mono text-[11px] tabular-nums text-[#C6B99F]">
                      {record.progress}%
                    </span>
                  )}
                  {record.state === "completed" &&
                    typeof record.syncedCount === "number" && (
                      <span className="font-mono text-[11px] text-[#91A58C]">
                        {record.syncedCount} {meta.unitLabel}
                      </span>
                    )}
                </div>

                <p
                  className={cn(
                    "text-xs leading-relaxed",
                    record.state === "failed"
                      ? "text-[#C77D75]"
                      : "text-[#999999]"
                  )}
                >
                  {record.state === "failed"
                    ? record.error || record.message
                    : record.message}
                </p>

                {record.state === "failed" && record.lastSyncedSummary && (
                  <p className="text-[11px] text-[#999999]">
                    Previously synced data is preserved: {record.lastSyncedSummary}
                  </p>
                )}

                {active && typeof record.progress === "number" && (
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#292929]">
                    <div
                      className="h-full bg-[#C6B99F] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(8, record.progress))}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            {record.state === "failed" && onRetry && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={retryDisabled}
                onClick={onRetry}
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
                <span>Retry</span>
              </Button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
