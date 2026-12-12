"use client";

import { TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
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
import type { GrowthPoint } from "@/lib/twin/engine";

interface SkillGrowthChartProps {
  data: GrowthPoint[];
}

export function SkillGrowthChart({ data }: SkillGrowthChartProps) {
  return (
    <ChartFrame
      heightClassName="h-36"
      isEmpty={data.length === 0}
      emptyIcon={TrendingUp}
      emptyTitle="No score changes recorded"
      emptyDescription="Upload work or finish an assessment to track score growth over time."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 6, left: -24, bottom: 0 }}
        >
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
            tick={{ fill: CAPABL_CHART_THEME.axisTick, fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: CAPABL_CHART_THEME.cursorFill }}
            content={<ChartTooltip valueSuffix="/100" />}
          />
          <Bar
            dataKey="score"
            name="Skill Score"
            fill={CAPABL_CHART_THEME.champagne}
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
