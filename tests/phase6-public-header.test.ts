import { readFileSync } from "node:fs";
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
  usePathname: () => "/",
}));

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return {
    ...actual,
    AnimatePresence: ({ children }: { children: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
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

import { PublicHeader } from "@/components/marketing/PublicHeader";

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("CAPABL Minimal Floating PublicHeader", () => {
  it("renders transparent floating header without solid black background or border box at top of page", () => {
    const html = renderToStaticMarkup(React.createElement(PublicHeader));

    expect(html).toContain('data-slot="public-header"');
    expect(html).toContain('data-scrolled="false"');
    expect(html).toContain('data-surface="transparent"');
    expect(html).toContain("capabl-public-header");
    expect(html).not.toContain("border-b border-[#292929] bg-[#0B0B0B]");
    expect(html).toContain("CAPABL");
    expect(html).toContain("The Problem");
    expect(html).toContain("How It Works");
    expect(html).toContain("Features");
    expect(html).toContain("Project Overview");
    expect(html).toContain("Sign In");
    expect(html).toContain("Get Started");
  });

  it("wires shared PublicHeader across landing, project overview, and public twin without altering workspace nav", () => {
    for (const file of [
      "src/components/marketing/LandingHero.tsx",
      "src/components/marketing/ProjectOverviewPresentation.tsx",
      "src/components/twin/PublicTwinProfileView.tsx",
    ]) {
      const content = readSrc(file);
      expect(content).toContain("<PublicHeader");
      expect(content).not.toContain("border-b border-[#292929] bg-[#0B0B0B]");
    }

    const headerSrc = readSrc("src/components/marketing/PublicHeader.tsx");
    const globalsCss = readSrc("src/app/globals.css");
    expect(headerSrc).toContain("motion-reduce:transition-none");
    expect(headerSrc).toContain("aria-label={mobileToggleLabel}");
    expect(headerSrc).toContain("HEADER_SCROLL_THRESHOLD_PX = 40");
    expect(headerSrc).toContain("HEADER_SCROLL_EXIT_PX = 24");
    expect(headerSrc).toContain("capabl-public-header");
    expect(globalsCss).toContain("rgba(17, 17, 17, 0.55)");
    expect(globalsCss).toContain("rgba(198, 185, 159, 0.1)");
    expect(globalsCss).toContain("blur(10px)");
    expect(globalsCss).toContain("450ms cubic-bezier(0.22, 1, 0.36, 1)");
    expect(headerSrc).not.toContain("bg-gradient-to-b");
    expect(headerSrc).not.toContain("rgba(11, 11, 11, 0.88)");

    const landingSrc = readSrc("src/components/marketing/LandingHero.tsx");
    const overviewSrc = readSrc(
      "src/components/marketing/ProjectOverviewPresentation.tsx"
    );
    expect(landingSrc).toContain('id="product" className="relative -mt-16 overflow-hidden pt-16"');
    expect(overviewSrc).toContain('<section className="relative -mt-16 overflow-hidden pt-16">');
    expect(landingSrc).toContain("scroll-mt-20");
    expect(overviewSrc).toContain("scroll-mt-20");

    const sidebarSrc = readSrc("src/components/layout/Sidebar.tsx");
    const topbarSrc = readSrc("src/components/layout/TopBar.tsx");
    expect(sidebarSrc).not.toContain("PublicHeader");
    expect(topbarSrc).not.toContain("PublicHeader");
  });
});
