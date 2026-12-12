import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => React.createElement("a", { href, ...rest }, children),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next-auth/react", () => ({
  signOut: vi.fn(),
}));

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    useReducedMotion: () => true,
    motion: new Proxy(
      {},
      {
        get:
          (_target, tag: string) =>
          ({
            children,
            layoutId: _layoutId,
            ...props
          }: {
            children?: React.ReactNode;
            [key: string]: unknown;
          }) => {
            void _layoutId;
            return React.createElement(
              typeof tag === "string" ? tag : "div",
              props,
              children
            );
          },
      }
    ),
  };
});

import { AppShell } from "@/components/layout/AppShell";
import { isProtectedPath } from "@/proxy";
import { buildContentSecurityPolicy, buildSecurityHeaders } from "@/lib/security/headers";

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "src");

function walkTsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) results.push(...walkTsFiles(full));
    else if (entry.endsWith(".ts") || entry.endsWith(".tsx")) results.push(full);
  }
  return results;
}

describe("Redesign Phase 5 — End-to-End Visual, Accessibility & Security Audit", () => {
  it("contains zero remaining #707070 low-contrast UI color literals in components/pages", () => {
    const files = walkTsFiles(SRC_DIR);
    const offending: string[] = [];
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      if (/#707070/i.test(content)) {
        offending.push(path.relative(ROOT, file));
      }
    }
    expect(offending).toEqual([]);
  });

  it("enforces global WCAG focus-visible and prefers-reduced-motion styles in globals.css", () => {
    const css = readFileSync(path.join(SRC_DIR, "app", "globals.css"), "utf8");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("#8e8c86");
  });

  it("renders accessible AppShell landmark, skip-to-main-content link, and bounded container", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        AppShell,
        { user: { name: "Elena", targetRole: "Backend", readinessScore: 86 } },
        React.createElement("div", null, "Workspace Body")
      )
    );
    expect(html).toContain('href="#main-content"');
    expect(html).toContain("Skip to main content");
    expect(html).toContain('id="main-content"');
    expect(html).toContain("max-w-[1440px]");
  });

  it("verifies all 14 public and workspace page entrypoints exist on disk", () => {
    const requiredPages = [
      "src/app/(marketing)/page.tsx",
      "src/app/(marketing)/about-project/page.tsx",
      "src/app/(auth)/auth/page.tsx",
      "src/app/(auth)/auth/reset/page.tsx",
      "src/app/twin/[handle]/page.tsx",
      "src/app/(onboarding)/onboarding/page.tsx",
      "src/app/(workspace)/dashboard/page.tsx",
      "src/app/(workspace)/twin/page.tsx",
      "src/app/(workspace)/assessments/page.tsx",
      "src/app/(workspace)/arena/page.tsx",
      "src/app/(workspace)/interview/page.tsx",
      "src/app/(workspace)/analytics/page.tsx",
      "src/app/(workspace)/roadmap/page.tsx",
      "src/app/(workspace)/settings/page.tsx",
    ];
    for (const rel of requiredPages) {
      expect(existsSync(path.join(ROOT, rel)), `Missing page ${rel}`).toBe(true);
    }
  });

  it("enforces route proxy protection and hardened security headers across the app", () => {
    for (const protectedRoute of [
      "/dashboard",
      "/twin",
      "/assessments",
      "/arena",
      "/interview",
      "/analytics",
      "/roadmap",
      "/settings",
      "/onboarding",
    ]) {
      expect(isProtectedPath(protectedRoute)).toBe(true);
    }
    expect(isProtectedPath("/twin/elena-vance")).toBe(false);
    expect(isProtectedPath("/about-project")).toBe(false);

    const csp = buildContentSecurityPolicy();
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("unsafe-eval");

    const headers = buildSecurityHeaders({ CSP_ENFORCE: "true" });
    expect(headers.some((h) => h.key === "Content-Security-Policy")).toBe(true);
    expect(
      headers.some((h) => h.key === "X-Frame-Options" && h.value === "DENY")
    ).toBe(true);
  });
});
