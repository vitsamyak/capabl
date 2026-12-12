import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { metadata as aboutMetadata } from "@/app/(marketing)/about-project/page";
import { isProtectedPath } from "@/proxy";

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

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return {
    ...actual,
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

import { LandingHero } from "@/components/marketing/LandingHero";
import { ProjectOverviewPresentation } from "@/components/marketing/ProjectOverviewPresentation";

describe("Landing Problem Section & /about-project Presentation", () => {
  it("keeps /about-project publicly accessible without forcing auth redirect", () => {
    expect(isProtectedPath("/about-project")).toBe(false);
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/dashboard")).toBe(true);
  });

  it("exports exact SEO title CAPABL | Project Overview", () => {
    expect(aboutMetadata.title).toEqual({ absolute: "CAPABL | Project Overview" });
    expect(typeof aboutMetadata.description).toBe("string");
  });

  it("renders The Problem We're Solving section on the main landing page with CTA to /about-project", () => {
    const html = renderToStaticMarkup(React.createElement(LandingHero));
    const text = html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ");

    expect(text).toContain("The Problem We&#x27;re Solving");
    expect(text).toContain(
      "CAPABL transforms scattered career evidence into a continuously evolving, evidence-backed Professional Digital Twin."
    );
    expect(text).toContain("Explore How CAPABL Works");
    expect(html).toContain('href="/about-project"');
  });

  it("renders all 13 sections, 9 workflow steps, 10 implemented modules, honest stack status, and workspace links on /about-project", () => {
    const html = renderToStaticMarkup(
      React.createElement(ProjectOverviewPresentation)
    );
    const text = html
      .replace(/<!-- -->/g, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");

    expect(text).toContain("CAPABL | Project Overview");
    expect(text).toContain("Turn Potential Into Proof.");
    expect(text).toContain("Your Skills Deserve More Than a Resume.");
    expect(text).toContain("Resumes");
    expect(text).toContain("GitHub Repositories");
    expect(text).toContain("Certificates");
    expect(text).toContain("Coding Platforms");
    expect(text).toContain("One Digital Twin. A Complete Picture of Your Potential.");
    expect(text).toContain("STEP 01");
    expect(text).toContain("STEP 09");
    expect(text).toContain("Professional Digital Twin");
    expect(text).toContain("Resume Intelligence");
    expect(text).toContain("GitHub Intelligence");
    expect(text).toContain("Skill Assessments");
    expect(text).toContain("AI Interview");
    expect(text).toContain("Coding Arena");
    expect(text).toContain("Personalized DSA Recommendations");
    expect(text).toContain("Career Roadmap");
    expect(text).toContain("Progress &amp; Analytics");
    expect(text).toContain("Continuous Evidence Synchronization");
    expect(text).toContain("External Production Infrastructure Not Yet Deployed");
    expect(text).toContain("For Students");
    expect(text).toContain("For Recruiters");
    expect(text).toContain("For Institutions");
    expect(text).toContain("What Makes CAPABL Different?");
    expect(text).toContain("Explore CAPABL");

    for (const route of [
      'href="/dashboard"',
      'href="/twin"',
      'href="/assessments"',
      'href="/interview"',
      'href="/arena"',
      'href="/roadmap"',
    ]) {
      expect(html).toContain(route);
    }
  });

  it("renders a properly spaced centered flex header on desktop and collapsible nav on tablet/mobile", () => {
    const html = renderToStaticMarkup(React.createElement(LandingHero));

    expect(html).toContain('aria-label="Primary navigation"');
    expect(html).toContain("justify-center gap-8 text-sm lg:flex");
    expect(html).toContain("whitespace-nowrap");
    expect(html).toContain("hover:text-[#C6B99F]");
    expect(html).toContain("lg:flex lg:flex-1");
    expect(html).toContain('aria-controls="landing-mobile-nav"');
    expect(html).toContain("lg:hidden");
  });
});
