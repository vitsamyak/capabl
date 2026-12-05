"use client";

import { useSyncExternalStore } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { GrowthPoint } from "@/lib/twin/engine";
import type { DomainBenchmarkPoint } from "@/lib/analytics/engine";

const emptySubscribe = () => () => {};

interface GrowthAreaChartProps {
  data: GrowthPoint[];
}

export function GrowthAreaChart({ data }: GrowthAreaChartProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) {
    return (
      <div className="h-64 w-full rounded-lg border border-[#292929] bg-[#111111]" />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
        >
          <defs>
            <linearGradient id="capablChampagneFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#C6B99F" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#C6B99F" stopOpacity={0.02} />
            </linearGradient>
          </defs>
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
              borderRadius: "8px",
              color: "#F5F3EE",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="score"
            name="Twin Score"
            stroke="#C6B99F"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#capablChampagneFill)"
            activeDot={{ r: 4, fill: "#F5F3EE", stroke: "#C6B99F" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

interface BenchmarkComparisonChartProps {
  data: DomainBenchmarkPoint[];
}

export function BenchmarkComparisonChart({
  data,
}: BenchmarkComparisonChartProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) {
    return (
      <div className="h-64 w-full rounded-lg border border-[#292929] bg-[#111111]" />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
        >
          <CartesianGrid
            stroke="#292929"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="shortLabel"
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
            cursor={{ fill: "#1D1D1D" }}
            contentStyle={{
              backgroundColor: "#171717",
              borderColor: "#292929",
              borderRadius: "8px",
              color: "#F5F3EE",
              fontSize: "12px",
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: "11px", color: "#999999" }}
            iconType="square"
          />
          <Bar
            dataKey="userScore"
            name="You"
            fill="#C6B99F"
            radius={[3, 3, 0, 0]}
            maxBarSize={22}
          />
          <Bar
            dataKey="p75Benchmark"
            name="P75 Role Benchmark"
            fill="#4A4A4A"
            radius={[3, 3, 0, 0]}
            maxBarSize={22}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
