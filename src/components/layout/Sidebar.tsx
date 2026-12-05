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
  Plus,
  Settings,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";

export interface SidebarUser {
  name?: string | null;
  email?: string | null;
  targetRole?: string | null;
  readinessScore?: number;
  isDemo?: boolean;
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
          className="fixed inset-0 z-40 bg-[#0B0B0B]/80 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        id="sidebar"
        className={cn(
          "fixed left-0 top-0 z-50 flex h-screen flex-col justify-between border-r border-[#292929] bg-[#111111] p-4 transition-all duration-150",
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
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#292929] bg-[#171717] font-display text-sm font-semibold text-[#C6B99F]">
                C
              </div>
              {!collapsed && (
                <div className="flex flex-col">
                  <span className="font-display text-base font-semibold tracking-tight text-[#F5F3EE] leading-none">
                    CAPABL
                  </span>
                  <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.08em] text-[#707070]">
                    Digital Twin
                  </span>
                </div>
              )}
            </Link>

            <button
              type="button"
              aria-label="Close navigation"
              onClick={onCloseMobile}
              className="rounded-md p-1 text-[#999999] hover:bg-[#1D1D1D] hover:text-[#F5F3EE] lg:hidden"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <button
              type="button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={onToggleCollapse}
              className="hidden rounded-md p-1 text-[#707070] hover:bg-[#1D1D1D] hover:text-[#F5F3EE] lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <PanelLeftClose className="h-4 w-4" strokeWidth={1.6} />
              )}
            </button>
          </div>

          {/* Primary CTA */}
          <Link
            href="/assessments"
            className={cn(
              buttonVariants({ variant: "default", size: "default" }),
              "w-full",
              collapsed && "px-0"
            )}
            title="New Assessment"
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            {!collapsed && <span>New Assessment</span>}
          </Link>

          {/* Navigation Groups */}
          <nav aria-label="Main Navigation" className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              {!collapsed && (
                <span className="mb-1 px-2 text-[10px] font-medium uppercase tracking-[0.1em] text-[#707070]">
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
                      "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors duration-150",
                      active
                        ? "bg-[#1D1D1D] font-medium text-[#F5F3EE]"
                        : "text-[#999999] hover:bg-[#171717] hover:text-[#F5F3EE]",
                      collapsed && "justify-center px-0"
                    )}
                  >
                    <Icon
                      strokeWidth={1.6}
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-[#C6B99F]" : "text-current"
                      )}
                    />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>

            <div className="flex flex-col gap-1">
              {!collapsed && (
                <span className="mb-1 px-2 text-[10px] font-medium uppercase tracking-[0.1em] text-[#707070]">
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
                      "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm transition-colors duration-150",
                      active
                        ? "bg-[#1D1D1D] font-medium text-[#F5F3EE]"
                        : "text-[#999999] hover:bg-[#171717] hover:text-[#F5F3EE]",
                      collapsed && "justify-center px-0"
                    )}
                  >
                    <Icon
                      strokeWidth={1.6}
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-[#C6B99F]" : "text-current"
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
          <div className="rounded-lg border border-[#292929] bg-[#171717] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="max-w-[118px] truncate font-medium text-[#F5F3EE]">
                {displayName}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#91A58C]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#91A58C]" />
                Active
              </span>
            </div>
            <ProgressBar
              value={Math.max(12, readiness)}
              tone="champagne"
              className="mt-2.5"
            />
            <p className="mt-2 truncate text-[11px] text-[#707070]">
              {user?.targetRole || "Senior Full-Stack Engineer"}
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
