"use client";

import Link from "next/link";
import { Bell, LogOut, Menu, Moon, Search, Settings } from "lucide-react";
import { signOut } from "next-auth/react";
import type { SidebarUser } from "./Sidebar";

interface TopBarProps {
  user?: SidebarUser;
  onOpenMobile: () => void;
}

export function TopBar({ user, onOpenMobile }: TopBarProps) {
  const initials = (user?.name || user?.email || "C")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#080808]/90 px-4 backdrop-blur-md lg:px-6">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation"
          onClick={onOpenMobile}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#151515] text-[#e5e2e1] hover:border-white/20 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative hidden w-full max-w-md sm:block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#929292]" />
          <input
            type="search"
            aria-label="Global workspace search"
            placeholder="Search skills, assessments, or roles..."
            className="h-10 w-full rounded-full border border-white/[0.08] bg-[#111111] pl-10 pr-4 text-sm text-white placeholder:text-[#929292] focus:border-[#4055ff] focus:outline-none transition-colors duration-150"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div
          title="Obsidian Dark Mode Active"
          className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-[#151515] text-[#bcc2ff] sm:inline-flex"
        >
          <Moon className="h-4 w-4" />
        </div>

        <button
          type="button"
          aria-label="Notifications"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-[#151515] text-[#929292] hover:border-white/20 hover:text-white transition-colors duration-150"
        >
          <Bell className="h-4 w-4" />
        </button>

        <Link
          href="/settings"
          aria-label="Settings"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-[#151515] text-[#929292] hover:border-white/20 hover:text-white transition-colors duration-150"
        >
          <Settings className="h-4 w-4" />
        </Link>

        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/auth" })}
          aria-label="Sign out"
          title="Sign out"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-white/[0.08] bg-[#151515] pl-1.5 pr-3 text-xs font-medium text-[#e5e2e1] hover:border-white/20 transition-colors duration-150"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#4055ff] font-display text-[11px] font-bold text-white">
            {initials}
          </span>
          <LogOut className="h-3.5 w-3.5 text-[#929292]" />
        </button>
      </div>
    </header>
  );
}
