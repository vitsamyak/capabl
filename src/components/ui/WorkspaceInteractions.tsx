"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { CAPABL_ICON_TOKENS } from "@/lib/design/tokens";
import { cn } from "@/lib/utils";

export interface ConfirmActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "destructive" | "warning";
  busy?: boolean;
  busyLabel?: string;
  onConfirm: () => void | Promise<void>;
  children?: React.ReactNode;
}

/**
 * Accessible confirmation modal built on CAPABL's `@base-ui/react` Dialog primitive.
 */
export function ConfirmActionDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  busy = false,
  busyLabel = "Working...",
  onConfirm,
  children,
}: ConfirmActionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            {tone !== "default" && (
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border",
                  tone === "destructive"
                    ? "border-[#C77D75]/40 bg-[#C77D75]/10 text-[#C77D75]"
                    : "border-[#C6A56B]/40 bg-[#C6A56B]/10 text-[#C6A56B]"
                )}
              >
                <AlertTriangle
                  className="h-4 w-4"
                  strokeWidth={CAPABL_ICON_TOKENS.strokeWidth}
                />
              </span>
            )}
            <DialogTitle>{title}</DialogTitle>
          </div>
          <DialogDescription className="pt-1">{description}</DialogDescription>
        </DialogHeader>

        {children && <div className="mt-4">{children}</div>}

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={tone === "destructive" ? "destructive" : "default"}
            size="sm"
            disabled={busy}
            onClick={() => void onConfirm()}
          >
            {busy ? busyLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export interface AiStatusBadgeProps {
  status?: string | null;
  provider?: string | null;
  model?: string | null;
  className?: string;
}

/**
 * Honest AI evaluation attribution chip distinguishing active Gemini reviews from unavailable fallbacks.
 */
export function AiStatusBadge({
  status,
  provider,
  model,
  className,
}: AiStatusBadgeProps) {
  if (status === "unavailable" || provider === "none") {
    return (
      <Badge variant="warning" dot className={className}>
        AI Review Unavailable
      </Badge>
    );
  }

  if (provider === "gemini" || status === "completed") {
    return (
      <Badge variant="champagne" className={className}>
        <Sparkles className="h-3 w-3" strokeWidth={1.6} />
        <span>AI Review ({model || "Gemini"})</span>
      </Badge>
    );
  }

  return null;
}

export interface WorkspacePanelHeaderProps {
  icon?: LucideIcon;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Shared top rail for workspace panes enforcing typographic & border parity.
 */
export function WorkspacePanelHeader({
  icon: Icon,
  title,
  subtitle,
  actions,
  className,
}: WorkspacePanelHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-b border-[#292929] bg-[#111111] px-4 py-3",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {Icon && (
          <Icon
            className="h-4 w-4 shrink-0 text-[#C6B99F]"
            strokeWidth={CAPABL_ICON_TOKENS.strokeWidth}
          />
        )}
        <div className="min-w-0">
          <h2 className="truncate font-display text-sm font-semibold text-[#F5F3EE]">
            {title}
          </h2>
          {subtitle && (
            <p className="truncate text-[11px] text-[#8E8C86]">{subtitle}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
