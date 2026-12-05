"use client";

import Link from "next/link";
import { Bell, LogOut, Menu, Search, Settings } from "lucide-react";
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
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#292929] bg-[#0B0B0B]/90 px-4 backdrop-blur-md lg:px-6">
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
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707070]"
            strokeWidth={1.6}
          />
          <input
            type="search"
            aria-label="Global workspace search"
            placeholder="Search skills, assessments, or roles..."
            className="h-9 w-full rounded-md border border-[#292929] bg-[#111111] pl-9 pr-4 text-sm text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none transition-colors duration-150"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Notifications"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#292929] bg-[#171717] text-[#999999] hover:border-[#3D3D3D] hover:text-[#F5F3EE] transition-colors duration-150"
        >
          <Bell className="h-4 w-4" strokeWidth={1.6} />
        </button>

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
          className="inline-flex h-9 items-center gap-2 rounded-md border border-[#292929] bg-[#171717] px-2.5 text-xs font-medium text-[#F5F3EE] hover:border-[#3D3D3D] hover:bg-[#1D1D1D] transition-colors duration-150"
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
