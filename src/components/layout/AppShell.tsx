"use client";

import { useState } from "react";
import { DemoModeBanner } from "./DemoModeBanner";
import { JobStatusBanner } from "./JobStatusBanner";
import { Sidebar, type SidebarUser } from "./Sidebar";
import { TopBar } from "./TopBar";
import { useWorkspaceJobs } from "@/hooks/useWorkspaceJobs";
import { cn } from "@/lib/utils";

interface AppShellProps {
  user?: SidebarUser;
  children?: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const {
    activeJobs,
    hasActiveJobs,
    notifications,
    staleTwin,
    refreshingTwin,
    reloadFeed,
    triggerSyncRefresh,
  } = useWorkspaceJobs();

  return (
    <div className="min-h-screen bg-transparent text-[#F5F3EE]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:border focus:border-[#C6B99F] focus:bg-[#171717] focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#F5F3EE]"
      >
        Skip to main content
      </a>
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
        <TopBar
          user={user}
          notifications={notifications}
          hasActiveJobs={hasActiveJobs}
          onRefreshNotifications={() => void reloadFeed()}
          onOpenMobile={() => setMobileOpen(true)}
        />
        {user?.isDemo && <DemoModeBanner />}
        <JobStatusBanner
          activeJobs={activeJobs}
          staleTwin={staleTwin}
          refreshingTwin={refreshingTwin}
          onRefreshTwin={() => void triggerSyncRefresh()}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1440px] flex-1 p-4 focus:outline-none lg:p-6"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
