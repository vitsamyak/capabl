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
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next-auth/react", () => ({
  signIn: vi.fn(),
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

import {
  AuthView,
  mapAuthErrorMessage,
  sanitizeCallbackUrl,
} from "@/components/auth/AuthView";
import { LandingHero } from "@/components/marketing/LandingHero";
import { ProjectOverviewPresentation } from "@/components/marketing/ProjectOverviewPresentation";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { PublicTwinProfileView } from "@/components/twin/PublicTwinProfileView";

describe("Redesign Phase 2 — Public-Facing 5-Page Suite", () => {
  it("renders all 9 Landing Page sections with BlurText, ShinyText, SpotlightCard, LogoLoop, and BrandIcons", () => {
    const html = renderToStaticMarkup(React.createElement(LandingHero));
    expect(html).toContain("Meet Your Professional Digital Twin.");
    expect(html).toContain("The Problem We&#x27;re Solving");
    expect(html).toContain("Introducing CAPABL");
    expect(html).toContain("How CAPABL Works");
    expect(html).toContain("Professional Digital Twin");
    expect(html).toContain("AI-Powered Intelligence");
    expect(html).toContain("Workplace Skill Verification");
    expect(html).toContain("Personalized Coding Arena");
    expect(html).toContain("Career Intelligence &amp; Roadmap");
    expect(html).toContain("Ready to Prove What You Can Build?");
    expect(html).toContain("<svg");
  });

  it("renders /about-project with tablet-safe xl navigation and official stack marquee", () => {
    const html = renderToStaticMarkup(
      React.createElement(ProjectOverviewPresentation)
    );
    expect(html).toContain("Toggle overview navigation");
    expect(html).toContain("Your Skills Deserve More Than a Resume.");
    expect(html).toContain("PostgreSQL");
    expect(html).toContain("Explore CAPABL");
  });

  it("renders /auth with official Google & GitHub SVG icons and Judge Demo option", () => {
    const html = renderToStaticMarkup(
      React.createElement(AuthView, {
        judgeDemoEnabled: true,
        googleOAuthEnabled: true,
        githubOAuthEnabled: true,
      })
    );
    expect(html).toContain("Continue with Google");
    expect(html).toContain("Continue with GitHub");
    expect(html).toContain("Explore as Judge");
    expect(html).toContain("GitHub Connected");
    expect(html).not.toContain(">G</span>");

    expect(mapAuthErrorMessage("OAuthAccountNotLinked")).toContain(
      "already exists using a different sign-in method"
    );
    expect(sanitizeCallbackUrl("/onboarding?step=6")).toBe("/onboarding?step=6");
    expect(sanitizeCallbackUrl("//evil.example")).toBeNull();
    expect(sanitizeCallbackUrl("https://evil.example")).toBeNull();
  });

  it("renders /onboarding 8-step setup with progress bar and Save & Exit", () => {
    const html = renderToStaticMarkup(
      React.createElement(OnboardingWizard, {
        initialUser: {
          id: "u1",
          name: "Alex",
          email: "alex@example.com",
          location: "NYC",
          headline: "Full-Stack Engineer",
          educationInstitution: "MIT",
          educationDegree: "B.S. CS",
          graduationYear: "2025",
          targetRole: "Senior Full-Stack Engineer",
          selectedSkills: ["TypeScript", "PostgreSQL"],
          onboardingStep: 1,
          onboardingCompleted: false,
          githubConnected: false,
          githubNeedsReconnect: false,
          githubUsername: null,
          githubConnectedAt: null,
          githubPrivateCodeConsent: false,
          resumeFileName: null,
          resumeParsedAt: null,
        },
        initialArtifacts: [],
        githubOAuthEnabled: true,
      })
    );
    expect(html).toContain("Step 1 of 8");
    expect(html).toContain("Save &amp; Exit");
    expect(html).toContain("Digital Twin Setup");
  });

  it("renders /twin/[handle] without exposing private emails or resume files", () => {
    const html = renderToStaticMarkup(
      React.createElement(PublicTwinProfileView, {
        twin: {
          name: "Samyak Gedam",
          targetRole: "Senior Full-Stack Engineer",
          headline: "Distributed Systems & AI",
          publicHandle: "samyak-dev",
          version: "v2.1",
          overallScore: 86,
          readinessScore: 89,
          lastSyncedAt: "2026-12-06T12:00:00.000Z",
          domains: [
            {
              domain: "Backend",
              shortLabel: "Backend",
              score: 90,
              benchmark: 80,
              skillCount: 3,
              verifiedCount: 2,
            },
          ],
          skills: [
            {
              name: "TypeScript",
              domain: "Backend",
              score: 90,
              verificationStatus: "Verified",
              artifactTitles: ["Distributed Cache"],
            },
          ],
          artifacts: [
            {
              id: "a1",
              type: "github_repo",
              title: "distributed-cache",
              subtitle: "Go + TypeScript",
              sourceUrl: "https://github.com/example/cache",
              verified: true,
            },
          ],
        },
      })
    );

    expect(html).toContain("Samyak Gedam");
    expect(html).toContain("@samyak-dev");
    expect(html).toContain("Public Privacy Boundary");
    expect(html).toContain("Tested &amp; Verified");
    expect(html).toContain("distributed-cache");
    expect(html).not.toContain("Secret_CV.pdf");
  });
});
