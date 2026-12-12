"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import { CapablLogo } from "@/components/brand/CapablLogo";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/button";
import { CAPABL_ICON_TOKENS } from "@/lib/design/tokens";
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from "@/lib/motion/tokens";
import { cn } from "@/lib/utils";

export interface PublicNavItem {
  label: string;
  href: string;
  type: "anchor" | "route";
}

export const DEFAULT_PUBLIC_NAV_ITEMS: PublicNavItem[] = [
  { label: "The Problem", href: "#problem", type: "anchor" },
  { label: "How It Works", href: "#how-it-works", type: "anchor" },
  { label: "Features", href: "#features", type: "anchor" },
  { label: "Project Overview", href: "/about-project", type: "route" },
];

export interface PublicHeaderProps {
  navItems?: PublicNavItem[];
  trackedSectionIds?: string[];
  badgeLabel?: string;
  secondaryAction?: {
    label: string;
    href: string;
  };
  primaryAction?: {
    label: string;
    href: string;
    showArrow?: boolean;
  };
  breakpoint?: "lg" | "xl";
  maxWidthClassName?: string;
  mobileToggleLabel?: string;
  layoutIdPrefix?: string;
  mobileNavId?: string;
}

/**
 * Global two-state scroll-aware public navigation header.
 * - Top of page (scrollY <= 40px): completely transparent with zero visible border,
 *   background, or shadow so the global charcoal & champagne glow remains uninterrupted.
 * - Scrolled (scrollY > 40px, hysteresis exit <= 24px): gradually transitions (450ms)
 *   into a soft charcoal glass surface (`rgba(17, 17, 17, 0.55)` + `blur(10px)`) with an
 *   almost-imperceptible champagne hairline border (`rgba(198, 185, 159, 0.10)`).
 */
const HEADER_SCROLL_THRESHOLD_PX = 40;
const HEADER_SCROLL_EXIT_PX = 24;

export function PublicHeader({
  navItems = DEFAULT_PUBLIC_NAV_ITEMS,
  trackedSectionIds = [],
  badgeLabel,
  secondaryAction = { label: "Sign In", href: "/auth" },
  primaryAction = { label: "Get Started", href: "/auth?tab=register" },
  breakpoint = "lg",
  maxWidthClassName = "max-w-[1440px]",
  mobileToggleLabel = "Toggle navigation menu",
  layoutIdPrefix = "public-header",
  mobileNavId,
}: PublicHeaderProps) {
  const resolvedMobileNavId = mobileNavId ?? `${layoutIdPrefix}-mobile-nav`;
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");
  const [scrolled, setScrolled] = useState(false);

  const trackedKey = trackedSectionIds.join(",");

  useEffect(() => {
    if (typeof window === "undefined") return;

    let scrollRafId: number | null = null;

    const syncScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => {
        const nextScrolled = prev
          ? y > HEADER_SCROLL_EXIT_PX
          : y > HEADER_SCROLL_THRESHOLD_PX;
        return prev === nextScrolled ? prev : nextScrolled;
      });
      if (y < 140 && window.location.hash === "") {
        setActiveSection((prev) => (prev === "" ? prev : ""));
      }
    };

    const handleScroll = () => {
      if (scrollRafId !== null) return;
      scrollRafId = window.requestAnimationFrame(() => {
        scrollRafId = null;
        syncScroll();
      });
    };

    const syncHash = () => {
      const nextHash = window.location.hash || "";
      setActiveSection((prev) => (prev === nextHash ? prev : nextHash));
    };

    const rafId = window.requestAnimationFrame(() => {
      syncHash();
      syncScroll();
    });

    window.addEventListener("hashchange", syncHash);
    window.addEventListener("scroll", handleScroll, { passive: true });

    let observer: IntersectionObserver | null = null;
    const sectionIds = trackedKey ? trackedKey.split(",") : [];

    if (sectionIds.length > 0 && typeof IntersectionObserver !== "undefined") {
      const elements = sectionIds
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => el !== null);

      if (elements.length > 0) {
        observer = new IntersectionObserver(
          (entries) => {
            const visible = entries
              .filter((entry) => entry.isIntersecting)
              .sort(
                (a, b) =>
                  Math.abs(a.boundingClientRect.top) -
                  Math.abs(b.boundingClientRect.top)
              );
            if (visible.length > 0) {
              setActiveSection(`#${visible[0].target.id}`);
            }
          },
          { rootMargin: "-25% 0px -55% 0px", threshold: 0.01 }
        );
        elements.forEach((el) => observer?.observe(el));
      }
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      if (scrollRafId !== null) {
        window.cancelAnimationFrame(scrollRafId);
      }
      window.removeEventListener("hashchange", syncHash);
      window.removeEventListener("scroll", handleScroll);
      observer?.disconnect();
    };
  }, [pathname, trackedKey]);

  const isNavItemActive = (item: PublicNavItem) =>
    item.type === "route"
      ? pathname === item.href
      : activeSection === item.href;

  const isXl = breakpoint === "xl";
  const desktopFlex = isXl ? "xl:flex" : "lg:flex";
  const desktopFlexOne = isXl ? "xl:flex-1" : "lg:flex-1";
  const mobileHidden = isXl ? "xl:hidden" : "lg:hidden";

  const showScrolledSurface = scrolled || mobileMenuOpen;

  return (
    <header
      data-slot="public-header"
      data-scrolled={scrolled ? "true" : "false"}
      data-surface={showScrolledSurface ? "scrolled" : "transparent"}
      className="capabl-public-header sticky top-0 z-40 motion-reduce:transition-none"
    >
      <div
        className={cn(
          "mx-auto flex h-16 items-center justify-between gap-4 bg-transparent px-4 sm:px-6 lg:px-8",
          maxWidthClassName
        )}
      >
        {/* Left: Brand Logo */}
        <div className={cn("flex shrink-0 items-center gap-3", desktopFlexOne)}>
          <Link
            href="/"
            className="inline-flex shrink-0 items-center whitespace-nowrap"
          >
            <CapablLogo variant="compact" size="md" />
          </Link>
          {badgeLabel && (
            <Badge
              variant="champagne"
              className="hidden font-mono uppercase sm:inline-flex"
            >
              {badgeLabel}
            </Badge>
          )}
        </div>

        {/* Center: Minimal Navigation Links */}
        {navItems.length > 0 && (
          <nav
            aria-label="Primary navigation"
            className={cn(
              "hidden shrink-0 items-center justify-center gap-8 text-sm",
              desktopFlex
            )}
          >
            {navItems.map((item) => {
              const active = isNavItemActive(item);
              const linkClassName = cn(
                "relative inline-flex shrink-0 items-center whitespace-nowrap py-1.5 font-display text-sm font-medium transition-colors duration-150",
                active
                  ? "text-[#C6B99F]"
                  : "text-[#D8D4CC]/85 hover:text-[#C6B99F]"
              );

              if (item.type === "route") {
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={linkClassName}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <motion.span
                        layoutId={`${layoutIdPrefix}-indicator`}
                        aria-hidden="true"
                        transition={MOTION_SPRING.indicator}
                        className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#C6B99F]"
                      />
                    )}
                  </Link>
                );
              }

              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "location" : undefined}
                  onClick={() => setActiveSection(item.href)}
                  className={linkClassName}
                >
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId={`${layoutIdPrefix}-indicator`}
                      aria-hidden="true"
                      transition={MOTION_SPRING.indicator}
                      className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#C6B99F]"
                    />
                  )}
                </a>
              );
            })}
          </nav>
        )}

        {/* Right: Actions */}
        <div
          className={cn(
            "hidden shrink-0 items-center justify-end gap-3",
            desktopFlex,
            desktopFlexOne
          )}
        >
          {secondaryAction && (
            <Link
              href={secondaryAction.href}
              className={cn(
                buttonVariants({ variant: "ghost", size: "default" }),
                "whitespace-nowrap text-[#D8D4CC] hover:bg-[#F5F3EE]/[0.06] hover:text-[#C6B99F]"
              )}
            >
              {secondaryAction.label}
            </Link>
          )}
          {primaryAction && (
            <Link
              href={primaryAction.href}
              className={cn(
                buttonVariants({ variant: "default", size: "default" }),
                "whitespace-nowrap"
              )}
            >
              <span>{primaryAction.label}</span>
              {primaryAction.showArrow && (
                <ArrowRight
                  className="h-3.5 w-3.5"
                  strokeWidth={CAPABL_ICON_TOKENS.strokeWidth}
                />
              )}
            </Link>
          )}
        </div>

        {/* Mobile / Tablet Compact Actions & Menu Trigger */}
        <button
          type="button"
          aria-label={mobileToggleLabel}
          aria-expanded={mobileMenuOpen}
          aria-controls={resolvedMobileNavId}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className={cn(
            "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-transparent bg-transparent text-[#F5F3EE] transition-colors duration-150 hover:border-[#C6B99F]/35 hover:bg-transparent hover:text-[#C6B99F]",
            mobileHidden
          )}
        >
          {mobileMenuOpen ? (
            <X className="h-4 w-4" strokeWidth={CAPABL_ICON_TOKENS.strokeWidth} />
          ) : (
            <Menu className="h-4 w-4" strokeWidth={CAPABL_ICON_TOKENS.strokeWidth} />
          )}
        </button>
      </div>

      {/* Responsive Collapsible Mobile / Tablet Drawer */}
      <AnimatePresence initial={false}>
        {mobileMenuOpen && (
          <motion.div
            id={resolvedMobileNavId}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{
              duration: MOTION_DURATION.fast,
              ease: MOTION_EASE.editorial,
            }}
            className={cn(
              "mx-4 mb-2 overflow-hidden rounded-xl border border-[#292929] bg-[#0B0B0B]/[0.94] px-4 py-3.5 shadow-lg backdrop-blur-[14px] sm:mx-6",
              mobileHidden
            )}
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active = isNavItemActive(item);
                const mobileLinkClassName = cn(
                  "flex items-center justify-between whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
                  active
                    ? "bg-[#171717]/90 text-[#C6B99F]"
                    : "text-[#D8D4CC]/85 hover:bg-[#171717]/50 hover:text-[#C6B99F]"
                );

                if (item.type === "route") {
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={mobileLinkClassName}
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 opacity-70"
                        strokeWidth={CAPABL_ICON_TOKENS.strokeWidth}
                      />
                    </Link>
                  );
                }

                return (
                  <a
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "location" : undefined}
                    onClick={() => {
                      setActiveSection(item.href);
                      setMobileMenuOpen(false);
                    }}
                    className={mobileLinkClassName}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[#C6B99F]"
                      />
                    )}
                  </a>
                );
              })}

              <div className="mt-2 flex items-center gap-3 border-t border-[#292929] pt-3">
                {secondaryAction && (
                  <Link
                    href={secondaryAction.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "whitespace-nowrap"
                    )}
                  >
                    {secondaryAction.label}
                  </Link>
                )}
                {primaryAction && (
                  <Link
                    href={primaryAction.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      buttonVariants({ variant: "default", size: "sm" }),
                      "whitespace-nowrap"
                    )}
                  >
                    {primaryAction.label}
                  </Link>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
