import * as React from "react";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { CAPABL_ICON_TOKENS } from "@/lib/design/tokens";
import { cn } from "@/lib/utils";

export { CapablLoadingScreen } from "@/components/brand/CapablLoadingScreen";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-md bg-[#1D1D1D]",
        className
      )}
      {...props}
    />
  );
}

export function SkeletonCard({
  lines = 3,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <Card
      variant="default"
      padding="lg"
      role="status"
      aria-label="Loading content"
      className={cn("space-y-3", className)}
    >
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-6 w-44" />
      <div className="space-y-2 pt-1">
        {Array.from({ length: lines }).map((_, idx) => (
          <Skeleton
            key={idx}
            className={cn("h-3", idx === lines - 1 ? "w-2/3" : "w-full")}
          />
        ))}
      </div>
    </Card>
  );
}

export function InlineLoading({
  label = "Loading...",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-2 text-xs text-[#999999]",
        className
      )}
    >
      <Loader2
        className="h-3.5 w-3.5 animate-spin text-[#C6B99F]"
        strokeWidth={CAPABL_ICON_TOKENS.strokeWidth}
      />
      <span>{label}</span>
    </div>
  );
}
