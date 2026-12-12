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

import { ChartFrame } from "@/components/charts/ChartPrimitives";
import { TopicPerformanceBars } from "@/components/charts/AnalyticsCharts";
import { SkillRadarChart } from "@/components/charts/SkillRadarChart";
import { EmptyState } from "@/components/ui/EmptyState";
import { CAPABL_SPACING } from "@/lib/design/tokens";

const ROOT = process.cwd();

function readSrc(relPath: string): string {
  return readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("CAPABL Global Layout Density & Whitespace Optimization", () => {
  it("exports consistent CAPABL_SPACING tokens from 8px to 32px", () => {
    expect(CAPABL_SPACING.tight).toBe("0.5rem");
    expect(CAPABL_SPACING.related).toBe("0.75rem");
    expect(CAPABL_SPACING.standard).toBe("1rem");
    expect(CAPABL_SPACING.cardPaddingDefault).toBe("1.25rem");
    expect(CAPABL_SPACING.sectionGap).toBe("1.5rem");
    expect(CAPABL_SPACING.pageGap).toBe("2rem");
  });

  it("renders compact empty chart wells without reserving oversized h-64/h-72 blocks", () => {
    const emptyHtml = renderToStaticMarkup(
      React.createElement(ChartFrame, {
        heightClassName: "h-72",
        isEmpty: true,
        emptyTitle: "No chart data yet",
      })
    );
    expect(emptyHtml).toContain("min-h-[124px]");
    expect(emptyHtml).not.toContain("h-72");

    const loadedHtml = renderToStaticMarkup(
      React.createElement(
        ChartFrame,
        {
          heightClassName: "h-72",
          isEmpty: false,
        },
        React.createElement("div", null, "chart")
      )
    );
    expect(loadedHtml).toContain("h-72");
  });

  it("adapts TopicPerformanceBars height dynamically to topic count and guides 0% attempted topics", () => {
    const oneTopicHtml = renderToStaticMarkup(
      React.createElement(TopicPerformanceBars, {
        topics: [
          {
            topicSlug: "hashing",
            topicName: "Hashing",
            attemptedCount: 1,
            solvedCount: 0,
            submissionCount: 1,
            averagePassRate: 0,
            proficiencyScore: 0,
            sufficientEvidence: false,
            isWeakTopic: false,
          },
        ],
      })
    );
    expect(oneTopicHtml).toContain("h-28");
    expect(oneTopicHtml).not.toContain("h-64");
    expect(oneTopicHtml).toContain("without a full pass yet");

    const sevenTopicsHtml = renderToStaticMarkup(
      React.createElement(TopicPerformanceBars, {
        topics: Array.from({ length: 7 }, (_, idx) => ({
          topicSlug: `topic-${idx}`,
          topicName: `Topic ${idx}`,
          attemptedCount: 2,
          solvedCount: 1,
          submissionCount: 2,
          averagePassRate: 65,
          proficiencyScore: 65,
          sufficientEvidence: true,
          isWeakTopic: false,
        })),
      })
    );
    expect(sevenTopicsHtml).toContain("h-64");
  });

  it("renders compact EmptyState and balanced SkillRadarChart without vertical stretch", () => {
    const emptyCard = renderToStaticMarkup(
      React.createElement(EmptyState, {
        compact: true,
        title: "No activity",
        description: "Try an assessment.",
      })
    );
    expect(emptyCard).toContain("py-5");

    const radarHtml = renderToStaticMarkup(
      React.createElement(SkillRadarChart, {
        domains: [
          {
            domain: "Frontend",
            shortLabel: "Frontend",
            score: 0,
            benchmark: 80,
            skillCount: 0,
            verifiedCount: 0,
          },
        ],
        growthSeries: [],
        ownerLabel: "Judge User",
      })
    );
    expect(radarHtml).toContain("min-h-[124px]");
    expect(radarHtml).toContain("md:col-span-7");
    expect(radarHtml).toContain("md:col-span-5");
  });

  it("enforces items-start on uneven multi-column workspace grids so cards match content height", () => {
    const gridChecks: Array<[string, RegExp]> = [
      ["src/components/dashboard/DashboardOverview.tsx", /grid-cols-1 items-start gap-5 lg:grid-cols-12/],
      ["src/components/twin/DigitalTwinProfileView.tsx", /grid-cols-1 items-start gap-3 md:grid-cols-2/],
      ["src/components/twin/DigitalTwinProfileView.tsx", /grid-cols-1 items-start gap-5 lg:grid-cols-12/],
      ["src/components/twin/PublicTwinProfileView.tsx", /grid-cols-1 items-start gap-5 md:grid-cols-2/],
      ["src/components/analytics/CareerAnalyticsView.tsx", /grid-cols-1 items-start gap-5 lg:grid-cols-12/],
      ["src/components/roadmap/CareerRoadmapView.tsx", /grid-cols-1 items-start gap-5 lg:grid-cols-12/],
      ["src/components/assessments/AssessmentsHub.tsx", /grid-cols-1 items-start gap-5 lg:grid-cols-12/],
      ["src/components/interview/InterviewWorkspace.tsx", /grid-cols-1 items-start gap-5 lg:grid-cols-12/],
      ["src/components/settings/SettingsView.tsx", /grid-cols-1 items-start gap-5 lg:grid-cols-12/],
      ["src/components/settings/SettingsView.tsx", /grid-cols-1 items-start gap-5 lg:grid-cols-2/],
      ["src/components/arena/CodingArenaDiscovery.tsx", /grid-cols-1 items-start gap-4 lg:grid-cols-2/],
      ["src/components/onboarding/OnboardingWizard.tsx", /grid-cols-1 items-start gap-5 lg:grid-cols-12/],
    ];

    for (const [file, pattern] of gridChecks) {
      expect(readSrc(file)).toMatch(pattern);
    }
  });
});
