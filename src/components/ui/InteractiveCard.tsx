"use client";

import * as React from "react";
import SpotlightCard, {
  type SpotlightCardProps,
} from "@/components/SpotlightCard";
import { cn } from "@/lib/utils";

export interface InteractiveCardProps extends SpotlightCardProps {
  padding?: "none" | "sm" | "md" | "lg";
  featured?: boolean;
}

const PADDING_MAP = {
  none: "!p-0",
  sm: "!p-4",
  md: "!p-5",
  lg: "!p-6",
} as const;

/**
 * Tactile interactive card tuned to CAPABL's warm obsidian + champagne palette.
 * Built atop ReactBits `SpotlightCard` with reduced-motion fallback.
 */
export function InteractiveCard({
  padding = "lg",
  featured = false,
  spotlightColor = "#C6B99F",
  intensity = 0.08,
  borderGlow = 0.45,
  spotlightSize = 260,
  className,
  style,
  children,
  ...props
}: InteractiveCardProps) {
  const customVars = {
    "--spotlight-card-surface": "#171717",
    "--spotlight-card-border": featured
      ? "rgba(198, 185, 159, 0.34)"
      : "rgba(41, 41, 41, 0.95)",
    "--spotlight-card-shadow":
      "0 14px 34px -20px rgba(0, 0, 0, 0.82), inset 0 1px 0 rgba(245, 243, 238, 0.055)",
    ...style,
  } as React.CSSProperties;

  return (
    <SpotlightCard
      theme="dark"
      spotlightColor={spotlightColor}
      intensity={intensity}
      borderGlow={borderGlow}
      spotlightSize={spotlightSize}
      style={customVars}
      className={cn(
        "!rounded-xl border transition-colors duration-150",
        featured ? "border-[#C6B99F]/30" : "border-[#292929] hover:border-[#3A3A3A]",
        PADDING_MAP[padding],
        className
      )}
      {...props}
    >
      {children}
    </SpotlightCard>
  );
}
