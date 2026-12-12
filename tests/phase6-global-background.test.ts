import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GlobalBackground } from "@/components/backgrounds/GlobalBackground";

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("CAPABL Global Textured Champagne Ambient Background", () => {
  it("stores optimized texture image in public/images/capabl-ambient-bg.jpg", () => {
    const assetPath = path.join(ROOT, "public/images/capabl-ambient-bg.jpg");
    expect(existsSync(assetPath)).toBe(true);
    const bytes = statSync(assetPath).size;
    expect(bytes).toBeGreaterThan(10_000);
    expect(bytes).toBeLessThan(200_000);
  });

  it("renders fixed viewport GlobalBackground with non-blocking pointer-events and warm champagne glaze", () => {
    const html = renderToStaticMarkup(React.createElement(GlobalBackground));
    expect(html).toContain('data-slot="global-background"');
    expect(html).toContain("fixed inset-0 z-0");
    expect(html).toContain("pointer-events-none");
    expect(html).toContain("/images/capabl-ambient-bg.jpg");
    expect(html).toContain("rgba(198, 185, 159");
    expect(html).not.toMatch(/cyan|blue|#00f|#38bdf8/i);
  });

  it("mounts GlobalBackground once in RootLayout and removes opaque page wrappers across all routes", () => {
    const layoutSrc = readSrc("src/app/layout.tsx");
    expect(layoutSrc).toContain("<GlobalBackground />");
    expect(layoutSrc).toContain('className="relative z-10 min-h-screen"');

    const transparentShells = [
      "src/components/layout/AppShell.tsx",
      "src/components/marketing/LandingHero.tsx",
      "src/components/marketing/ProjectOverviewPresentation.tsx",
      "src/components/auth/AuthView.tsx",
      "src/app/(auth)/auth/reset/page.tsx",
      "src/components/onboarding/OnboardingWizard.tsx",
      "src/components/twin/PublicTwinProfileView.tsx",
      "src/components/brand/CapablLoadingScreen.tsx",
    ];

    for (const file of transparentShells) {
      const content = readSrc(file);
      expect(content).toContain("bg-transparent");
      expect(content).not.toMatch(/min-h-screen[^>]*bg-\[#0[bB]0[bB]0[bB]\]/);
      expect(content).not.toContain("SubtleMeshBackground");
    }
  });
});
