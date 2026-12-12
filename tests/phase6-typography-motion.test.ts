import { readFileSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return {
    ...actual,
    MotionConfig: ({ children }: { children: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    motion: new Proxy(
      {},
      {
        get:
          (_target, tag: string) =>
          ({
            children,
            ...props
          }: {
            children?: React.ReactNode;
            [key: string]: unknown;
          }) =>
            React.createElement(
              typeof tag === "string" ? tag : "div",
              props,
              children
            ),
      }
    ),
  };
});

import BlurText from "@/components/BlurText";
import FoldText from "@/components/FoldText";
import ScrollFloat from "@/components/ScrollFloat";
import ScrollReveal from "@/components/ScrollReveal";
import TextType from "@/components/TextType";
import {
  BodyText,
  CodeText,
  DisplayHeading,
  DisplayTitle,
  EditorialText,
  Eyebrow,
  EyebrowLabel,
  MetricValue,
  PageHeading,
  PageTitle,
  SectionTitle,
  TechnicalText,
} from "@/components/ui/Typography";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CAPABL_TYPE_SCALE, CAPABL_TYPOGRAPHY } from "@/lib/design/tokens";

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Redesign Phase 6 — Global Typography, ReactBits Text Motion & Smooth Scrolling", () => {
  it("loads Manrope, Inter, JetBrains_Mono, and Newsreader (natural editorial serif normal+italic) in RootLayout", () => {
    const layoutSrc = readSrc("src/app/layout.tsx");
    expect(layoutSrc).toContain("Newsreader");
    expect(layoutSrc).toContain('variable: "--font-newsreader"');
    expect(layoutSrc).toContain('style: ["normal", "italic"]');
    expect(layoutSrc).toContain("newsreader.variable");
    expect(layoutSrc).toContain("inter.variable");
    expect(layoutSrc).toContain("manrope.variable");
    expect(layoutSrc).toContain("jetbrainsMono.variable");
  });

  it("configures fluid clamp() scale, --font-editorial, smooth scrolling, and reduced-motion safeguards in globals.css", () => {
    const css = readSrc("src/app/globals.css");
    expect(css).toContain("--font-editorial:");
    expect(css).toContain("--font-newsreader");
    expect(css).not.toContain("Instrument_Serif");
    for (const token of [
      "--type-display-xl:",
      "--type-display-lg:",
      "--type-h1:",
      "--type-h2:",
      "--type-h3:",
      "--type-h4:",
      "--type-h5:",
      "--type-body-lg:",
      "--type-body:",
      "--type-body-sm:",
      "--type-label:",
      "--type-caption:",
      "--type-tech:",
      "--type-button:",
    ]) {
      expect(css).toContain(token);
    }
    expect(css).toContain("@layer components");
    expect(css).toContain("font-synthesis: none;");
    expect(css).toContain("font-optical-sizing: auto;");
    expect(css).not.toContain("letter-spacing: -0.032em;");
    expect(css).not.toContain("letter-spacing: -0.028em;");
    expect(css).toContain("scroll-behavior: smooth;");
    expect(css).toContain("scroll-padding-top: 5rem;");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("scroll-behavior: auto;");
  });

  it("exports fluid typography tokens and preserves backwards-compatible + new Typography primitives", () => {
    expect(CAPABL_TYPE_SCALE.displayXl).toContain("clamp(");
    expect(CAPABL_TYPE_SCALE.h1).toContain("clamp(");
    expect(CAPABL_TYPOGRAPHY.editorialAccent).toContain("font-editorial");
    expect(CAPABL_TYPOGRAPHY.editorialAccent).toContain("tracking-[-0.005em]");
    expect(CAPABL_TYPOGRAPHY.displayXl).not.toContain("-0.032em");

    const editorialDefault = renderToStaticMarkup(
      React.createElement(EditorialText, { tone: "champagne" }, "Digital Twin.")
    );
    expect(editorialDefault).toContain("not-italic");
    expect(editorialDefault).toContain("tracking-[-0.005em]");
    expect(editorialDefault).not.toContain("text-[1.06em]");

    const editorialItalic = renderToStaticMarkup(
      React.createElement(EditorialText, { tone: "champagne", italic: true }, "potential")
    );
    expect(editorialItalic).toContain("italic");
    expect(editorialItalic).toContain("tracking-normal");

    const scrollFloatSrc = readSrc("src/components/ScrollFloat.tsx");
    expect(scrollFloatSrc).toContain("stretch = 1,");

    const html = renderToStaticMarkup(
      React.createElement(
        "div",
        null,
        React.createElement(DisplayHeading, { size: "xl" }, "Turn Potential"),
        React.createElement(DisplayTitle, null, "Into Proof"),
        React.createElement(PageHeading, null, "Workspace"),
        React.createElement(PageTitle, null, "BackCompat"),
        React.createElement(SectionTitle, { level: 3 }, "Subhead"),
        React.createElement(EditorialText, { tone: "champagne" }, "Editorial"),
        React.createElement(BodyText, { variant: "large" }, "Narrative copy"),
        React.createElement(Eyebrow, null, "01 Section"),
        React.createElement(EyebrowLabel, { tone: "muted" }, "Meta"),
        React.createElement(MetricValue, null, "92%"),
        React.createElement(TechnicalText, null, "verified_by_sandbox"),
        React.createElement(CodeText, null, "npm run test"),
        React.createElement(SectionHeading, {
          eyebrow: "Capabilities",
          title: "Verified Output",
          description: "Linked to real artifacts.",
          animateTitle: true,
        })
      )
    );

    expect(html).toContain("Turn Potential");
    expect(html).toContain("font-editorial");
    expect(html).toContain("verified_by_sandbox");
    expect(html).toContain("Verified Output");
  });

  it("renders all 5 ReactBits text animation components safely during SSR with accessible semantic tags", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        "section",
        null,
        React.createElement(BlurText, {
          as: "h1",
          text: "Professional Digital Twin",
          trigger: "load",
        }),
        React.createElement(FoldText, {
          text: "Four Steps From Claim to Capability",
          trigger: "scroll",
        }),
        React.createElement(TextType, {
          text: ["Turn Potential Into Proof.", "Make Your Skills Verifiable."],
          as: "p",
        }),
        React.createElement(
          ScrollReveal,
          { as: "p", mode: "enter" },
          "Real engineering proof across codebases and assessments."
        ),
        React.createElement(
          ScrollFloat,
          { as: "h2", effect: "float" },
          "The Problem We Are Solving"
        )
      )
    );

    expect(html).toContain("<h1");
    expect(html).toContain("Professional Digital Twin");
    expect(html).toContain("Four Steps From Claim to Capability");
    expect(html).toContain("Turn Potential Into Proof.");
    expect(html).toContain("Real engineering proof across codebases and assessments.");
    expect(html).toContain("<h2");
    expect(html).toContain("The Problem We Are Solving");
  });

  it("ensures GSAP ScrollTrigger CSS resets use zero-specificity :where() selectors and centralized registration", () => {
    const gsapHelper = readSrc("src/lib/motion/gsap.ts");
    expect(gsapHelper).toContain("ensureGsapScrollTrigger");
    expect(gsapHelper).toContain("refreshScrollTriggers");

    expect(readSrc("src/components/FoldText.css")).toContain(":where(.fold-text)");
    expect(readSrc("src/components/ScrollReveal.css")).toContain(":where(.scroll-reveal)");
    expect(readSrc("src/components/ScrollFloat.css")).toContain(":where(.scroll-float)");

    const scrollRevealSrc = readSrc("src/components/ScrollReveal.tsx");
    expect(scrollRevealSrc).toMatch(/import\s+\{[^}]*ScrollTrigger[^}]*\}\s+from\s+['"]@\/lib\/motion\/gsap['"]/);
    const foldTextSrc = readSrc("src/components/FoldText.tsx");
    expect(foldTextSrc).toMatch(/import\s+\{[^}]*ScrollTrigger[^}]*\}\s+from\s+['"]@\/lib\/motion\/gsap['"]/);
  });

  it("verifies Phase 6 typography & motion adoption across all public, onboarding, and workspace surfaces without wrapping Monaco", () => {
    const filesToCheck: Array<[string, string[]]> = [
      ["src/components/marketing/LandingHero.tsx", ["BlurText", "FoldText", "ScrollFloat", "ScrollReveal", "TextType", "EditorialText"]],
      ["src/components/marketing/ProjectOverviewPresentation.tsx", ["BlurText", "FoldText", "ScrollFloat", "ScrollReveal", "EditorialText"]],
      ["src/components/auth/AuthView.tsx", ["BlurText", "EditorialText", "PageHeading"]],
      ["src/app/(auth)/auth/reset/page.tsx", ["PageHeading"]],
      ["src/components/twin/PublicTwinProfileView.tsx", ["PageHeading", "ScrollReveal", "EditorialText"]],
      ["src/components/onboarding/OnboardingWizard.tsx", ["BlurText", "EditorialText", "PageHeading", "type-h1"]],
      ["src/components/dashboard/DashboardOverview.tsx", ["BlurText", "EditorialText", "PageHeading"]],
      ["src/components/twin/DigitalTwinProfileView.tsx", ["PageHeading", "ScrollReveal"]],
      ["src/components/analytics/CareerAnalyticsView.tsx", ["BlurText", "EditorialText", "PageHeading"]],
      ["src/components/roadmap/CareerRoadmapView.tsx", ["BlurText", "EditorialText", "PageHeading"]],
      ["src/components/arena/CodingArenaDiscovery.tsx", ["BlurText", "EditorialText", "PageHeading"]],
      ["src/components/assessments/AssessmentsHub.tsx", ["BlurText", "EditorialText", "PageHeading"]],
      ["src/components/interview/InterviewWorkspace.tsx", ["BlurText", "EditorialText", "PageHeading"]],
      ["src/components/settings/SettingsView.tsx", ["BlurText", "PageHeading"]],
      ["src/components/layout/Sidebar.tsx", ["font-display"]],
      ["src/components/layout/TopBar.tsx", ["font-display"]],
    ];

    for (const [file, tokens] of filesToCheck) {
      const content = readSrc(file);
      for (const token of tokens) {
        expect(content).toContain(token);
      }
    }

    const arenaWorkspace = readSrc("src/components/arena/CodingArenaWorkspace.tsx");
    expect(arenaWorkspace).toContain("type-h2");
    expect(arenaWorkspace).not.toContain("ScrollReveal");
    expect(arenaWorkspace).not.toContain("ScrollFloat");
    expect(arenaWorkspace).not.toContain("FoldText");
  });
});
