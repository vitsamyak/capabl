"use client";

import { useState, useSyncExternalStore } from "react";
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
import type { DomainMetric, GrowthPoint } from "@/lib/twin/engine";
import { cn } from "@/lib/utils";

interface SkillRadarChartProps {
  domains: DomainMetric[];
  growthSeries: GrowthPoint[];
  ownerLabel?: string;
}

const emptySubscribe = () => () => {};

export function SkillRadarChart({
  domains,
  growthSeries,
  ownerLabel = "Twin",
}: SkillRadarChartProps) {
  const [view, setView] = useState<"radar" | "growth">("radar");
  const [selectedDomain, setSelectedDomain] = useState<string>(
    domains[0]?.domain ?? "Frontend"
  );

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const activeMetric =
    domains.find((d) => d.domain === selectedDomain) ?? domains[0];

  return (
    <section className="flex flex-col justify-between gap-5 rounded-lg border border-[#292929] bg-[#171717] p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
            Skill Radar &amp; Competency Graph
          </h2>
          <p className="text-xs text-[#999999]">
            Multi-axis engineering capability profile vs. target role benchmark
          </p>
        </div>

        <div className="inline-flex self-start rounded-md border border-[#292929] bg-[#111111] p-1">
          <button
            type="button"
            onClick={() => setView("radar")}
            className={cn(
              "rounded px-3 py-1 text-xs font-medium transition-colors",
              view === "radar"
                ? "bg-[#C6B99F] text-[#0B0B0B]"
                : "text-[#999999] hover:text-[#F5F3EE]"
            )}
          >
            Radar
          </button>
          <button
            type="button"
            onClick={() => setView("growth")}
            className={cn(
              "rounded px-3 py-1 text-xs font-medium transition-colors",
              view === "growth"
                ? "bg-[#C6B99F] text-[#0B0B0B]"
                : "text-[#999999] hover:text-[#F5F3EE]"
            )}
          >
            Growth
          </button>
        </div>
      </div>

      {!isClient ? (
        <div className="h-72 w-full rounded-md border border-[#292929] bg-[#111111]" />
      ) : view === "radar" ? (
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
          <div className="h-72 w-full md:col-span-8">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={domains}>
                <PolarGrid stroke="#292929" />
                <PolarAngleAxis
                  dataKey="shortLabel"
                  tick={{ fill: "#999999", fontSize: 11 }}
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
                  stroke="#707070"
                  strokeDasharray="4 4"
                  fill="#707070"
                  fillOpacity={0.08}
                />
                <Radar
                  name={ownerLabel}
                  dataKey="score"
                  stroke="#C6B99F"
                  strokeWidth={2}
                  fill="#C6B99F"
                  fillOpacity={0.22}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#171717",
                    borderColor: "#292929",
                    borderRadius: "6px",
                    color: "#F5F3EE",
                    fontSize: "12px",
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-col gap-3 rounded-md border border-[#292929] bg-[#111111] p-4 md:col-span-4">
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
              Domain Detail
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-[#F5F3EE]">
                {activeMetric?.domain}
              </p>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-display text-2xl font-semibold tabular-nums text-[#C6B99F]">
                  {activeMetric?.score ?? 0}
                </span>
                <span className="text-xs text-[#707070]">
                  / {activeMetric?.benchmark ?? 80} target
                </span>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-[#292929] pt-3">
              <div className="flex items-center gap-2 text-xs text-[#F5F3EE]">
                <span className="h-2 w-2 rounded-full bg-[#C6B99F]" />
                <span>{ownerLabel}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#999999]">
                <span className="h-2 w-2 rounded-full border border-dashed border-[#707070]" />
                <span>Role Benchmark</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {domains.map((d) => (
                <button
                  key={d.domain}
                  type="button"
                  onClick={() => setSelectedDomain(d.domain)}
                  className={cn(
                    "rounded border px-2 py-0.5 text-[10px] font-medium transition-colors",
                    selectedDomain === d.domain
                      ? "border-[#C6B99F] bg-[#C6B99F]/10 text-[#F5F3EE]"
                      : "border-[#292929] bg-[#171717] text-[#707070] hover:text-[#999999]"
                  )}
                >
                  {d.shortLabel}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={growthSeries}
                margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="#292929"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#707070", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: "#707070", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#171717",
                    borderColor: "#292929",
                    borderRadius: "6px",
                    color: "#F5F3EE",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  name="Competency"
                  stroke="#C6B99F"
                  strokeWidth={2}
                  fill="#C6B99F"
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-[#999999]">
            Timeline reflects recorded synthesis and recalculation events.
          </p>
        </div>
      )}
    </section>
  );
}
