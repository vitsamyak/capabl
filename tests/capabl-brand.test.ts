import React from "react";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CapablLoadingScreen } from "@/components/brand/CapablLoadingScreen";
import { CapablLogo, CapablMark } from "@/components/brand/CapablLogo";

describe("CAPABL Brand Identity & Custom SVG Logo System", () => {
  it("renders all 5 logo variants with crisp inline SVG geometry and no external images", () => {
    const primary = renderToStaticMarkup(
      React.createElement(CapablLogo, { variant: "primary", showTagline: true })
    );
    const icon = renderToStaticMarkup(
      React.createElement(CapablLogo, { variant: "icon" })
    );
    const monochrome = renderToStaticMarkup(
      React.createElement(CapablLogo, { variant: "monochrome" })
    );
    const favicon = renderToStaticMarkup(
      React.createElement(CapablLogo, { variant: "favicon" })
    );
    const compact = renderToStaticMarkup(
      React.createElement(CapablLogo, { variant: "compact" })
    );

    for (const html of [primary, icon, monochrome, favicon, compact]) {
      expect(html).toContain("<svg");
      expect(html).toContain('viewBox="0 0 32 32"');
      expect(html).toContain('fill="none"');
      expect(html).toContain("<path");
      expect(html).toContain("<circle");
      expect(html).not.toContain("<img");
    }

    expect(primary).toContain("CAPABL");
    expect(primary).toContain("Turn Potential Into Proof.");
    expect(compact).toContain("CAPABL");
    expect(compact).not.toContain("Turn Potential Into Proof.");
    expect(icon).not.toContain("CAPABL</span");
    expect(favicon).toContain('stroke-width="2.85"');
    expect(monochrome).toContain('stroke="currentColor"');
  });

  it("supports accessible labels and high contrast on both dark and light backgrounds", () => {
    const standalone = renderToStaticMarkup(
      React.createElement(CapablMark, {
        size: "lg",
        surface: "dark",
        label: "CAPABL emblem",
      })
    );
    expect(standalone).toContain('role="img"');
    expect(standalone).toContain('aria-label="CAPABL emblem"');
    expect(standalone).toContain("#F5F3EE");
    expect(standalone).toContain("#C6B99F");

    const light = renderToStaticMarkup(
      React.createElement(CapablLogo, {
        variant: "primary",
        surface: "light",
      })
    );
    expect(light).toContain("#141414");
    expect(light).toContain("#9A8866");
    expect(light).toContain('aria-hidden="true"');
  });

  it("renders accessible loading screens with the CAPABL emblem", () => {
    const html = renderToStaticMarkup(
      React.createElement(CapablLoadingScreen, {
        label: "Loading your Digital Twin workspace...",
      })
    );
    expect(html).toContain('role="status"');
    expect(html).toContain("CAPABL");
    expect(html).toContain("Loading your Digital Twin workspace...");
    expect(html).toContain("<svg");
  });

  it("replaces legacy >C< placeholder boxes across navbar, sidebar, auth, onboarding, and public twin", () => {
    const brandedFiles = [
      "src/components/marketing/PublicHeader.tsx",
      "src/components/marketing/LandingHero.tsx",
      "src/components/marketing/ProjectOverviewPresentation.tsx",
      "src/components/layout/Sidebar.tsx",
      "src/components/auth/AuthView.tsx",
      "src/components/onboarding/OnboardingWizard.tsx",
      "src/components/twin/PublicTwinProfileView.tsx",
      "src/app/(auth)/auth/reset/page.tsx",
    ];

    for (const rel of brandedFiles) {
      const content = readFileSync(path.join(process.cwd(), rel), "utf8");
      const usesBrandLogo =
        content.includes("CapablLogo") || content.includes("PublicHeader");
      expect(
        usesBrandLogo,
        `${rel} should render CapablLogo or PublicHeader`
      ).toBe(true);
      expect(
        content,
        `${rel} should not keep old single-letter placeholder box`
      ).not.toMatch(/>\s*C\s*<\/div>/);
    }
  });

  it("includes favicon, apple icon, Open Graph image, and route loading screens", () => {
    const expectedFiles = [
      "src/app/icon.svg",
      "src/app/favicon.ico",
      "src/app/apple-icon.tsx",
      "src/app/opengraph-image.tsx",
      "src/app/loading.tsx",
      "src/app/(workspace)/loading.tsx",
    ];

    for (const rel of expectedFiles) {
      expect(
        existsSync(path.join(process.cwd(), rel)),
        `Expected brand asset ${rel}`
      ).toBe(true);
    }

    const iconSvg = readFileSync(
      path.join(process.cwd(), "src/app/icon.svg"),
      "utf8"
    );
    expect(iconSvg).toContain("#C6B99F");
    expect(iconSvg).toContain("#F5F3EE");
    expect(iconSvg).toContain("stroke-width=");
  });
});
