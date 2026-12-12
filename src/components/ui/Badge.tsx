import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1.5 rounded-md border font-medium whitespace-nowrap select-none",
  {
    variants: {
      variant: {
        neutral: "border-[#292929] bg-[#111111] text-[#999999]",
        champagne: "border-[#C6B99F]/35 bg-[#C6B99F]/10 text-[#C6B99F]",
        verified: "border-[#91A58C]/35 bg-[#91A58C]/10 text-[#91A58C]",
        warning: "border-[#C6A56B]/35 bg-[#C6A56B]/10 text-[#C6A56B]",
        danger: "border-[#C77D75]/35 bg-[#C77D75]/10 text-[#C77D75]",
        code: "border-[#292929] bg-[#111111] font-mono text-[#F5F3EE]",
      },
      size: {
        sm: "px-2 py-0.5 text-[11px] leading-[1.3]",
        md: "px-2.5 py-1 text-xs leading-[1.3]",
      },
    },
    defaultVariants: {
      variant: "neutral",
      size: "sm",
    },
  }
);

const DOT_TONES = {
  neutral: "bg-[#8E8C86]",
  champagne: "bg-[#C6B99F]",
  verified: "bg-[#91A58C]",
  warning: "bg-[#C6A56B]",
  danger: "bg-[#C77D75]",
  code: "bg-[#C6B99F]",
} as const;

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export function Badge({
  className,
  variant = "neutral",
  size = "sm",
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            DOT_TONES[variant ?? "neutral"]
          )}
        />
      )}
      {children}
    </span>
  );
}

export { badgeVariants };
