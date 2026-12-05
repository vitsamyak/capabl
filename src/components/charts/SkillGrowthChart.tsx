"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { GrowthPoint } from "@/lib/twin/engine";

interface SkillGrowthChartProps {
  data: GrowthPoint[];
}

const emptySubscribe = () => () => {};

export function SkillGrowthChart({ data }: SkillGrowthChartProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient) {
    return (
      <div className="h-32 w-full rounded-md border border-[#292929] bg-[#111111]" />
    );
  }

  return (
    <div className="h-32 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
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
            tick={{ fill: "#707070", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "#1D1D1D" }}
            contentStyle={{
              backgroundColor: "#171717",
              borderColor: "#292929",
              borderRadius: "6px",
              color: "#F5F3EE",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="score"
            name="Score"
            fill="#C6B99F"
            radius={[3, 3, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
