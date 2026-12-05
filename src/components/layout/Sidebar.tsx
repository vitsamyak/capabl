"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BrainCircuit,
  ClipboardCheck,
  Code2,
  LayoutDashboard,
  Map as MapIcon,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SidebarUser {
  name?: string | null;
  email?: string | null;
  targetRole?: string | null;
  readinessScore?: number;
}

interface SidebarProps {
  user?: SidebarUser;
  mobileOpen: boolean;
  collapsed: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
}

const WORKSPACE_ITEMS = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Digital Twin", href: "/twin", icon: BrainCircuit },
  { label: "Skill Assessment", href: "/assessments", icon: ClipboardCheck },
  { label: "AI Interview", href: "/interview", icon: Mic },
  { label: "Coding Arena", href: "/arena", icon: Code2 },
];

const INSIGHTS_ITEMS = [
  { label: "Career Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Learning Roadmap", href: "/roadmap", icon: MapIcon },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar({
  user,
  mobileOpen,
  collapsed,
  onCloseMobile,
  onToggleCollapse,
}: SidebarProps) {
  const pathname = usePathname();
  const displayName = user?.name?.trim() || "Capabl Member";
  const readiness = user?.readinessScore ?? 0;

  return (
    <>
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-[#080808]/80 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        id="sidebar"
        className={cn(
          "fixed left-0 top-0 z-50 flex h-screen flex-col justify-between border-r border-white/[0.08] bg-[#111111] p-4 transition-all duration-150",
          collapsed ? "w-[72px]" : "w-60",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex flex-col gap-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between px-1">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 overflow-hidden"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#4055ff] font-display text-lg font-extrabold text-white shadow-[0_0_16px_rgba(64,85,255,0.3)]">
                C
              </div>
              {!collapsed && (
                <div className="flex flex-col">
                  <span className="font-display text-lg font-bold tracking-tight text-white leading-none">
                    CAPABL
                  </span>
                  <span className="mt-1 text-[11px] font-medium tracking-[0.04em] text-[#929292]">
                    Digital Twin AI
                  </span>
                </div>
              )}
            </Link>

            <button
              type="button"
              aria-label="Close navigation"
              onClick={onCloseMobile}
              className="rounded-lg p-1 text-[#929292] hover:bg-[#1b1b1b] hover:text-white lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>

            <button
              type="button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={onToggleCollapse}
              className="hidden rounded-lg p-1 text-[#929292] hover:bg-[#1b1b1b] hover:text-white lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Primary CTA */}
          <Link
            href="/assessments"
            className={cn(
              "primary-glow flex items-center justify-center gap-2 rounded-full bg-[#4055ff] py-2.5 font-display text-sm font-semibold text-white",
              collapsed ? "px-0" : "px-4"
            )}
            title="New Assessment"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            {!collapsed && <span>New Assessment</span>}
          </Link>

          {/* Navigation Groups */}
          <nav aria-label="Main Navigation" className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              {!collapsed && (
                <span className="mb-1 px-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#8f8fa2]">
                  Workspace
                </span>
              )}
              {WORKSPACE_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  pathname?.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-all duration-150",
                      active
                        ? "bg-[#1b1b1b] font-semibold text-white"
                        : "text-[#929292] hover:bg-[#1b1b1b] hover:text-white",
                      collapsed && "justify-center px-0"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0",
                        active ? "text-[#4055ff]" : "text-current"
                      )}
                    />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>

            <div className="flex flex-col gap-1">
              {!collapsed && (
                <span className="mb-1 px-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#8f8fa2]">
                  Insights
                </span>
              )}
              {INSIGHTS_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  pathname?.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-all duration-150",
                      active
                        ? "bg-[#1b1b1b] font-semibold text-white"
                        : "text-[#929292] hover:bg-[#1b1b1b] hover:text-white",
                      collapsed && "justify-center px-0"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0",
                        active ? "text-[#4055ff]" : "text-current"
                      )}
                    />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Bottom Twin Status Card */}
        {!collapsed && (
          <div className="rounded-xl border border-white/[0.08] bg-[#151515] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white truncate max-w-[120px]">
                {displayName}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#4055ff]/15 px-2 py-0.5 text-[10px] font-semibold text-[#bcc2ff]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                Twin Ready
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1b1b1b]">
              <div
                className="h-full rounded-full bg-[#4055ff] transition-all duration-300"
                style={{ width: `${Math.max(12, readiness)}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#929292] truncate">
              {user?.targetRole || "Senior Full-Stack Engineer"}
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
