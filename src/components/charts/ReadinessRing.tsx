"use client";

import CountUp from "@/components/CountUp";

interface ReadinessRingProps {
  value: number;
  max?: number;
  label?: string;
  size?: number;
  strokeWidth?: number;
  suffix?: string;
}

export function ReadinessRing({
  value,
  max = 100,
  label = "Readiness Score",
  size = 160,
  strokeWidth = 10,
  suffix = "%",
}: ReadinessRingProps) {
  const clamped = Math.max(0, Math.min(max, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = max > 0 ? clamped / max : 0;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-label={`${label}: ${clamped}${suffix}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#292929"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#C6B99F"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-3xl font-semibold tracking-tight tabular-nums text-[#F5F3EE]">
          <CountUp to={clamped} duration={0.8} suffix={suffix} />
        </span>
        <span className="mt-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
          {label}
        </span>
      </div>
    </div>
  );
}
