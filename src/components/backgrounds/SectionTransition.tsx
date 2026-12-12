import * as React from "react";
import { cn } from "@/lib/utils";

export interface SectionTransitionProps {
  tone?: "hairline" | "champagne" | "band";
  className?: string;
}

/**
 * Subtle structural divider & ambient seam between editorial sections.
 */
export function SectionTransition({
  tone = "champagne",
  className,
}: SectionTransitionProps) {
  if (tone === "band") {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "relative h-12 w-full overflow-hidden border-y border-[#292929] bg-gradient-to-b from-[#0E0E0E] via-[#121212] to-[#0B0B0B]",
          className
        )}
      >
        <div className="mx-auto h-px max-w-4xl bg-gradient-to-r from-transparent via-[#C6B99F]/35 to-transparent" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn("relative w-full border-t border-[#292929]", className)}
    >
      {tone === "champagne" && (
        <div className="pointer-events-none mx-auto -mt-px h-px max-w-3xl bg-gradient-to-r from-transparent via-[#C6B99F]/45 to-transparent" />
      )}
    </div>
  );
}
