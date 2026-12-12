"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import CountUp from "@/components/CountUp";
import { MOTION_DURATION, MOTION_EASE } from "@/lib/motion/tokens";
import { cn } from "@/lib/utils";

export interface ReadinessRingProps {
  value: number;
  max?: number;
  label?: string;
  sublabel?: string;
  size?: number;
  strokeWidth?: number;
  suffix?: string;
  tone?: "champagne" | "sage";
  className?: string;
}

export function ReadinessRing({
  value,
  max = 100,
  label = "Readiness Score",
  sublabel,
  size = 160,
  strokeWidth = 10,
  suffix = "%",
  tone = "champagne",
  className,
}: ReadinessRingProps) {
  const prefersReduced = useReducedMotion();
  const gradientId = useId();
  const clamped = Math.max(0, Math.min(max, Math.round(value)));
  const radius = (size - strokeWidth - 8) / 2;
  const outerTickRadius = radius + strokeWidth / 2 + 3;
  const circumference = 2 * Math.PI * radius;
  const ratio = max > 0 ? clamped / max : 0;
  const dashOffset = circumference * (1 - ratio);

  const strokeStart = tone === "sage" ? "#91A58C" : "#C6B99F";
  const strokeEnd = tone === "sage" ? "#ADC0A8" : "#E1D5BE";

  return (
    <div
      className={cn("relative flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-label={`${label}: ${clamped}${suffix}`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={strokeStart} />
            <stop offset="100%" stopColor={strokeEnd} />
          </linearGradient>
        </defs>

        {/* Subtle outer dial ticks */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={outerTickRadius}
          fill="none"
          stroke="#2E2E2E"
          strokeWidth={1}
          strokeDasharray="1.5 6.5"
        />

        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#242424"
          strokeWidth={strokeWidth}
        />

        {/* Progress Arc */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          initial={
            prefersReduced
              ? { strokeDashoffset: dashOffset }
              : { strokeDashoffset: circumference }
          }
          animate={{ strokeDashoffset: dashOffset }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { duration: MOTION_DURATION.slow * 1.4, ease: MOTION_EASE.editorial }
          }
          strokeLinecap="round"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
        <span
          className={cn(
            "font-display font-semibold tracking-[-0.012em] leading-[1.15] tabular-nums text-[#F5F3EE]",
            size >= 150 ? "text-3xl" : size >= 120 ? "text-2xl" : "text-xl"
          )}
        >
          <CountUp to={clamped} duration={0.75} suffix={suffix} />
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
          {label}
        </span>
        {sublabel && (
          <span className="mt-0.5 text-[10px] text-[#999999]">{sublabel}</span>
        )}
      </div>
    </div>
  );
}
