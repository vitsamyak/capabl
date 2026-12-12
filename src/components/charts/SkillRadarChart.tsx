"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Radar as RadarIcon, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CAPABL_CHART_THEME,
  ChartFrame,
  ChartTooltip,
} from "@/components/charts/ChartPrimitives";
import { Badge } from "@/components/ui/Badge";
import { MOTION_SPRING } from "@/lib/motion/tokens";
import type { DomainMetric, GrowthPoint } from "@/lib/twin/engine";
import { cn } from "@/lib/utils";

interface SkillRadarChartProps {
  domains: DomainMetric[];
  growthSeries: GrowthPoint[];
  ownerLabel?: string;
}

export function SkillRadarChart({
  domains,
  growthSeries,
  ownerLabel = "Twin",
}: SkillRadarChartProps) {
  const [view, setView] = useState<"radar" | "growth">("radar");
  const [selectedDomain, setSelectedDomain] = useState<string>(
    domains[0]?.domain ?? "Frontend"
  );

  const activeMetric =
    domains.find((d) => d.domain === selectedDomain) ?? domains[0];
  const hasAnyDomainSkills = domains.some((d) => d.skillCount > 0 || d.score > 0);

  return (
    <section className="capabl-surface-card flex flex-col gap-4 rounded-xl border border-[#292929] bg-[#171717] p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="type-h3 font-display text-[#F5F3EE]">
            Your Skills Overview
          </h2>
          <p className="text-xs text-[#8E8C86]">
            {view === "radar"
              ? "Six core areas compared against your target role benchmark"
              : "Historical profile score updates across completed activities"}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Chart perspective"
          className="inline-flex self-start rounded-lg border border-[#292929] bg-[#111111] p-1"
        >
          {(
            [
              { key: "radar", label: "Skill Radar" },
              { key: "growth", label: "Growth Trend" },
            ] as const
          ).map((tab) => {
            const active = view === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(tab.key)}
                className={cn(
                  "relative rounded-md px-3 py-1 text-xs font-medium transition-colors",
                  active ? "text-[#0B0B0B]" : "text-[#999999] hover:text-[#F5F3EE]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="skill-radar-view-pill"
                    transition={MOTION_SPRING.indicator}
                    className="absolute inset-0 rounded-md bg-[#C6B99F]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {view === "radar" ? (
        <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
          <div className="md:col-span-7">
            <ChartFrame
              heightClassName="h-60"
              isEmpty={!hasAnyDomainSkills}
              emptyIcon={RadarIcon}
              emptyTitle="No skill footprint mapped yet"
              emptyDescription="Upload a resume, sync GitHub, or complete an assessment to plot your domain radar."
            >
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="78%" data={domains}>
                  <PolarGrid stroke={CAPABL_CHART_THEME.gridStroke} />
                  <PolarAngleAxis
                    dataKey="shortLabel"
                    tick={{ fill: CAPABL_CHART_THEME.textSecondary, fontSize: 11 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={false}
                    axisLine={false}
                  />
                  <Radar
                    name="Target Benchmark"
                    dataKey="benchmark"
                    stroke={CAPABL_CHART_THEME.benchmarkMuted}
                    strokeDasharray="4 4"
                    fill={CAPABL_CHART_THEME.benchmarkMuted}
                    fillOpacity={0.08}
                  />
                  <Radar
                    name={ownerLabel}
                    dataKey="score"
                    stroke={CAPABL_CHART_THEME.champagne}
                    strokeWidth={2}
                    fill={CAPABL_CHART_THEME.champagne}
                    fillOpacity={0.22}
                  />
                  <Tooltip content={<ChartTooltip valueSuffix="/100" />} />
                </RadarChart>
              </ResponsiveContainer>
            </ChartFrame>
          </div>

          <div className="flex flex-col gap-2.5 rounded-lg border border-[#292929] bg-[#111111] p-3.5 md:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8E8C86]">
                Area Details
              </span>
              {activeMetric && (
                <Badge
                  variant={
                    activeMetric.score >= activeMetric.benchmark
                      ? "verified"
                      : activeMetric.skillCount > 0
                        ? "champagne"
                        : "neutral"
                  }
                  size="sm"
                >
                  {activeMetric.verifiedCount}/{activeMetric.skillCount} verified
                </Badge>
              )}
            </div>

            <div>
              <p className="font-display text-sm font-semibold text-[#F5F3EE]">
                {activeMetric?.domain ?? "Domain"}
              </p>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-semibold tabular-nums text-[#C6B99F]">
                  {activeMetric?.score ?? 0}
                </span>
                <span className="text-xs tabular-nums text-[#8E8C86]">
                  / {activeMetric?.benchmark ?? 80} target
                </span>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-[#292929] pt-3">
              <div className="flex items-center gap-2 text-xs text-[#F5F3EE]">
                <span className="h-2 w-2 rounded-full bg-[#C6B99F]" />
                <span>{ownerLabel}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#8E8C86]">
                <span className="h-2 w-2 rounded-full border border-dashed border-[#8E8C86]" />
                <span>Target Role Benchmark</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {domains.map((d) => (
                <button
                  key={d.domain}
                  type="button"
                  onClick={() => setSelectedDomain(d.domain)}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[10px] font-medium transition-colors",
                    selectedDomain === d.domain
                      ? "border-[#C6B99F] bg-[#C6B99F]/12 text-[#F5F3EE]"
                      : "border-[#292929] bg-[#171717] text-[#8E8C86] hover:text-[#F5F3EE]"
                  )}
                >
                  {d.shortLabel}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <ChartFrame
            heightClassName="h-56"
            isEmpty={growthSeries.length === 0}
            emptyIcon={TrendingUp}
            emptyTitle="No growth timeline recorded yet"
            emptyDescription="Submit code, finish workplace assessments, or complete interviews to chart real progress."
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={growthSeries}
                margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="radarGrowthChampagne" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CAPABL_CHART_THEME.champagne} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={CAPABL_CHART_THEME.champagne} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke={CAPABL_CHART_THEME.gridStroke}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: CAPABL_CHART_THEME.axisTick, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: CAPABL_CHART_THEME.axisTick, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip valueSuffix="/100" />} />
                <Area
                  type="monotone"
                  dataKey="score"
                  name="Competency"
                  stroke={CAPABL_CHART_THEME.champagne}
                  strokeWidth={2}
                  fill="url(#radarGrowthChampagne)"
                  activeDot={{ r: 4, fill: "#F5F3EE", stroke: "#C6B99F" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartFrame>
          <p className="text-xs text-[#8E8C86]">
            Plots actual score updates saved when your proof or tests change.
          </p>
        </div>
      )}
    </section>
  );
}
