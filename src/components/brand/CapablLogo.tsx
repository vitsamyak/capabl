import * as React from "react";
import { cn } from "@/lib/utils";

export type CapablLogoVariant =
  | "primary"
  | "icon"
  | "monochrome"
  | "favicon"
  | "compact";

export type CapablLogoTone = "brand" | "monochrome";
export type CapablLogoSurface = "dark" | "light";
export type CapablLogoSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_MAP: Record<
  CapablLogoSize,
  {
    mark: number;
    wordmarkClass: string;
    subtitleClass: string;
    taglineClass: string;
    gapClass: string;
  }
> = {
  xs: {
    mark: 20,
    wordmarkClass: "text-sm font-semibold tracking-tight",
    subtitleClass: "text-[9px] tracking-[0.08em]",
    taglineClass: "text-[10px]",
    gapClass: "gap-2",
  },
  sm: {
    mark: 26,
    wordmarkClass: "text-base font-semibold tracking-tight",
    subtitleClass: "text-[10px] tracking-[0.08em]",
    taglineClass: "text-[11px]",
    gapClass: "gap-2",
  },
  md: {
    mark: 32,
    wordmarkClass: "text-lg font-semibold tracking-tight",
    subtitleClass: "text-[10px] tracking-[0.08em]",
    taglineClass: "text-xs",
    gapClass: "gap-2.5",
  },
  lg: {
    mark: 40,
    wordmarkClass: "text-xl font-semibold tracking-tight",
    subtitleClass: "text-[11px] tracking-[0.08em]",
    taglineClass: "text-xs",
    gapClass: "gap-3",
  },
  xl: {
    mark: 56,
    wordmarkClass: "text-2xl font-semibold tracking-tight",
    subtitleClass: "text-xs tracking-[0.1em]",
    taglineClass: "text-sm",
    gapClass: "gap-3.5",
  },
};

export interface CapablMarkProps {
  /** Pixel size or preset key for the geometric symbol. */
  size?: number | CapablLogoSize;
  /** "brand" uses champagne #C6B99F + off-white/charcoal; "monochrome" uses currentColor. */
  tone?: CapablLogoTone;
  /** Target background surface so contrast stays sharp on both dark and light surfaces. */
  surface?: CapablLogoSurface;
  /** Renders heavier geometry tuned for 16x16 / 32x32 favicons and tiny slots. */
  favicon?: boolean;
  /** Accessible label for standalone icon usage. */
  label?: string;
  /** Set true when accompanied by visible adjacent CAPABL text. */
  decorative?: boolean;
  className?: string;
}

/**
 * Custom geometric CAPABL emblem:
 * - Outer architectural C arc representing unified capability
 * - Inner twin reflection arc representing the Professional Digital Twin
 * - Three ascending connected nodes symbolizing skills, synthesis, and verified proof
 */
export function CapablMark({
  size = "md",
  tone = "brand",
  surface = "dark",
  favicon = false,
  label = "CAPABL logo",
  decorative = false,
  className,
}: CapablMarkProps) {
  const px = typeof size === "number" ? size : SIZE_MAP[size].mark;

  const isMonochrome = tone === "monochrome";
  const primaryColor = isMonochrome
    ? "currentColor"
    : surface === "dark"
      ? "#F5F3EE"
      : "#141414";
  const accentColor = isMonochrome
    ? "currentColor"
    : surface === "dark"
      ? "#C6B99F"
      : "#9A8866";

  const outerStroke = favicon ? 2.85 : 2.4;
  const twinStroke = favicon ? 1.9 : 1.6;
  const linkStroke = favicon ? 1.65 : 1.4;
  const nodeBaseRadius = favicon ? 1.65 : 1.4;
  const nodeMidRadius = favicon ? 1.95 : 1.7;
  const nodeApexRadius = favicon ? 2.55 : 2.2;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
      shapeRendering="geometricPrecision"
      className={cn("shrink-0 select-none", className)}
    >
      {/* Outer C arc: primary capability container */}
      <path
        d="M 22.9 8.6 A 10.5 10.5 0 1 0 22.9 23.4"
        stroke={primaryColor}
        strokeWidth={outerStroke}
        strokeLinecap="round"
      />

      {/* Inner Digital Twin echo arc */}
      <path
        d="M 19.8 11.5 A 6.2 6.2 0 1 0 19.8 20.5"
        stroke={accentColor}
        strokeWidth={twinStroke}
        strokeLinecap="round"
        opacity={isMonochrome ? 0.65 : 0.9}
      />

      {/* Continuous growth & evidence vector connecting nodes */}
      <path
        d="M 12.5 19.2 L 16.5 15.6 L 24.6 12.8"
        stroke={accentColor}
        strokeWidth={linkStroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={isMonochrome ? 0.85 : 0.95}
      />

      {/* Skill baseline node */}
      <circle cx="12.5" cy="19.2" r={nodeBaseRadius} fill={primaryColor} />

      {/* Digital Twin synthesis hub node */}
      <circle cx="16.5" cy="15.6" r={nodeMidRadius} fill={accentColor} />

      {/* Verified proof apex node */}
      <circle cx="24.6" cy="12.8" r={nodeApexRadius} fill={accentColor} />
    </svg>
  );
}

export interface CapablLogoProps {
  /**
   * - primary: full symbol + CAPABL wordmark (+ optional subtitle/tagline)
   * - icon: standalone symbol
   * - monochrome: single-color symbol + wordmark inheriting parent text color
   * - favicon: bolded small-size emblem
   * - compact: tight navbar-ready symbol + wordmark
   */
  variant?: CapablLogoVariant;
  size?: CapablLogoSize;
  surface?: CapablLogoSurface;
  subtitle?: string;
  showTagline?: boolean;
  label?: string;
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
}

export function CapablLogo({
  variant = "primary",
  size,
  surface = "dark",
  subtitle,
  showTagline = false,
  label = "CAPABL — Turn Potential Into Proof.",
  className,
  markClassName,
  wordmarkClassName,
}: CapablLogoProps) {
  const resolvedSize: CapablLogoSize =
    size ??
    (variant === "compact"
      ? "sm"
      : variant === "favicon"
        ? "xs"
        : "md");

  const scale = SIZE_MAP[resolvedSize];
  const isMonochrome = variant === "monochrome";
  const isIconOnly = variant === "icon" || variant === "favicon";

  const wordmarkColor = isMonochrome
    ? "text-current"
    : surface === "dark"
      ? "text-[#F5F3EE]"
      : "text-[#141414]";

  const secondaryColor = isMonochrome
    ? "text-current opacity-70"
    : surface === "dark"
      ? "text-[#8E8C86]"
      : "text-[#5C5852]";

  const taglineColor = isMonochrome
    ? "text-current opacity-80"
    : surface === "dark"
      ? "text-[#C6B99F]"
      : "text-[#7A6A4B]";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap select-none",
        scale.gapClass,
        className
      )}
    >
      <CapablMark
        size={resolvedSize}
        tone={isMonochrome ? "monochrome" : "brand"}
        surface={surface}
        favicon={variant === "favicon"}
        label={label}
        decorative={!isIconOnly}
        className={markClassName}
      />

      {!isIconOnly && (
        <span className="flex flex-col">
          <span
            className={cn(
              "font-display leading-none",
              scale.wordmarkClass,
              wordmarkColor,
              wordmarkClassName
            )}
          >
            CAPABL
          </span>

          {subtitle && variant !== "compact" && (
            <span
              className={cn(
                "mt-1 font-medium uppercase leading-none",
                scale.subtitleClass,
                secondaryColor
              )}
            >
              {subtitle}
            </span>
          )}

          {showTagline && variant !== "compact" && (
            <span
              className={cn(
                "mt-1 font-medium leading-none",
                scale.taglineClass,
                taglineColor
              )}
            >
              Turn Potential Into Proof.
            </span>
          )}
        </span>
      )}
    </span>
  );
}
