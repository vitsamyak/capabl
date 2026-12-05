"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw, ShieldAlert } from "lucide-react";
import { Sidebar, type SidebarUser } from "./Sidebar";
import { TopBar } from "./TopBar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AppShellProps {
  user?: SidebarUser;
  children: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  async function handleConfirmReset() {
    setResetting(true);
    setResetNotice(null);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResetNotice(data.error || "Unable to reset demo workspace.");
      } else {
        setConfirmResetOpen(false);
        setResetNotice("Demo workspace restored cleanly.");
        router.refresh();
      }
    } catch {
      setResetNotice("Network error while resetting demo workspace.");
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3EE]">
      <Sidebar
        user={user}
        mobileOpen={mobileOpen}
        collapsed={collapsed}
        onCloseMobile={() => setMobileOpen(false)}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
      />

      <div
        className={cn(
          "flex min-h-screen flex-col transition-all duration-150",
          collapsed ? "lg:pl-[72px]" : "lg:pl-60"
        )}
      >
        <TopBar user={user} onOpenMobile={() => setMobileOpen(true)} />

        {user?.isDemo && (
          <div className="border-b border-[#292929] bg-[#111111]/95 px-4 py-2 lg:px-6">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded border border-[#C6B99F]/40 bg-[#171717] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#C6B99F]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C6B99F]" />
                  JUDGE DEMO MODE
                </span>
                <span className="text-[#999999]">
                  Fictional sample twin (Jordan Mercer). Changes are temporary
                  and shared across concurrent judges.
                </span>
                {resetNotice && (
                  <span className="text-[#91A58C]">{resetNotice}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-1.5 rounded border border-[#292929] bg-[#171717] px-2.5 py-1 text-[11px] font-medium text-[#C6B99F] transition-colors hover:border-[#C6B99F]/60 hover:text-[#F5F3EE]"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
                <span>Reset Demo</span>
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-6">
          {children}
        </main>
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
                  Reset Judge Demo Environment?
                </h2>
                <p className="text-xs text-[#999999]">
                  Concurrent judge changes will be restored to baseline.
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#999999]">
              This transaction restores Jordan Mercer&apos;s fictional Digital
              Twin, evidence portfolio, coding &amp; workplace submissions, AI
              interviews, and roadmap milestones to their pristine initial
              state. Real user accounts are never touched.
            </p>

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
                    <span>Confirm Reset</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
