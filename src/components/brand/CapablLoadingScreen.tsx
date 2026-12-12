import { CapablLogo } from "@/components/brand/CapablLogo";
import { cn } from "@/lib/utils";

interface CapablLoadingScreenProps {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}

export function CapablLoadingScreen({
  label = "Loading workspace...",
  fullScreen = true,
  className,
}: CapablLoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center px-6 text-center text-[#F5F3EE]",
        fullScreen ? "min-h-screen bg-transparent" : "min-h-[320px] rounded-xl border border-[#292929] bg-[#111111]/60",
        className
      )}
    >
      <div className="relative flex flex-col items-center gap-5">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-xl border border-[#292929] bg-[#141414]">
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-pulse rounded-xl border border-[#C6B99F]/35"
          />
          <CapablLogo variant="icon" size="lg" />
        </div>

        <div className="space-y-1.5">
          <p className="font-display text-sm font-semibold tracking-[0.14em] text-[#F5F3EE]">
            CAPABL
          </p>
          <p className="text-xs text-[#999999]">{label}</p>
        </div>

        <div className="h-0.5 w-32 overflow-hidden rounded-full bg-[#1D1D1D]">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-[#C6B99F]" />
        </div>
      </div>
    </div>
  );
}
