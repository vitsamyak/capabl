"use client";

import { BarChart3, Code2, PieChart as PieChartIcon, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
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
import type { DomainBenchmarkPoint } from "@/lib/analytics/engine";
import type { DsaTopicProgress, DsaWeeklyActivityPoint } from "@/lib/dsa/progress";
import type { GrowthPoint } from "@/lib/twin/engine";
import { cn } from "@/lib/utils";

interface GrowthAreaChartProps {
  data: GrowthPoint[];
}

export function GrowthAreaChart({ data }: GrowthAreaChartProps) {
  return (
    <ChartFrame
      heightClassName="h-56"
      isEmpty={data.length === 0}
      emptyIcon={TrendingUp}
      emptyTitle="No score timeline yet"
      emptyDescription="Complete a coding test, workplace scenario, or interview to plot verified progress."
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
        >
          <defs>
            <linearGradient id="capablChampagneFill" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor={CAPABL_CHART_THEME.champagne}
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor={CAPABL_CHART_THEME.champagne}
                stopOpacity={0.02}
              />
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
            name="Skill Score"
            stroke={CAPABL_CHART_THEME.champagne}
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#capablChampagneFill)"
            activeDot={{ r: 4, fill: "#F5F3EE", stroke: "#C6B99F" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

interface BenchmarkComparisonChartProps {
  data: DomainBenchmarkPoint[];
}

export function BenchmarkComparisonChart({
  data,
}: BenchmarkComparisonChartProps) {
  const hasSkills = data.some((d) => d.skillCount > 0 || d.userScore > 0);

  return (
    <ChartFrame
      heightClassName="h-56"
      isEmpty={data.length === 0 || !hasSkills}
      emptyIcon={BarChart3}
      emptyTitle="No domain comparison available"
      emptyDescription="Add your resume, GitHub repositories, or complete an evaluation to compare against your target role."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
        >
          <CartesianGrid
            stroke={CAPABL_CHART_THEME.gridStroke}
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="shortLabel"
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
          <Tooltip
            cursor={{ fill: CAPABL_CHART_THEME.cursorFill }}
            content={<ChartTooltip valueSuffix="/100" />}
          />
          <Legend
            wrapperStyle={{
              fontSize: "11px",
              color: CAPABL_CHART_THEME.textSecondary,
              paddingTop: "8px",
            }}
            iconType="square"
          />
          <Bar
            dataKey="userScore"
            name="You"
            fill={CAPABL_CHART_THEME.champagne}
            radius={[4, 4, 0, 0]}
            maxBarSize={22}
          />
          <Bar
            dataKey="targetGoal"
            name="Target Role Goal"
            fill="#4A4945"
            radius={[4, 4, 0, 0]}
            maxBarSize={22}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export interface DifficultyDonutChartProps {
  easySolved: number;
  easyAvailable: number;
  mediumSolved: number;
  mediumAvailable: number;
  compact?: boolean;
}

export function DifficultyDonutChart({
  easySolved,
  easyAvailable,
  mediumSolved,
  mediumAvailable,
  compact = false,
}: DifficultyDonutChartProps) {
  const totalSolved = easySolved + mediumSolved;
  const totalAvailable = easyAvailable + mediumAvailable;
  const remaining = Math.max(0, totalAvailable - totalSolved);

  const slices =
    totalSolved > 0
      ? [
          { name: "Easy Solved", value: easySolved, color: CAPABL_CHART_THEME.sage },
          {
            name: "Medium Solved",
            value: mediumSolved,
            color: CAPABL_CHART_THEME.champagne,
          },
          {
            name: "Unsolved in Bank",
            value: remaining,
            color: CAPABL_CHART_THEME.trackMuted,
          },
        ].filter((s) => s.value > 0)
      : [
          {
            name: "Unsolved in Bank",
            value: Math.max(1, totalAvailable),
            color: CAPABL_CHART_THEME.trackMuted,
          },
        ];

  return (
    <div
      className={cn(
        "flex items-center gap-4",
        compact ? "flex-row" : "flex-col sm:flex-row"
      )}
    >
      <div className={cn("relative shrink-0", compact ? "h-28 w-28" : "h-36 w-36")}>
        <ChartFrame
          heightClassName={compact ? "h-28" : "h-36"}
          isEmpty={totalAvailable === 0}
          emptyIcon={PieChartIcon}
          emptyTitle="No problems loaded"
          emptyDescription="Runnable coding problems will appear once synced."
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={compact ? 36 : 44}
                outerRadius={compact ? 48 : 60}
                paddingAngle={totalSolved > 0 ? 2 : 0}
                strokeWidth={0}
              >
                {slices.map((slice) => (
                  <Cell key={slice.name} fill={slice.color} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip valueSuffix=" problems" />} />
            </PieChart>
          </ResponsiveContainer>
        </ChartFrame>

        {totalAvailable > 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className={cn(
                "font-display font-semibold tabular-nums text-[#F5F3EE]",
                compact ? "text-base" : "text-2xl"
              )}
            >
              {totalSolved}
            </span>
            <span className="text-[10px] uppercase tracking-[0.06em] text-[#8E8C86]">
              Solved
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-4 rounded-lg border border-[#292929] bg-[#111111] px-3 py-2">
          <span className="inline-flex items-center gap-2 text-[#F5F3EE]">
            <span className="h-2 w-2 rounded-full bg-[#91A58C]" />
            Easy
          </span>
          <span className="font-mono tabular-nums text-[#999999]">
            <strong className="text-[#F5F3EE]">{easySolved}</strong> / {easyAvailable}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-lg border border-[#292929] bg-[#111111] px-3 py-2">
          <span className="inline-flex items-center gap-2 text-[#F5F3EE]">
            <span className="h-2 w-2 rounded-full bg-[#C6B99F]" />
            Medium
          </span>
          <span className="font-mono tabular-nums text-[#999999]">
            <strong className="text-[#F5F3EE]">{mediumSolved}</strong> /{" "}
            {mediumAvailable}
          </span>
        </div>
      </div>
    </div>
  );
}

interface TopicPerformanceBarsProps {
  topics: DsaTopicProgress[];
}

export function TopicPerformanceBars({ topics }: TopicPerformanceBarsProps) {
  const activeTopics = topics
    .filter((t) => t.submissionCount > 0 || t.attemptedCount > 0)
    .sort((a, b) => (b.submissionCount - a.submissionCount) || ((b.proficiencyScore ?? 0) - (a.proficiencyScore ?? 0)))
    .slice(0, 8)
    .map((t) => ({
      name: t.topicName,
      score: t.proficiencyScore ?? 0,
      solvedCount: t.solvedCount,
      submissionCount: t.submissionCount,
      isWeakTopic: t.isWeakTopic,
    }));

  const topicHeightClass =
    activeTopics.length <= 2
      ? "h-28"
      : activeTopics.length <= 4
        ? "h-40"
        : activeTopics.length <= 6
          ? "h-52"
          : "h-64";

  const allZeroScore =
    activeTopics.length > 0 &&
    activeTopics.every((t) => t.score === 0 && t.solvedCount === 0);

  return (
    <div className="space-y-2.5">
      <ChartFrame
        heightClassName={topicHeightClass}
        isEmpty={activeTopics.length === 0}
        emptyIcon={Code2}
        emptyTitle="No Coding Arena topic attempts yet"
        emptyDescription="Solve or submit solutions in the Coding Arena to measure topic-by-topic accuracy."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={activeTopics}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
          >
            <CartesianGrid
              stroke={CAPABL_CHART_THEME.gridStroke}
              strokeDasharray="3 3"
              horizontal={false}
            />
            <XAxis
              type="number"
              domain={[0, 100]}
              tick={{ fill: CAPABL_CHART_THEME.axisTick, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={118}
              tick={{ fill: CAPABL_CHART_THEME.textSecondary, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: CAPABL_CHART_THEME.cursorFill }}
              content={<ChartTooltip valueSuffix="%" />}
            />
            <Bar
              dataKey="score"
              name="Pass Proficiency"
              radius={[0, 4, 4, 0]}
              maxBarSize={16}
            >
              {activeTopics.map((entry) => (
                <Cell
                  key={entry.name}
                  fill={
                    entry.isWeakTopic
                      ? CAPABL_CHART_THEME.danger
                      : entry.score >= 70
                        ? CAPABL_CHART_THEME.sage
                        : CAPABL_CHART_THEME.champagne
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>

      {allZeroScore && (
        <p className="rounded-md border border-[#292929] bg-[#111111] px-3 py-2 text-[11px] text-[#8E8C86]">
          Recorded {activeTopics.reduce((sum, t) => sum + t.submissionCount, 0)}{" "}
          attempt{activeTopics.reduce((sum, t) => sum + t.submissionCount, 0) === 1 ? "" : "s"} without a full pass yet — pass test cases in the Coding Arena to plot proficiency bars.
        </p>
      )}
    </div>
  );
}

interface DsaWeeklyCadenceChartProps {
  weeklyActivity: DsaWeeklyActivityPoint[];
}

export function DsaWeeklyCadenceChart({
  weeklyActivity,
}: DsaWeeklyCadenceChartProps) {
  const hasRuns = weeklyActivity.some((d) => d.submissions > 0 || d.solved > 0);

  return (
    <ChartFrame
      heightClassName="h-36"
      isEmpty={!hasRuns}
      emptyIcon={Code2}
      emptyTitle="No submissions in the last 7 days"
      emptyDescription="Run a Coding Arena test case to start tracking daily solving momentum."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={weeklyActivity}
          margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
        >
          <CartesianGrid
            stroke={CAPABL_CHART_THEME.gridStroke}
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fill: CAPABL_CHART_THEME.axisTick, fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: CAPABL_CHART_THEME.axisTick, fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: CAPABL_CHART_THEME.cursorFill }}
            content={<ChartTooltip />}
          />
          <Bar
            dataKey="submissions"
            name="Runs"
            fill="#4A4945"
            radius={[3, 3, 0, 0]}
            maxBarSize={18}
          />
          <Bar
            dataKey="solved"
            name="Solved"
            fill={CAPABL_CHART_THEME.champagne}
            radius={[3, 3, 0, 0]}
            maxBarSize={18}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export interface VerificationSplitBarProps {
  verified: number;
  inferred: number;
  unverified: number;
  className?: string;
}

export function VerificationSplitBar({
  verified,
  inferred,
  unverified,
  className,
}: VerificationSplitBarProps) {
  const total = verified + inferred + unverified;
  const pct = (count: number) =>
    total > 0 ? Math.round((count / total) * 100) : 0;

  return (
    <div className={cn("space-y-2.5", className)}>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#242424]">
        {total === 0 ? (
          <div className="h-full w-full bg-[#242424]" />
        ) : (
          <>
            {verified > 0 && (
              <div
                title={`Tested / Checked: ${verified}`}
                className="h-full bg-[#91A58C] transition-all duration-300"
                style={{ width: `${(verified / total) * 100}%` }}
              />
            )}
            {inferred > 0 && (
              <div
                title={`From Work: ${inferred}`}
                className="h-full bg-[#C6B99F] transition-all duration-300"
                style={{ width: `${(inferred / total) * 100}%` }}
              />
            )}
            {unverified > 0 && (
              <div
                title={`Self-Reported: ${unverified}`}
                className="h-full bg-[#5E5C56] transition-all duration-300"
                style={{ width: `${(unverified / total) * 100}%` }}
              />
            )}
          </>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 text-[11px]">
        <div className="flex items-center justify-between rounded-md border border-[#292929] bg-[#111111] px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1.5 text-[#999999]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#91A58C]" />
            Tested
          </span>
          <span className="font-mono font-medium tabular-nums text-[#F5F3EE]">
            {verified}
            <span className="ml-1 text-[10px] text-[#8E8C86]">({pct(verified)}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between rounded-md border border-[#292929] bg-[#111111] px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1.5 text-[#999999]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C6B99F]" />
            From Work
          </span>
          <span className="font-mono font-medium tabular-nums text-[#F5F3EE]">
            {inferred}
            <span className="ml-1 text-[10px] text-[#8E8C86]">({pct(inferred)}%)</span>
          </span>
        </div>

        <div className="flex items-center justify-between rounded-md border border-[#292929] bg-[#111111] px-2.5 py-1.5">
          <span className="inline-flex items-center gap-1.5 text-[#999999]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#5E5C56]" />
            Unverified
          </span>
          <span className="font-mono font-medium tabular-nums text-[#F5F3EE]">
            {unverified}
            <span className="ml-1 text-[10px] text-[#8E8C86]">
              ({pct(unverified)}%)
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

export interface EvidenceSourceBreakdownProps {
  repos: number;
  projects: number;
  certificates: number;
  resumes: number;
  className?: string;
}

export function EvidenceSourceBreakdown({
  repos,
  projects,
  certificates,
  resumes,
  className,
}: EvidenceSourceBreakdownProps) {
  const items = [
    { label: "GitHub Repos", count: repos, color: "#C6B99F" },
    { label: "Projects", count: projects, color: "#91A58C" },
    { label: "Certificates", count: certificates, color: "#C6A56B" },
    { label: "Resumes", count: resumes, color: "#6F6D66" },
  ];
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#242424]">
        {total > 0 &&
          items
            .filter((item) => item.count > 0)
            .map((item) => (
              <div
                key={item.label}
                title={`${item.label}: ${item.count}`}
                className="h-full transition-all duration-300"
                style={{
                  width: `${(item.count / total) * 100}%`,
                  backgroundColor: item.color,
                }}
              />
            ))}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-[#292929] bg-[#111111] px-3 py-2"
          >
            <div className="flex items-center gap-1.5 text-[11px] text-[#8E8C86]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.label}</span>
            </div>
            <p className="mt-1 font-display text-lg font-semibold tabular-nums text-[#F5F3EE]">
              {item.count}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
