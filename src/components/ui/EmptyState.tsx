import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { BodyText } from "@/components/ui/Typography";
import { CAPABL_ICON_TOKENS } from "@/lib/design/tokens";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <Card
      variant="default"
      padding={compact ? "sm" : "md"}
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "py-5" : "py-8",
        className
      )}
    >
      {Icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#292929] bg-[#111111] text-[#C6B99F]">
          <Icon className="h-5 w-5" strokeWidth={CAPABL_ICON_TOKENS.strokeWidth} />
        </div>
      )}

      <h3 className="font-display text-[length:var(--type-h4)] font-semibold tracking-[-0.004em] text-[#F5F3EE]">
        {title}
      </h3>
      <BodyText variant="sm" className="mt-1.5 max-w-md text-[#999999]">
        {description}
      </BodyText>

      {(action || secondaryAction) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {action}
          {secondaryAction}
        </div>
      )}
    </Card>
  );
}
