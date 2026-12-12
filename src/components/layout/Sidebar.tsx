"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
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
import { CapablLogo } from "@/components/brand/CapablLogo";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { CAPABL_TYPOGRAPHY } from "@/lib/design/tokens";
import { MOTION_SPRING } from "@/lib/motion/tokens";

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
  { label: "Skill Assessments", href: "/assessments", icon: ClipboardCheck },
  { label: "AI Interview", href: "/interview", icon: Mic },
  { label: "Coding Arena", href: "/arena", icon: Code2 },
];

const INSIGHTS_ITEMS = [
  { label: "Progress & Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Learning Plan", href: "/roadmap", icon: MapIcon },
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
          "fixed left-0 top-0 z-50 flex h-screen flex-col justify-between border-r border-[#292929] bg-[#111111]/88 p-4 backdrop-blur-md transition-all duration-150",
          collapsed ? "w-[72px]" : "w-60",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex flex-col gap-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between px-1">
            <Link
              href="/dashboard"
              className="flex items-center overflow-hidden"
            >
              {collapsed ? (
                <CapablLogo variant="icon" size="md" />
              ) : (
                <CapablLogo
                  variant="primary"
                  size="md"
                  subtitle="Digital Twin"
                  wordmarkClassName="text-base"
                />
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
              className="hidden rounded-md p-1 text-[#8E8C86] hover:bg-[#1D1D1D] hover:text-[#F5F3EE] lg:inline-flex"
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
            {(
              [
                { title: "Workspace", items: WORKSPACE_ITEMS },
                { title: "Insights", items: INSIGHTS_ITEMS },
              ] as const
            ).map((group) => (
              <div key={group.title} className="flex flex-col gap-1">
                {!collapsed && (
                  <span className={cn(CAPABL_TYPOGRAPHY.eyebrowMuted, "mb-1 px-2 text-[10px]")}>
                    {group.title}
                  </span>
                )}
                {group.items.map((item) => {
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
                        "relative flex items-center gap-3 rounded-md px-2.5 py-2 font-display text-sm transition-colors duration-150",
                        active
                          ? "font-semibold text-[#F5F3EE]"
                          : "font-medium text-[#999999] hover:bg-[#171717] hover:text-[#F5F3EE]",
                        collapsed && "justify-center px-0"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="sidebar-active-pill"
                          transition={MOTION_SPRING.indicator}
                          className="absolute inset-0 rounded-md border border-[#343434] bg-[#1D1D1D]"
                        />
                      )}
                      {active && !collapsed && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 z-10 w-[2.5px] rounded-full bg-[#C6B99F]"
                        />
                      )}
                      <Icon
                        strokeWidth={1.6}
                        className={cn(
                          "relative z-10 h-4 w-4 shrink-0",
                          active ? "text-[#C6B99F]" : "text-current"
                        )}
                      />
                      {!collapsed && (
                        <span className="relative z-10">{item.label}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Twin Status Card */}
        {!collapsed && (
          <div className="capabl-surface-card rounded-lg border border-[#292929] bg-[#171717] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="max-w-[118px] truncate font-medium text-[#F5F3EE]">
                {displayName}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 text-[10px] font-medium tabular-nums",
                  readiness > 0 ? "text-[#91A58C]" : "text-[#8E8C86]"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    readiness > 0 ? "bg-[#91A58C]" : "bg-[#8E8C86]"
                  )}
                />
                {readiness > 0 ? `${readiness}% Ready` : "Not started"}
              </span>
            </div>
            <ProgressBar
              value={readiness}
              tone="champagne"
              className="mt-2.5"
            />
            <p className="mt-2 truncate text-[11px] text-[#8E8C86]">
              {user?.targetRole?.trim() || "No target role set"}
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
