"use client";

import * as React from "react";
import { useSyncExternalStore } from "react";
import type { LucideIcon } from "lucide-react";
import { BarChart3 } from "lucide-react";
import { Skeleton } from "@/components/ui/LoadingState";
import { CAPABL_COLORS, CAPABL_ICON_TOKENS } from "@/lib/design/tokens";
import { cn } from "@/lib/utils";

export const CAPABL_CHART_THEME = {
  gridStroke: "#262626",
  axisTick: CAPABL_COLORS.textMuted,
  tooltipBg: CAPABL_COLORS.surface,
  tooltipBorder: CAPABL_COLORS.borderStrong,
  cursorFill: "rgba(198, 185, 159, 0.06)",
  champagne: CAPABL_COLORS.champagne,
  sage: CAPABL_COLORS.success,
  warning: CAPABL_COLORS.warning,
  danger: CAPABL_COLORS.danger,
  benchmarkMuted: "#5E5C56",
  trackMuted: "#242424",
  textPrimary: CAPABL_COLORS.textPrimary,
  textSecondary: CAPABL_COLORS.textSecondary,
} as const;

const emptySubscribe = () => () => {};

/**
 * Hydration-safe check before mounting ResponsiveContainer SVG charts.
 */
export function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export interface ChartTooltipPayloadItem {
  name?: string;
  value?: number | string | null;
  color?: string;
  dataKey?: string | number;
  unit?: string;
}

export interface ChartTooltipProps {
  active?: boolean;
  payload?: ChartTooltipPayloadItem[];
  label?: string | number;
  valueSuffix?: string;
  formatValue?: (value: number | string, item: ChartTooltipPayloadItem) => string;
}

/**
 * Editorial dark Recharts tooltip enforcing CAPABL tokens and tabular alignment.
 */
export function ChartTooltip({
  active,
  payload,
  label,
  valueSuffix = "",
  formatValue,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div
      className="min-w-[148px] rounded-lg border border-[#343434] bg-[#171717]/95 px-3 py-2.5 text-xs shadow-[0_18px_40px_-14px_rgba(0,0,0,0.88)] backdrop-blur-md"
      role="status"
    >
      {label !== undefined && label !== null && String(label).length > 0 && (
        <p className="mb-1.5 border-b border-[#292929] pb-1 font-medium text-[#F5F3EE]">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const rawVal = entry.value;
          const displayVal =
            rawVal === null || rawVal === undefined
              ? "—"
              : formatValue
                ? formatValue(rawVal, entry)
                : `${rawVal}${valueSuffix}`;

          return (
            <div
              key={`${String(entry.dataKey ?? entry.name ?? idx)}`}
              className="flex items-center justify-between gap-4"
            >
              <span className="inline-flex items-center gap-1.5 text-[#999999]">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: entry.color || CAPABL_CHART_THEME.champagne,
                  }}
                />
                <span>{entry.name || "Value"}</span>
              </span>
              <span className="font-mono font-medium tabular-nums text-[#F5F3EE]">
                {displayVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface ChartFrameProps {
  children?: React.ReactNode;
  heightClassName?: string;
  emptyHeightClassName?: string;
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: LucideIcon;
  emptyAction?: React.ReactNode;
  className?: string;
}

/**
 * Shared frame handling hydration skeleton and honest empty states for all charts.
 */
export function ChartFrame({
  children,
  heightClassName = "h-64",
  emptyHeightClassName = "min-h-[124px] py-5",
  isLoading = false,
  isEmpty = false,
  emptyTitle = "No chart data yet",
  emptyDescription = "Complete an activity or upload work to populate this view.",
  emptyIcon: EmptyIcon = BarChart3,
  emptyAction,
  className,
}: ChartFrameProps) {
  const isMounted = useIsMounted();

  if (isEmpty) {
    return (
      <div
        className={cn(
          "flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-[#292929] bg-[#111111]/85 px-5 text-center",
          emptyHeightClassName,
          className
        )}
      >
        <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-lg border border-[#292929] bg-[#171717] text-[#C6B99F]">
          <EmptyIcon
            className="h-4 w-4"
            strokeWidth={CAPABL_ICON_TOKENS.strokeWidth}
          />
        </div>
        <p className="font-display text-sm font-semibold text-[#F5F3EE]">
          {emptyTitle}
        </p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#8E8C86]">
          {emptyDescription}
        </p>
        {emptyAction && <div className="mt-3">{emptyAction}</div>}
      </div>
    );
  }

  if (isLoading || !isMounted) {
    return (
      <div
        role="status"
        aria-label="Loading visualization"
        className={cn(
          "flex w-full flex-col justify-between rounded-lg border border-[#292929] bg-[#111111]/70 p-4",
          heightClassName,
          className
        )}
      >
        <div className="flex items-center justify-between">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-14" />
        </div>
        <div className="flex flex-1 items-end gap-2 pt-4">
          <Skeleton className="h-[42%] flex-1" />
          <Skeleton className="h-[68%] flex-1" />
          <Skeleton className="h-[54%] flex-1" />
          <Skeleton className="h-[82%] flex-1" />
          <Skeleton className="h-[60%] flex-1" />
          <Skeleton className="h-[90%] flex-1" />
        </div>
      </div>
    );
  }

  return <div className={cn("w-full", heightClassName, className)}>{children}</div>;
}
