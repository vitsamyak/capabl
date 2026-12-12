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
  usePathname: () => "/arena",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next-auth/react", () => ({
  signIn: vi.fn(),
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
            variants: _variants,
            initial: _initial,
            animate: _animate,
            exit: _exit,
            transition: _transition,
            whileHover: _whileHover,
            whileTap: _whileTap,
            ...props
          }: {
            children?: React.ReactNode;
            [key: string]: unknown;
          }) => {
            void _layoutId;
            void _variants;
            void _initial;
            void _animate;
            void _exit;
            void _transition;
            void _whileHover;
            void _whileTap;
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

import {
  AiStatusBadge,
  WorkspacePanelHeader,
} from "@/components/ui/WorkspaceInteractions";
import { AssessmentsHub } from "@/components/assessments/AssessmentsHub";
import { CodingArenaWorkspace } from "@/components/arena/CodingArenaWorkspace";
import { InterviewWorkspace } from "@/components/interview/InterviewWorkspace";
import { SettingsView } from "@/components/settings/SettingsView";

describe("Redesign Phase 4 — Interactive Practice & AI Suites", () => {
  it("renders WorkspaceInteractions primitives with honest AI availability attribution", () => {
    const activeBadge = renderToStaticMarkup(
      React.createElement(AiStatusBadge, {
        status: "completed",
        provider: "gemini",
        model: "gemini-2.5-flash",
      })
    );
    expect(activeBadge).toContain("AI Review (gemini-2.5-flash)");

    const unavailableBadge = renderToStaticMarkup(
      React.createElement(AiStatusBadge, {
        status: "unavailable",
        provider: "none",
      })
    );
    expect(unavailableBadge).toContain("AI Review Unavailable");

    const headerHtml = renderToStaticMarkup(
      React.createElement(WorkspacePanelHeader, {
        title: "Test Cases",
        subtitle: "Hidden cases stay masked",
      })
    );
    expect(headerHtml).toContain("Test Cases");
    expect(headerHtml).toContain("Hidden cases stay masked");
  });

  it("renders CodingArenaWorkspace with mobile switcher, editor controls, and masked hidden cases", () => {
    const html = renderToStaticMarkup(
      React.createElement(CodingArenaWorkspace, {
        dsaProblem: {
          id: "p_1",
          slug: "two-sum-hash",
          title: "Two Sum Index Lookup",
          description: "Return indices of two numbers that add up to target.",
          difficulty: "Easy",
          topics: [{ topicSlug: "arrays-hashing", topicName: "Arrays & Hashing" }],
          constraintsText: "2 <= n <= 10^4",
          inputFormat: "Array nums and integer target",
          outputFormat: "Index pair",
          examples: [{ input: "[2,7,11,15], 9", output: "[0,1]" }],
          sampleTestCases: [
            { id: "s1", name: "Sample Case 1", fnName: "twoSum", args: [[2, 7], 9], expected: [0, 1] },
          ],
          hiddenCaseCount: 6,
          harnessType: "function",
          starterCode: { typescript: "export function twoSum() { return []; }" },
          supportedLanguages: ["typescript", "javascript"],
          sourcePlatform: "exercism",
          originalUrl: "https://exercism.org",
          externalRating: null,
          acceptanceRate: 78,
          timeComplexity: "O(n)",
          spaceComplexity: "O(n)",
          estimatedMinutes: 15,
          isRunnable: true,
          metadataOnly: false,
          source: {
            key: "exercism",
            name: "Exercism",
            licenseName: "MIT",
            licenseUrl: null,
            attributionText: "MIT Open Content",
          },
        },
        initialDsaSubmissions: [],
        relatedRecommendations: [],
        remoteSandboxEnabled: false,
      })
    );

    expect(html).toContain("Two Sum Index Lookup");
    expect(html).toContain("Editor settings");
    expect(html).toContain("Keyboard shortcuts");
    expect(html).toContain("+6 hidden test cases will run when you submit.");
    expect(html).toContain("Test Output");
    expect(html).toContain("Run Sample Tests");
    expect(html).toContain("Submit &amp; Save Score");
  });

  it("renders AssessmentsHub with coding challenges, guided 3-section workplace response, and submissions table", () => {
    const html = renderToStaticMarkup(
      React.createElement(AssessmentsHub, {
        challenges: [
          {
            id: "ch1",
            slug: "rate-limiter",
            title: "Token Bucket Rate Limiter",
            kind: "coding",
            difficulty: "Medium",
            prompt: "Implement sliding rate limiting.",
            constraints: { domain: "Backend", estimatedMinutes: 25 },
          },
          {
            id: "wp1",
            slug: "db-hot-partition",
            title: "Hot Partition Database Outage",
            kind: "workplace",
            difficulty: "Hard",
            prompt: "Diagnose write amplification on primary PostgreSQL.",
            constraints: {
              stakeholder: "Principal Engineer",
              estimatedMinutes: 25,
              contextBullets: ["99% CPU on shard 1"],
              rubricCriteria: [
                { name: "Root Cause", weight: 50, guidance: "Pinpoint hot tenant key" },
                { name: "Rollout Safety", weight: 50, guidance: "Dual-write & canary" },
              ],
            },
          },
        ],
        initialSubmissions: [],
      })
    );

    expect(html).toContain("Skill Assessments");
    expect(html).toContain("Token Bucket Rate Limiter");
    expect(html).toContain("Hot Partition Database Outage");
    expect(html).toContain("0 / 3 sections ready");
    expect(html).toContain("Weighted Grading Rubric");
    expect(html).toContain("Review &amp; Submit");
  });

  it("renders InterviewWorkspace with Setup, 5-turn Aria loop, and graded Scorecard", () => {
    const html = renderToStaticMarkup(
      React.createElement(InterviewWorkspace, {
        defaultTargetRole: "Staff Backend Engineer",
        initialSessions: [
          {
            id: "int_1",
            targetRole: "Staff Backend Engineer",
            difficulty: "Hard",
            durationMinutes: 30,
            category: "System Design",
            status: "completed",
            overallScore: 84,
            technicalAccuracy: 86,
            communicationScore: 82,
            problemSolvingScore: 85,
            clarityScore: 81,
            accuracyScore: 84,
            provider: "gemini",
            model: "gemini-2.5-flash",
            strengths: ["Clear sharding strategy"],
            improvements: ["Expand backpressure formulas"],
            recommendedSteps: "Practice queueing problems in Coding Arena.",
            createdAt: "2026-12-06T14:00:00.000Z",
            updatedAt: "2026-12-06T14:20:00.000Z",
            turns: [
              {
                id: "t1",
                sessionId: "int_1",
                speaker: "aria",
                content: "Design a multi-region distributed rate limiter.",
                focusArea: "Consistency & Sharding",
                createdAt: "2026-12-06T14:00:00.000Z",
              },
            ],
          },
        ],
      })
    );

    expect(html).toContain("AI Interview Practice");
    expect(html).toContain("Aria · AI Interviewer");
    expect(html).toContain("Clear sharding strategy");
    expect(html).toContain("Expand backpressure formulas");
    expect(html).toContain("86/100");
    expect(html).toContain("Generated by Capabl AI Interviewer");
  });

  it("renders SettingsView sections cleanly while protecting Judge Demo locked controls and hiding secrets", () => {
    const html = renderToStaticMarkup(
      React.createElement(SettingsView, {
        githubOAuthEnabled: true,
        initialUser: {
          id: "u_settings",
          name: "Elena Vance",
          email: "elena@capabl.ai",
          image: null,
          targetRole: "Staff Backend Engineer",
          bio: "Distributed systems lead",
          publicHandle: "elena-vance",
          isPublic: true,
          twoFactorEnabled: false,
          notifyAssessments: true,
          notifyTwinUpdates: true,
          notifyRecruiters: false,
          accentColor: "#C6B99F",
          githubConnected: true,
          githubUsername: "elenavance",
          githubPrivateCodeConsent: false,
          resumeFileName: "elena-cv.pdf",
          isDemo: true,
        },
      })
    );

    expect(html).toContain("Personal Profile");
    expect(html).toContain("Account &amp; Security");
    expect(html).toContain("Connected GitHub Account");
    expect(html).toContain("@elenavance");
    expect(html).toContain("Private Judge Demo Workspace");
    expect(html).toContain("Reset Demo");
    expect(html).toContain("Export Analytics JSON");
    expect(html).not.toContain("passwordHash");
  });
});
