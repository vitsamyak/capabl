"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Bell, LogOut, Menu, Search, Settings } from "lucide-react";
import { signOut } from "next-auth/react";
import type { WorkspaceNotificationItem } from "@/hooks/useWorkspaceJobs";
import { popoverPanel } from "@/lib/motion/variants";
import type { SidebarUser } from "./Sidebar";

interface TopBarProps {
  user?: SidebarUser;
  notifications?: WorkspaceNotificationItem[];
  hasActiveJobs?: boolean;
  onRefreshNotifications?: () => void;
  onOpenMobile: () => void;
}

const QUICK_DESTINATIONS = [
  { label: "Overview", subtitle: "Your skill summary and next steps", href: "/dashboard" },
  { label: "My Digital Twin", subtitle: "Skills backed by your real work", href: "/twin" },
  { label: "Skill Assessments", subtitle: "Work scenarios & test history", href: "/assessments" },
  { label: "Coding Arena", subtitle: "Solve programming problems", href: "/arena" },
  { label: "AI Interview", subtitle: "Practice technical questions", href: "/interview" },
  { label: "Progress & Analytics", subtitle: "Scores and trends over time", href: "/analytics" },
  { label: "Learning Plan", subtitle: "Step-by-step skill roadmap", href: "/roadmap" },
  { label: "Add or Update Work", subtitle: "Resume, GitHub, projects, certificates", href: "/onboarding" },
  { label: "Settings", subtitle: "Profile, password, GitHub & sharing", href: "/settings" },
  { label: "Project Overview", subtitle: "Problem, workflow & system architecture", href: "/about-project" },
];

export function TopBar({
  user,
  notifications = [],
  hasActiveJobs = false,
  onRefreshNotifications,
  onOpenMobile,
}: TopBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSearchFocused(false);
        setNotificationsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const initials = (user?.name || user?.email || "C")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const normalized = query.trim().toLowerCase();
  const matchingItems = normalized
    ? QUICK_DESTINATIONS.filter(
        (item) =>
          item.label.toLowerCase().includes(normalized) ||
          item.subtitle.toLowerCase().includes(normalized)
      )
    : QUICK_DESTINATIONS.slice(0, 5);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#292929] bg-[#0B0B0B]/75 px-4 backdrop-blur-md lg:px-6">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation"
          onClick={onOpenMobile}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#171717] text-[#F5F3EE] hover:border-[#3D3D3D] lg:hidden"
        >
          <Menu className="h-4 w-4" strokeWidth={1.6} />
        </button>

        <div className="relative hidden w-full max-w-md sm:block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8C86]"
            strokeWidth={1.6}
          />
          <input
            type="search"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matchingItems[0]) {
                router.push(matchingItems[0].href);
                setSearchFocused(false);
              } else if (e.key === "Escape") {
                setSearchFocused(false);
              }
            }}
            aria-label="Search pages, skills, or assessments"
            placeholder="Jump to skills, assessments, or settings..."
            className="h-9 w-full rounded-md border border-[#292929] bg-[#111111] pl-9 pr-4 text-sm text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none transition-colors duration-150"
          />

          <AnimatePresence>
            {searchFocused && (
              <motion.div
                variants={popoverPanel}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="absolute left-0 right-0 top-11 z-40 rounded-lg border border-[#343434] bg-[#171717] p-1.5 shadow-[0_20px_44px_-16px_rgba(0,0,0,0.88)]"
              >
                {matchingItems.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-[#999999]">
                    No matching pages found. Try &ldquo;Arena&rdquo;, &ldquo;Twin&rdquo;, or &ldquo;Plan&rdquo;.
                  </p>
                ) : (
                  matchingItems.map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onMouseDown={() => {
                        router.push(item.href);
                        setSearchFocused(false);
                        setQuery("");
                      }}
                      className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs transition-colors hover:bg-[#1D1D1D]"
                    >
                      <span className="font-display font-medium text-[#F5F3EE]">{item.label}</span>
                      <span className="text-[11px] text-[#8E8C86]">{item.subtitle}</span>
                    </button>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="relative flex items-center gap-2">
        <button
          type="button"
          aria-label="Recent updates"
          aria-expanded={notificationsOpen}
          onClick={() => {
            setNotificationsOpen((prev) => !prev);
            onRefreshNotifications?.();
          }}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#171717] text-[#999999] hover:border-[#3D3D3D] hover:text-[#F5F3EE] transition-colors duration-150"
        >
          <Bell className="h-4 w-4" strokeWidth={1.6} />
          {(hasActiveJobs || notifications.length > 0) && (
            <span
              className={`absolute right-2 top-2 h-1.5 w-1.5 rounded-full ${
                hasActiveJobs ? "animate-pulse bg-[#C6B99F]" : "bg-[#91A58C]"
              }`}
            />
          )}
        </button>

        <AnimatePresence>
          {notificationsOpen && (
            <motion.div
              variants={popoverPanel}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="absolute right-0 top-11 z-40 w-80 rounded-lg border border-[#343434] bg-[#171717] p-3 text-xs shadow-[0_20px_44px_-16px_rgba(0,0,0,0.88)]"
            >
              <div className="flex items-center justify-between border-b border-[#292929] pb-2">
                <span className="font-display font-semibold text-[#F5F3EE]">Recent Updates</span>
                <Link
                  href="/twin"
                  onClick={() => setNotificationsOpen(false)}
                  className="text-[11px] text-[#C6B99F] hover:underline"
                >
                  View Timeline
                </Link>
              </div>
              {notifications.length === 0 ? (
                <p className="mt-2.5 leading-relaxed text-[#999999]">
                  {(user?.readinessScore ?? 0) > 0
                    ? `Your target role readiness is currently ${user?.readinessScore}% for ${user?.targetRole || "your target job"}.`
                    : "No updates yet. Add your resume, projects, or complete an assessment to track progress."}
                </p>
              ) : (
                <ul className="mt-2 max-h-64 divide-y divide-[#292929] overflow-y-auto">
                  {notifications.map((evt) => (
                    <li key={evt.id} className="py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-[#F5F3EE]">
                          {evt.title}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-[#8E8C86]">
                          {new Date(evt.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                      {evt.description && (
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-[#999999]">
                          {evt.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <Link
          href="/settings"
          aria-label="Settings"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#171717] text-[#999999] hover:border-[#3D3D3D] hover:text-[#F5F3EE] transition-colors duration-150"
        >
          <Settings className="h-4 w-4" strokeWidth={1.6} />
        </Link>

        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/auth" })}
          aria-label="Sign out"
          title="Sign out"
          className="inline-flex h-9 items-center gap-2 rounded-md border border-[#292929] bg-[#171717] px-2.5 font-display text-xs font-medium text-[#F5F3EE] hover:border-[#3D3D3D] hover:bg-[#1D1D1D] transition-colors duration-150"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded bg-[#1D1D1D] font-display text-[10px] font-semibold text-[#C6B99F]">
            {initials}
          </span>
          <LogOut className="h-3.5 w-3.5 text-[#999999]" strokeWidth={1.6} />
        </button>
      </div>
    </header>
  );
}
