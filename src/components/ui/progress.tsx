import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  tone?: "champagne" | "sage" | "warning" | "danger";
  className?: string;
}

const TONE_CLASSES = {
  champagne: "bg-[#C6B99F]",
  sage: "bg-[#91A58C]",
  warning: "bg-[#C6A56B]",
  danger: "bg-[#C77D75]",
} as const;

export function ProgressBar({
  value,
  tone = "champagne",
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-sm bg-[#292929]",
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-sm transition-all duration-500 ease-out",
          TONE_CLASSES[tone]
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
