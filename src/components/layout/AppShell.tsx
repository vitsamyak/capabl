"use client";

import { useState } from "react";
import { DemoModeBanner } from "./DemoModeBanner";
import { Sidebar, type SidebarUser } from "./Sidebar";
import { TopBar } from "./TopBar";
import { cn } from "@/lib/utils";

interface AppShellProps {
  user?: SidebarUser;
  children: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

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
        {user?.isDemo && <DemoModeBanner />}

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
