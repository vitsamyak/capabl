import * as React from "react";
import { cn } from "@/lib/utils";

export interface AmbientGradientBackgroundProps {
  position?: "top" | "center" | "split";
  intensity?: "subtle" | "medium";
  className?: string;
}

/**
 * Pure-CSS server-safe ambient champagne & charcoal radial backdrop.
 * Designed for atmospheric depth without neon saturation or runtime JS overhead.
 */
export function AmbientGradientBackground({
  position = "top",
  intensity = "subtle",
  className,
}: AmbientGradientBackgroundProps) {
  const alpha = intensity === "medium" ? "0.085" : "0.05";

  const backgroundImage =
    position === "center"
      ? `radial-gradient(60% 55% at 50% 50%, rgba(198, 185, 159, ${alpha}) 0%, rgba(11, 11, 11, 0) 72%)`
      : position === "split"
        ? `radial-gradient(50% 60% at 85% 20%, rgba(198, 185, 159, ${alpha}) 0%, rgba(11, 11, 11, 0) 70%), radial-gradient(45% 50% at 15% 85%, rgba(145, 165, 140, 0.035) 0%, rgba(11, 11, 11, 0) 72%)`
        : `radial-gradient(70% 50% at 50% 0%, rgba(198, 185, 159, ${alpha}) 0%, rgba(11, 11, 11, 0) 75%)`;

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <div
        className="h-full w-full"
        style={{ backgroundImage }}
      />
    </div>
  );
}
