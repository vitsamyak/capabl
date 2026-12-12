"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ServiceStatusAlertProps {
  variant: "error" | "unavailable" | "warning" | "info" | "success" | "loading";
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  actionHref?: string;
  actionLabel?: string;
  className?: string;
}

const VARIANT_STYLES: Record<
  ServiceStatusAlertProps["variant"],
  string
> = {
  error: "border-[#C77D75]/45 bg-[#C77D75]/10 text-[#F5F3EE]",
  unavailable: "border-[#C6A56B]/45 bg-[#C6A56B]/10 text-[#F5F3EE]",
  warning: "border-[#C6A56B]/45 bg-[#C6A56B]/10 text-[#F5F3EE]",
  info: "border-[#292929] bg-[#1D1D1D] text-[#F5F3EE]",
  success: "border-[#91A58C]/45 bg-[#91A58C]/10 text-[#F5F3EE]",
  loading: "border-[#C6B99F]/35 bg-[#C6B99F]/10 text-[#F5F3EE]",
};

export function ServiceStatusAlert({
  variant,
  title,
  message,
  onRetry,
  retryLabel = "Try Again",
  actionHref,
  actionLabel,
  className,
}: ServiceStatusAlertProps) {
  const Icon =
    variant === "error"
      ? XCircle
      : variant === "unavailable" || variant === "warning"
        ? AlertTriangle
        : variant === "success"
          ? CheckCircle2
          : variant === "loading"
            ? Loader2
            : Info;

  const iconTone =
    variant === "error"
      ? "text-[#C77D75]"
      : variant === "unavailable" || variant === "warning"
        ? "text-[#C6A56B]"
        : variant === "success"
          ? "text-[#91A58C]"
          : "text-[#C6B99F]";

  return (
    <div
      role={variant === "error" || variant === "unavailable" ? "alert" : "status"}
      className={cn(
        "flex flex-wrap items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs",
        VARIANT_STYLES[variant],
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <Icon
          className={cn(
            "mt-0.5 h-4 w-4 shrink-0",
            iconTone,
            variant === "loading" && "animate-spin"
          )}
          strokeWidth={1.6}
        />
        <div className="min-w-0 space-y-0.5">
          {title && (
            <p className="font-medium text-[#F5F3EE]">{title}</p>
          )}
          <p className="leading-relaxed text-[#D7D2C8]">{message}</p>
        </div>
      </div>

      {(onRetry || (actionHref && actionLabel)) && (
        <div className="flex shrink-0 items-center gap-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#292929] bg-[#171717] px-2.5 py-1.5 text-[11px] font-medium text-[#F5F3EE] hover:border-[#C6B99F]/50 hover:text-[#C6B99F]"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
              <span>{retryLabel}</span>
            </button>
          )}
          {actionHref && actionLabel && (
            <Link
              href={actionHref}
              className="inline-flex items-center rounded-md border border-[#C6B99F]/40 bg-[#C6B99F]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#C6B99F] hover:bg-[#C6B99F]/25"
            >
              {actionLabel}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
