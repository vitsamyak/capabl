"use client";

import { useState } from "react";
import { Loader2, RotateCcw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DemoModeBanner() {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  async function handleConfirmReset() {
    setResetting(true);
    setResetError(null);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResetError(data.error || "Unable to reset your demo workspace.");
        setResetting(false);
        return;
      }
      window.location.assign(data.redirectTo || "/onboarding");
    } catch {
      setResetError("Network error while resetting demo workspace.");
      setResetting(false);
    }
  }

  return (
    <>
      <div className="border-b border-[#292929] bg-[#111111]/95 px-4 py-2 lg:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded border border-[#C6B99F]/40 bg-[#171717] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#C6B99F]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C6B99F]" />
              JUDGE DEMO MODE
            </span>
            <span className="text-[#999999]">
              Your private demo workspace. Your progress is isolated from
              other judges.
            </span>
            {resetError && <span className="text-[#C77D75]">{resetError}</span>}
          </div>

          <button
            type="button"
            onClick={() => {
              setResetError(null);
              setConfirmResetOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded border border-[#292929] bg-[#171717] px-2.5 py-1 text-[11px] font-medium text-[#C6B99F] transition-colors hover:border-[#C6B99F]/60 hover:text-[#F5F3EE]"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
            <span>Reset Demo</span>
          </button>
        </div>
      </div>

      {confirmResetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-reset-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
                <ShieldAlert className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div>
                <h2
                  id="demo-reset-title"
                  className="font-display text-base font-semibold text-[#F5F3EE]"
                >
                  Reset your demo workspace?
                </h2>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#999999]">
              This will permanently delete all progress, uploaded evidence,
              submissions, and generated insights from this workspace.
            </p>

            {resetError && (
              <p className="text-xs text-[#C77D75]">{resetError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={resetting}
                onClick={() => setConfirmResetOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={resetting}
                onClick={handleConfirmReset}
              >
                {resetting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Resetting...</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>Reset Everything</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
