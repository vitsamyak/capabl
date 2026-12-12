"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  ExternalLink,
  Flame,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Shuffle,
  Sparkles,
  Target,
} from "lucide-react";
import BlurText from "@/components/BlurText";
import { Button } from "@/components/ui/button";
import { IntegrationSyncBanner } from "@/components/ui/IntegrationSyncBanner";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { ProgressBar } from "@/components/ui/progress";
import {
  EditorialText,
  EyebrowLabel,
  PageHeading,
} from "@/components/ui/Typography";
import { useIntegrationSync } from "@/hooks/useIntegrationSync";
import { formatFriendlyApiError } from "@/lib/copy/plain-english";
import type { UserDsaProgressSummary } from "@/lib/dsa/progress";
import type { RecommendedProblemDTO } from "@/lib/dsa/recommendations";
import { getSyncStateLabel, isSyncInProgress } from "@/lib/sync/lifecycle";
import { cn } from "@/lib/utils";

export interface DiscoveryProblemItem {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  topics: Array<{ topicSlug: string; topicName: string }>;
  sourcePlatform: string;
  source?: { key: string; name: string; licenseName: string } | null;
  originalUrl: string;
  estimatedMinutes: number | null;
  acceptanceRate: number | null;
  solvedCountExternal?: number | null;
  supportedLanguages: string[];
  isRunnable: boolean;
  metadataOnly: boolean;
  sampleCaseCount?: number;
  userStatus: string;
  attemptsCount?: number;
  bestPassRate?: number;
  dailyFeaturedDate?: string | null;
  createdAt?: string;
  recommendation?: {
    rank: number;
    whyRecommended: string;
    targetSkill: string;
    currentProficiency: number;
    expectedDifficulty: string;
    learningObjective: string;
    evidenceSignals?: Array<{
      source: string;
      label: string;
      detail: string;
      weightKind: string;
    }>;
  };
}

export interface DiscoveryTopicSummary {
  slug: string;
  name: string;
  twinDomain: string;
  problemCount: number;
  solvedCount: number;
  attemptedCount: number;
  proficiencyScore: number | null;
  isWeakTopic: boolean;
}

export interface CodingArenaDiscoveryProps {
  initialProblems: DiscoveryProblemItem[];
  initialTotal: number;
  initialTotalPages: number;
  initialRecommendations: RecommendedProblemDTO[];
  initialTopics: DiscoveryTopicSummary[];
  initialStats: UserDsaProgressSummary & { attemptedCount: number };
  initialDailyProblem: DiscoveryProblemItem | null;
  initialTopic?: string;
  isDemo?: boolean;
}

type DiscoveryTab =
  | "recommended"
  | "all"
  | "topics"
  | "daily"
  | "recent";

const SOURCE_FILTER_OPTIONS = [
  { key: "all", label: "All Sources" },
  { key: "mbpp", label: "Google Research MBPP" },
  { key: "taco_codeforces", label: "Codeforces (Open)" },
  { key: "exercism", label: "Exercism" },
] as const;

export function CodingArenaDiscovery({
  initialProblems,
  initialTotal,
  initialTotalPages,
  initialRecommendations,
  initialTopics,
  initialStats,
  initialDailyProblem,
  initialTopic,
  isDemo = false,
}: CodingArenaDiscoveryProps) {
  const router = useRouter();
  const resolvedInitialTopic =
    initialTopic && initialTopic.trim().length > 0 ? initialTopic.trim() : "all";

  const [activeTab, setActiveTab] = useState<DiscoveryTab>(
    resolvedInitialTopic !== "all" ? "all" : "recommended"
  );
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<"all" | "Easy" | "Medium">("all");
  const [topicFilter, setTopicFilter] = useState<string>(resolvedInitialTopic);
  const [statusFilter, setStatusFilter] = useState<"all" | "solved" | "attempted" | "unsolved">("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"default" | "title" | "difficulty" | "recent">("default");
  const [page, setPage] = useState(1);

  const [problems, setProblems] = useState<DiscoveryProblemItem[]>(initialProblems);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [recommendations, setRecommendations] = useState<RecommendedProblemDTO[]>(
    initialRecommendations
  );
  const [loadingList, setLoadingList] = useState(false);
  const [pickingRandom, setPickingRandom] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { records: syncRecords, runSync } = useIntegrationSync({
    platforms: ["dsa_recommendations"],
    initialSeeds: {
      dsa_recommendations:
        initialRecommendations.length > 0
          ? {
              lastSyncedCount: initialRecommendations.length,
              lastSyncedSummary: `${initialRecommendations.length} personalized picks ready`,
            }
          : undefined,
    },
  });

  const refreshingRecs = isSyncInProgress(syncRecords.dsa_recommendations.state);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (activeTab === "topics" || activeTab === "daily" || activeTab === "recommended") {
      return;
    }

    let cancelled = false;
    async function loadCatalog() {
      setLoadingList(true);
      setErrorMessage(null);
      try {
        const params = new URLSearchParams({
          tab: activeTab === "recent" ? "recent" : "all",
          page: String(page),
          pageSize: "20",
          difficulty: difficultyFilter,
          topic: topicFilter,
          status: statusFilter,
          source: sourceFilter,
          sort: activeTab === "recent" ? "recent" : sortOrder,
        });
        if (debouncedSearch) {
          params.set("search", debouncedSearch);
        }

        const res = await fetch(`/api/problems?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (!cancelled) {
            setErrorMessage(
              formatFriendlyApiError({
                status: res.status,
                serverError: data.error,
                fallback: "Unable to load coding problems right now.",
              })
            );
          }
          return;
        }
        if (!cancelled) {
          setProblems(Array.isArray(data.problems) ? data.problems : []);
          setTotal(typeof data.total === "number" ? data.total : 0);
          setTotalPages(typeof data.totalPages === "number" ? data.totalPages : 1);
        }
      } catch {
        if (!cancelled) {
          setErrorMessage("Could not connect to load coding problems.");
        }
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    }

    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [
    activeTab,
    page,
    debouncedSearch,
    difficultyFilter,
    topicFilter,
    statusFilter,
    sourceFilter,
    sortOrder,
  ]);

  async function handleRefreshRecommendations() {
    setErrorMessage(null);
    await runSync(
      "dsa_recommendations",
      async ({ signal, setStage }) => {
        setStage("connecting", "Connecting to Coding Arena recommendations...");
        const res = await fetch("/api/problems/recommendations/refresh", {
          method: "POST",
          signal,
        });
        setStage("syncing", "Analyzing topic mastery and recent submissions...");
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            formatFriendlyApiError({
              status: res.status,
              serverError: data.error,
              fallback: "Could not refresh recommendations right now.",
            })
          );
        }
        setStage("processing", "Ranking updated Easy & Medium recommendations...");
        const nextList = Array.isArray(data.recommendations)
          ? (data.recommendations as RecommendedProblemDTO[])
          : [];
        if (nextList.length > 0) {
          setRecommendations(nextList);
        }
        return { count: nextList.length };
      },
      {
        syncedCount: (d) => d.count,
        completedMessage: (d) =>
          `Updated ${d.count} personalized coding recommendations.`,
      }
    );
  }

  async function handleRandomProblem() {
    setPickingRandom(true);
    setErrorMessage(null);
    try {
      const params = new URLSearchParams({
        tab: "random",
        difficulty: difficultyFilter,
        topic: topicFilter,
      });
      const res = await fetch(`/api/problems?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      const picked = data.problems?.[0];
      if (res.ok && picked?.slug) {
        router.push(`/arena?problem=${encodeURIComponent(picked.slug)}`);
        return;
      }
      setErrorMessage("No matching problem found for the active filters.");
    } catch {
      setErrorMessage("Unable to select a random problem right now.");
    } finally {
      setPickingRandom(false);
    }
  }

  function handleSelectTopicChip(slug: string) {
    setTopicFilter(slug);
    setPage(1);
    setActiveTab("all");
  }

  function handleResetFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    setDifficultyFilter("all");
    setTopicFilter("all");
    setStatusFilter("all");
    setSourceFilter("all");
    setSortOrder("default");
    setPage(1);
  }

  const filteredRecommendations = recommendations.filter((rec) => {
    if (difficultyFilter !== "all" && rec.difficulty !== difficultyFilter) {
      return false;
    }
    if (
      topicFilter !== "all" &&
      !rec.topics.some((t) => t.topicSlug === topicFilter)
    ) {
      return false;
    }
    if (debouncedSearch) {
      const needle = debouncedSearch.toLowerCase();
      const matchTitle = rec.title.toLowerCase().includes(needle);
      const matchTopic = rec.topics.some((t) =>
        t.topicName.toLowerCase().includes(needle)
      );
      if (!matchTitle && !matchTopic) return false;
    }
    return true;
  });

  const maxWeeklySubmissions = Math.max(
    1,
    ...initialStats.weeklyActivity.map((d) => d.submissions)
  );

  return (
    <div className="animate-fade-slide-up space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <EyebrowLabel>Algorithmic Practice &amp; Verification</EyebrowLabel>
          <PageHeading as="h1" className="mt-1">
            <span className="sr-only">Coding Arena</span>
            <span
              aria-hidden="true"
              className="inline-flex flex-wrap items-baseline gap-x-2"
            >
              <BlurText
                as="span"
                text="Coding"
                delay={28}
                animateBy="words"
                direction="top"
                trigger="load"
                className="inline-flex font-display"
              />
              <EditorialText tone="champagne">Arena</EditorialText>
            </span>
          </PageHeading>
          <p className="type-body-sm mt-1 text-[#999999]">
            Solve verified Easy and Medium problems selected from your Digital Twin, resume skills, and past coding results.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={refreshingRecs}
            onClick={handleRefreshRecommendations}
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", refreshingRecs && "animate-spin")}
              strokeWidth={1.6}
            />
            <span>
              {refreshingRecs
                ? getSyncStateLabel(syncRecords.dsa_recommendations.state)
                : "Refresh Picks"}
            </span>
          </Button>
          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={pickingRandom}
            onClick={handleRandomProblem}
          >
            <Shuffle className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{pickingRandom ? "Selecting..." : "Random Problem"}</span>
          </Button>
        </div>
      </div>

      {isDemo && (
        <div className="rounded-lg border border-[#C6B99F]/30 bg-[#171717] px-4 py-3 text-xs text-[#999999]">
          <span className="font-semibold text-[#C6B99F]">Demo Practice Workspace:</span>{" "}
          Your solved problems, streaks, and code runs stay private to your browser and clear cleanly if you click Reset Demo.
        </div>
      )}

      <IntegrationSyncBanner
        record={syncRecords.dsa_recommendations}
        onRetry={handleRefreshRecommendations}
      />

      {errorMessage && (
        <div
          role="alert"
          className="rounded-md border border-[#C77D75]/40 bg-[#C77D75]/10 px-4 py-3 text-xs font-medium text-[#C77D75]"
        >
          {errorMessage}
        </div>
      )}

      {/* Genuine Progress Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InteractiveCard padding="md" featured>
          <div className="flex items-center justify-between text-xs text-[#999999]">
            <span>Problems Solved</span>
            <CheckCircle2 className="h-4 w-4 text-[#91A58C]" strokeWidth={1.6} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
              {initialStats.totalSolved}
            </span>
            <span className="font-mono text-xs text-[#8E8C86]">
              / {initialStats.totalAvailable.toLocaleString()} runnable
            </span>
          </div>
          <div className="mt-3 flex items-center gap-3 text-[11px] text-[#999999]">
            <span>
              Easy: <strong className="text-[#91A58C]">{initialStats.easySolved}</strong>/{initialStats.easyAvailable}
            </span>
            <span>
              Medium: <strong className="text-[#C6A56B]">{initialStats.mediumSolved}</strong>/{initialStats.mediumAvailable}
            </span>
            <span>Attempted: {initialStats.attemptedCount}</span>
          </div>
        </InteractiveCard>

        <InteractiveCard padding="md">
          <div className="flex items-center justify-between text-xs text-[#999999]">
            <span>Submission Accuracy</span>
            <Target className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
              {initialStats.submissionSuccessRate !== null
                ? `${initialStats.submissionSuccessRate}%`
                : "No submissions yet"}
            </span>
          </div>
          <p className="mt-3 text-[11px] text-[#999999]">
            {initialStats.totalSubmissions > 0
              ? `${initialStats.passedSubmissions} passed out of ${initialStats.totalSubmissions} total graded submissions`
              : "Submit a solution to measure test-case pass accuracy."}
          </p>
        </InteractiveCard>

        <InteractiveCard padding="md">
          <div className="flex items-center justify-between text-xs text-[#999999]">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
              {initialStats.currentStreakDays}{" "}
              {initialStats.currentStreakDays === 1 ? "day" : "days"}
            </span>
          </div>
          <div className="mt-3 flex items-end gap-1.5" aria-label="7-day coding activity">
            {initialStats.weeklyActivity.map((day) => {
              const barPct = Math.round((day.submissions / maxWeeklySubmissions) * 100);
              return (
                <div
                  key={day.date}
                  title={`${day.label}: ${day.solved} solved, ${day.submissions} runs`}
                  className="flex flex-1 flex-col items-center gap-1"
                >
                  <div className="flex h-6 w-full items-end rounded-sm bg-[#111111] p-0.5">
                    <div
                      className={cn(
                        "w-full rounded-[1px]",
                        day.solved > 0
                          ? "bg-[#91A58C]"
                          : day.submissions > 0
                            ? "bg-[#C6B99F]/70"
                            : "bg-transparent"
                      )}
                      style={{ height: `${Math.max(day.submissions > 0 ? 24 : 0, barPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </InteractiveCard>

        <InteractiveCard padding="md">
          <div className="flex items-center justify-between text-xs text-[#999999]">
            <span>Topics Needing Practice</span>
            <Compass className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
          </div>
          {initialStats.weakestTopics.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {initialStats.weakestTopics.slice(0, 3).map((wt) => (
                <button
                  key={wt.topicSlug}
                  type="button"
                  onClick={() => handleSelectTopicChip(wt.topicSlug)}
                  className="rounded border border-[#C6A56B]/40 bg-[#C6A56B]/10 px-2 py-1 text-[11px] font-medium text-[#C6A56B] hover:border-[#C6B99F]"
                >
                  {wt.topicName}
                  {wt.averagePassRate !== null
                    ? ` (${Math.round(wt.averagePassRate * 100)}%)`
                    : ""}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs leading-relaxed text-[#999999]">
              Weak topics appear automatically once you submit solutions across topics.
            </p>
          )}
        </InteractiveCard>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292929] pb-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "recommended", label: "Recommended For You", icon: Sparkles },
              { id: "all", label: `All Problems (${initialStats.totalAvailable.toLocaleString()})`, icon: Code2 },
              { id: "topics", label: "Topic Explorer (25)", icon: Layers },
              { id: "daily", label: "Daily Challenge", icon: Flame },
              { id: "recent", label: "Recently Added", icon: Clock },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-[#C6B99F] bg-[#C6B99F] text-[#0B0B0B]"
                    : "border-[#292929] bg-[#171717] text-[#999999] hover:text-[#F5F3EE]"
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <Link
          href="/arena?challenge=valid-config-brackets"
          className="text-xs text-[#8E8C86] hover:text-[#C6B99F]"
        >
          Legacy Benchmark Tasks →
        </Link>
      </div>

      {/* Filter Controls (Shown for Recommended, All Problems, Recent) */}
      {(activeTab === "recommended" || activeTab === "all" || activeTab === "recent") && (
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#292929] bg-[#171717] p-4 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8C86]"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search problem title or description..."
              aria-label="Search coding problems"
              className="h-9 w-full rounded-md border border-[#292929] bg-[#111111] pl-9 pr-3 text-xs text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) => {
                setDifficultyFilter(e.target.value as "all" | "Easy" | "Medium");
                setPage(1);
              }}
              className="h-9 w-full rounded-md border border-[#292929] bg-[#111111] px-2.5 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
            >
              <option value="all">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by topic"
              value={topicFilter}
              onChange={(e) => {
                setTopicFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-md border border-[#292929] bg-[#111111] px-2.5 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
            >
              <option value="all">All 25 Topics</option>
              {initialTopics.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name} ({t.problemCount})
                </option>
              ))}
            </select>
          </div>

          {activeTab !== "recommended" && (
            <>
              <div className="md:col-span-2">
                <select
                  aria-label="Filter by completion status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(
                      e.target.value as "all" | "solved" | "attempted" | "unsolved"
                    );
                    setPage(1);
                  }}
                  className="h-9 w-full rounded-md border border-[#292929] bg-[#111111] px-2.5 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="unsolved">Unsolved</option>
                  <option value="attempted">Attempted</option>
                  <option value="solved">Solved</option>
                </select>
              </div>

              <div className="md:col-span-2 flex gap-2">
                <select
                  aria-label="Filter by source"
                  value={sourceFilter}
                  onChange={(e) => {
                    setSourceFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 w-full rounded-md border border-[#292929] bg-[#111111] px-2.5 text-xs text-[#F5F3EE] focus:border-[#C6B99F] focus:outline-none"
                >
                  {SOURCE_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 1: Recommended For You */}
      {activeTab === "recommended" && (
        <div className="space-y-4">
          {filteredRecommendations.length === 0 ? (
            <div className="rounded-lg border border-[#292929] bg-[#171717] p-8 text-center">
              <p className="text-sm font-medium text-[#F5F3EE]">
                No personalized recommendations match your current filter.
              </p>
              <p className="mt-1 text-xs text-[#999999]">
                Clear your search or filters, or browse All Problems to explore the full bank.
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={handleResetFilters}>
                  Reset Filters
                </Button>
                <Button type="button" variant="default" size="sm" onClick={() => setActiveTab("all")}>
                  Browse All Problems
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              {filteredRecommendations.map((rec) => (
                <div
                  key={rec.problemId}
                  className="flex flex-col justify-between rounded-lg border border-[#292929] bg-[#171717] p-4 transition-colors hover:border-[#C6B99F]/50"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-[#C6B99F]">
                            #{rec.rank} Pick
                          </span>
                          <DifficultyBadge difficulty={rec.difficulty} />
                          <span className="text-[11px] text-[#8E8C86]">
                            {rec.sourcePlatform}
                          </span>
                        </div>
                        <h2 className="mt-1.5 font-display text-lg font-semibold text-[#F5F3EE]">
                          {rec.title}
                        </h2>
                      </div>
                      <Link
                        href={`/arena?problem=${encodeURIComponent(rec.slug)}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#C6B99F] px-3 py-1.5 text-xs font-semibold text-[#0B0B0B] hover:bg-[#D5CBB4]"
                      >
                        <span>Solve</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {rec.topics.slice(0, 4).map((t) => (
                        <span
                          key={t.topicSlug}
                          className="rounded border border-[#292929] bg-[#111111] px-2 py-0.5 text-[11px] text-[#999999]"
                        >
                          {t.topicName}
                        </span>
                      ))}
                    </div>

                    <div className="rounded-md border border-[#292929] bg-[#111111] p-3 text-xs leading-relaxed text-[#F5F3EE]">
                      <span className="block text-[10px] font-medium uppercase tracking-[0.06em] text-[#C6B99F]">
                        Why this problem is recommended
                      </span>
                      <p className="mt-1 text-[#999999]">{rec.whyRecommended}</p>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="rounded border border-[#292929] bg-[#1D1D1D] px-3 py-2 text-xs">
                        <span className="block text-[10px] uppercase text-[#8E8C86]">
                          Target Skill
                        </span>
                        <span className="font-medium text-[#F5F3EE]">
                          {rec.targetSkill} ({rec.currentProficiency}%)
                        </span>
                      </div>
                      <div className="rounded border border-[#292929] bg-[#1D1D1D] px-3 py-2 text-xs">
                        <span className="block text-[10px] uppercase text-[#8E8C86]">
                          Learning Objective
                        </span>
                        <span className="text-[#999999]">{rec.learningObjective}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Topic Explorer (25 Canonical Topics) */}
      {activeTab === "topics" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {initialTopics.map((topic) => (
            <button
              key={topic.slug}
              type="button"
              onClick={() => handleSelectTopicChip(topic.slug)}
              className="flex flex-col justify-between rounded-lg border border-[#292929] bg-[#171717] p-4 text-left transition-colors hover:border-[#C6B99F]/60"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-[#F5F3EE]">
                    {topic.name}
                  </span>
                  {topic.isWeakTopic ? (
                    <span className="rounded border border-[#C6A56B]/40 bg-[#C6A56B]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#C6A56B]">
                      Needs Practice
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-[#8E8C86]">
                      {topic.problemCount}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-[#999999]">
                  {topic.solvedCount} solved
                  {topic.proficiencyScore !== null
                    ? ` • ${topic.proficiencyScore}% verified`
                    : ` • ${topic.twinDomain}`}
                </p>
              </div>
              <div className="mt-3">
                <ProgressBar
                  value={topic.proficiencyScore ?? 0}
                  tone={topic.isWeakTopic ? "champagne" : "sage"}
                />
              </div>
            </button>
          ))}
        </div>
      )}

      {/* TAB 3: Daily Challenge */}
      {activeTab === "daily" && (
        <div className="rounded-lg border border-[#292929] bg-[#171717] p-6">
          {initialDailyProblem ? (
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-[#C6B99F]/40 bg-[#C6B99F]/10 px-2 py-0.5 text-[11px] font-medium text-[#C6B99F]">
                    Today&apos;s Challenge
                  </span>
                  <DifficultyBadge difficulty={initialDailyProblem.difficulty} />
                  <span className="text-xs text-[#8E8C86]">
                    {initialDailyProblem.sourcePlatform}
                  </span>
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#F5F3EE]">
                  {initialDailyProblem.title}
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {initialDailyProblem.topics.map((t) => (
                    <span
                      key={t.topicSlug}
                      className="rounded border border-[#292929] bg-[#111111] px-2 py-0.5 text-xs text-[#999999]"
                    >
                      {t.topicName}
                    </span>
                  ))}
                </div>
              </div>

              <Link
                href={`/arena?problem=${encodeURIComponent(initialDailyProblem.slug)}`}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#C6B99F] px-5 py-2.5 text-xs font-semibold text-[#0B0B0B] hover:bg-[#D5CBB4]"
              >
                <span>Open Daily Challenge</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="text-center text-sm text-[#999999]">
              No daily challenge featured today—pick any problem from All Problems.
            </div>
          )}
        </div>
      )}

      {/* TAB 4 & 5: All Problems & Recently Added Paginated List */}
      {(activeTab === "all" || activeTab === "recent") && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#999999]">
            <span>
              Showing <strong className="text-[#F5F3EE]">{problems.length}</strong> of{" "}
              <strong className="text-[#F5F3EE]">{total.toLocaleString()}</strong> verified runnable problems
            </span>

            {activeTab === "all" && (
              <div className="flex items-center gap-2">
                <label htmlFor="arena-sort" className="text-[#8E8C86]">
                  Sort:
                </label>
                <select
                  id="arena-sort"
                  value={sortOrder}
                  onChange={(e) => {
                    setSortOrder(
                      e.target.value as "default" | "title" | "difficulty" | "recent"
                    );
                    setPage(1);
                  }}
                  className="h-8 rounded border border-[#292929] bg-[#171717] px-2 text-xs text-[#F5F3EE]"
                >
                  <option value="default">Recommended Order</option>
                  <option value="difficulty">Difficulty (Easy First)</option>
                  <option value="title">Title (A–Z)</option>
                  <option value="recent">Recently Added</option>
                </select>
              </div>
            )}
          </div>

          {loadingList ? (
            <div className="flex items-center justify-center gap-2 rounded-lg border border-[#292929] bg-[#171717] py-12 text-xs text-[#999999]">
              <Loader2 className="h-4 w-4 animate-spin text-[#C6B99F]" />
              <span>Loading problems...</span>
            </div>
          ) : problems.length === 0 ? (
            <div className="rounded-lg border border-[#292929] bg-[#171717] p-8 text-center">
              <BookOpen className="mx-auto h-6 w-6 text-[#8E8C86]" />
              <p className="mt-2 text-sm font-medium text-[#F5F3EE]">
                No problems match your filters.
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={handleResetFilters}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-[#292929] overflow-hidden rounded-lg border border-[#292929] bg-[#171717]">
              {problems.map((prob) => (
                <div
                  key={prob.id}
                  className="flex flex-col justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-[#1D1D1D] md:flex-row md:items-center"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusIndicator status={prob.userStatus} />
                      <Link
                        href={`/arena?problem=${encodeURIComponent(prob.slug)}`}
                        className="truncate font-display text-sm font-semibold text-[#F5F3EE] hover:text-[#C6B99F]"
                      >
                        {prob.title}
                      </Link>
                      <DifficultyBadge difficulty={prob.difficulty} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8E8C86]">
                      {prob.topics.slice(0, 3).map((t) => (
                        <button
                          key={t.topicSlug}
                          type="button"
                          onClick={() => handleSelectTopicChip(t.topicSlug)}
                          className="rounded border border-[#292929] bg-[#111111] px-2 py-0.5 text-[#999999] hover:border-[#C6B99F]"
                        >
                          {t.topicName}
                        </button>
                      ))}
                      <span>• {prob.sourcePlatform}</span>
                      {typeof prob.estimatedMinutes === "number" && (
                        <span>• ~{prob.estimatedMinutes} min</span>
                      )}
                      {typeof prob.acceptanceRate === "number" && (
                        <span>• {Math.round(prob.acceptanceRate)}% acceptance</span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={prob.originalUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="Open original problem source"
                      className="rounded border border-[#292929] bg-[#111111] p-1.5 text-[#8E8C86] hover:text-[#C6B99F]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <Link
                      href={`/arena?problem=${encodeURIComponent(prob.slug)}`}
                      className="inline-flex items-center gap-1.5 rounded border border-[#292929] bg-[#111111] px-3 py-1.5 text-xs font-medium text-[#F5F3EE] hover:border-[#C6B99F] hover:text-[#C6B99F]"
                    >
                      <span>{prob.userStatus === "solved" ? "Review" : "Solve"}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-[#999999]">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1 || loadingList}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages || loadingList}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DifficultyBadge({ difficulty }: { difficulty: string }) {
  return (
    <span
      className={cn(
        "rounded border px-2 py-0.5 text-[11px] font-medium",
        difficulty === "Hard"
          ? "border-[#C77D75]/40 bg-[#C77D75]/10 text-[#C77D75]"
          : difficulty === "Easy"
            ? "border-[#91A58C]/40 bg-[#91A58C]/10 text-[#91A58C]"
            : "border-[#C6A56B]/40 bg-[#C6A56B]/10 text-[#C6A56B]"
      )}
    >
      {difficulty}
    </span>
  );
}

function StatusIndicator({ status }: { status: string }) {
  if (status === "solved") {
    return (
      <span title="Solved" className="text-[#91A58C]">
        <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} />
      </span>
    );
  }
  if (status === "attempted") {
    return (
      <span
        title="Attempted"
        className="inline-block h-2.5 w-2.5 rounded-full bg-[#C6A56B]"
      />
    );
  }
  return (
    <span
      title="Unsolved"
      className="inline-block h-2.5 w-2.5 rounded-full border border-[#8E8C86]"
    />
  );
}
