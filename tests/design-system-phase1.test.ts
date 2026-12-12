import React from "react";
import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { Terminal, Sparkles } from "lucide-react";
import { describe, expect, it } from "vitest";
import { AmbientGradientBackground } from "@/components/backgrounds/AmbientGradientBackground";
import { SectionTransition } from "@/components/backgrounds/SectionTransition";
import { SubtleMeshBackground } from "@/components/backgrounds/SubtleMeshBackground";
import { BrandIcon, SUPPORTED_BRAND_ICONS } from "@/components/brand/BrandIcons";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppIcon } from "@/components/ui/Icon";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { InlineLoading, SkeletonCard } from "@/components/ui/LoadingState";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/Tooltip";
import {
  BodyText,
  CodeText,
  DisplayTitle,
  EyebrowLabel,
  MetricValue,
  PageTitle,
  SectionTitle,
} from "@/components/ui/Typography";
import { CAPABL_COLORS, CAPABL_ICON_TOKENS } from "@/lib/design/tokens";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion/tokens";
import { fadeSlideUp, staggerContainer } from "@/lib/motion/variants";

function relativeLuminance(hex: string) {
  const parts = hex.match(/\w\w/g);
  if (!parts) return 0;
  const [r, g, b] = parts
    .map((x) => parseInt(x, 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe("Redesign Phase 1 — Design System Foundation", () => {
  it("enforces WCAG 2.1 AA contrast (>= 4.5:1) across all foreground and surface tokens", () => {
    const surfaces = [
      CAPABL_COLORS.canvas,
      CAPABL_COLORS.sidebar,
      CAPABL_COLORS.surface,
      CAPABL_COLORS.surfaceElevated,
    ];
    const inks = [
      CAPABL_COLORS.textPrimary,
      CAPABL_COLORS.textSecondary,
      CAPABL_COLORS.textMuted,
      CAPABL_COLORS.champagne,
      CAPABL_COLORS.success,
      CAPABL_COLORS.warning,
      CAPABL_COLORS.danger,
    ];

    for (const bg of surfaces) {
      for (const fg of inks) {
        expect(
          contrastRatio(fg, bg),
          `Contrast ${fg} on ${bg} should meet WCAG AA 4.5:1`
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("renders typography system primitives cleanly with editorial display & mono classes", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        "div",
        null,
        React.createElement(DisplayTitle, null, "Turn Potential Into Proof."),
        React.createElement(PageTitle, null, "Workspace Overview"),
        React.createElement(SectionTitle, null, "Evidence Ledger"),
        React.createElement(EyebrowLabel, null, "Verification"),
        React.createElement(BodyText, { variant: "prose" }, "Clear prose hierarchy."),
        React.createElement(MetricValue, null, "94%"),
        React.createElement(CodeText, null, "O(n log n)"),
        React.createElement(SectionHeading, {
          eyebrow: "Section",
          title: "Consistent Header",
          description: "Standardized spacing and typography.",
          size: "page",
        })
      )
    );

    expect(html).toContain("font-display");
    expect(html).toContain("font-mono");
    expect(html).toContain("tabular-nums");
    expect(html).toContain("Turn Potential Into Proof.");
    expect(html).toContain("Consistent Header");
  });

  it("renders Card, InteractiveCard, Button, Badge, EmptyState, LoadingState, Tooltip, and Dialog", () => {
    const html = renderToStaticMarkup(
      React.createElement(
        MotionProvider,
        null,
        React.createElement(
          Card,
          { variant: "featured" },
          React.createElement(
            CardHeader,
            null,
            React.createElement(CardTitle, null, "Featured Surface"),
            React.createElement(CardDescription, null, "Layered charcoal rim")
          )
        ),
        React.createElement(InteractiveCard, null, "Spotlight content"),
        React.createElement(Button, { variant: "champagne-outline" }, "Action"),
        React.createElement(Badge, { variant: "verified", dot: true }, "Verified"),
        React.createElement(EmptyState, {
          icon: Terminal,
          title: "No attempts yet",
          description: "Run your first coding challenge.",
        }),
        React.createElement(SkeletonCard, { lines: 2 }),
        React.createElement(InlineLoading, { label: "Syncing..." }),
        React.createElement(
          TooltipProvider,
          null,
          React.createElement(
            Tooltip,
            null,
            React.createElement(TooltipTrigger, null, "Hover"),
            React.createElement(TooltipContent, null, "Helpful hint")
          )
        ),
        React.createElement(
          Dialog,
          null,
          React.createElement(
            DialogContent,
            null,
            React.createElement(DialogTitle, null, "Confirm"),
            React.createElement(DialogDescription, null, "Dialog details")
          )
        )
      )
    );

    expect(html).toContain("Featured Surface");
    expect(html).toContain("Spotlight content");
    expect(html).toContain("Verified");
    expect(html).toContain("No attempts yet");
    expect(html).toContain("Syncing...");
  });

  it("renders pure-CSS/SVG Background System and standardized Lucide + Simple Icons BrandIcons", () => {
    const bgHtml = renderToStaticMarkup(
      React.createElement(
        "div",
        null,
        React.createElement(AmbientGradientBackground, { position: "split" }),
        React.createElement(SubtleMeshBackground, { variant: "dots" }),
        React.createElement(SectionTransition, { tone: "champagne" }),
        React.createElement(AppIcon, { icon: Sparkles, size: "md" })
      )
    );

    expect(bgHtml).toContain("radial-gradient");
    expect(bgHtml).toContain("<pattern");
    expect(bgHtml).toContain(`stroke-width="${CAPABL_ICON_TOKENS.strokeWidth}"`);

    expect(SUPPORTED_BRAND_ICONS.length).toBeGreaterThanOrEqual(12);
    for (const name of SUPPORTED_BRAND_ICONS) {
      const iconHtml = renderToStaticMarkup(
        React.createElement(BrandIcon, { name, tone: "champagne", decorative: false })
      );
      expect(iconHtml).toContain("<svg");
      expect(iconHtml).toContain('viewBox="0 0 24 24"');
      expect(iconHtml).toContain("<path");
    }
  });

  it("enforces global reduced-motion config, unified motion tokens, and updated layout/CSS", () => {
    expect(MOTION_EASE.editorial).toEqual([0.22, 1, 0.36, 1]);
    expect(MOTION_DURATION.normal).toBeLessThan(0.5);
    expect(fadeSlideUp.visible).toBeDefined();
    expect(staggerContainer.visible).toBeDefined();

    const globals = readFileSync(
      path.join(process.cwd(), "src", "app", "globals.css"),
      "utf8"
    );
    expect(globals).toContain("--color-text-muted: #8e8c86");
    expect(globals).toContain("@media (prefers-reduced-motion: reduce)");
    expect(globals).toContain(".capabl-surface-card");

    const layout = readFileSync(
      path.join(process.cwd(), "src", "app", "layout.tsx"),
      "utf8"
    );
    expect(layout).toContain("MotionProvider");
    expect(layout).toContain('"800"');
    expect(layout).toContain('"700"');
  });
});
