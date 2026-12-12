import * as React from "react";
import { cn } from "@/lib/utils";

export interface SubtleMeshBackgroundProps {
  variant?: "dots" | "grid";
  density?: number;
  className?: string;
}

/**
 * Lightweight SVG architectural dot/grid mesh with soft radial edge falloff.
 * Server-compatible (zero canvas loop or scroll overhead).
 */
export function SubtleMeshBackground({
  variant = "dots",
  density = 28,
  className,
}: SubtleMeshBackgroundProps) {
  const patternId = React.useId();

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_at_center,black_38%,transparent_80%)]",
        className
      )}
    >
      <svg
        className="h-full w-full text-[#F5F3EE]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={patternId}
            width={density}
            height={density}
            patternUnits="userSpaceOnUse"
          >
            {variant === "dots" ? (
              <circle
                cx={density / 2}
                cy={density / 2}
                r="1"
                fill="currentColor"
                fillOpacity="0.14"
              />
            ) : (
              <path
                d={`M ${density} 0 L 0 0 0 ${density}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="0.75"
                strokeOpacity="0.06"
              />
            )}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
}
