"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Activity,
  Award,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  FolderGit2,
  Globe,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import {
  EvidenceSourceBreakdown,
  VerificationSplitBar,
} from "@/components/charts/AnalyticsCharts";
import { ReadinessRing } from "@/components/charts/ReadinessRing";
import { SkillRadarChart } from "@/components/charts/SkillRadarChart";
import { BrandIcon } from "@/components/brand/BrandIcons";
import ScrollReveal from "@/components/ScrollReveal";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { IntegrationSyncBanner } from "@/components/ui/IntegrationSyncBanner";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { ProgressBar } from "@/components/ui/progress";
import {
  PageHeading,
} from "@/components/ui/Typography";
import { useIntegrationSync } from "@/hooks/useIntegrationSync";
import { MOTION_SPRING } from "@/lib/motion/tokens";
import { staggerContainer, staggerItem } from "@/lib/motion/variants";
import { getSyncStateLabel, isSyncInProgress } from "@/lib/sync/lifecycle";
import type { TwinDashboardSnapshot } from "@/lib/twin/engine";
import { cn } from "@/lib/utils";

interface DigitalTwinProfileViewProps {
  initialSnapshot: TwinDashboardSnapshot;
}

type SkillStatusFilter = "all" | "Verified" | "Inferred" | "Unverified";

function ArtifactTypeIcon({
  type,
  size = 15,
}: {
  type: string;
  size?: number;
}) {
  if (type === "github_repo") {
    return <BrandIcon name="github" size={size} className="text-[#C6B99F]" />;
  }
  if (type === "resume") {
    return <FileText style={{ width: size, height: size }} strokeWidth={1.6} />;
  }
  if (type === "certificate") {
    return <Award style={{ width: size, height: size }} strokeWidth={1.6} />;
  }
  return <Code2 style={{ width: size, height: size }} strokeWidth={1.6} />;
}

export function DigitalTwinProfileView({
  initialSnapshot,
}: DigitalTwinProfileViewProps) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [statusFilter, setStatusFilter] = useState<SkillStatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedPublic, setCopiedPublic] = useState(false);

  const { records: syncRecords, runSync } = useIntegrationSync({
    platforms: ["digital_twin"],
    initialSeeds: {
      digital_twin: {
        lastSyncedAt: initialSnapshot.twin.lastSyncedAt,
        lastSyncedCount: initialSnapshot.counts.skillsCount,
        lastSyncedSummary: `${initialSnapshot.counts.skillsCount} skills backed by ${initialSnapshot.counts.evidenceCount} work items`,
      },
    },
  });

  const syncing = isSyncInProgress(syncRecords.digital_twin.state);

  const verifiedCount = useMemo(
    () => snapshot.skills.filter((s) => s.verificationStatus === "Verified").length,
    [snapshot.skills]
  );
  const inferredCount = useMemo(
    () => snapshot.skills.filter((s) => s.verificationStatus === "Inferred").length,
    [snapshot.skills]
  );
  const unverifiedCount = Math.max(
    0,
    snapshot.skills.length - verifiedCount - inferredCount
  );

  const resumeCount = useMemo(
    () => snapshot.artifacts.filter((a) => a.type === "resume").length,
    [snapshot.artifacts]
  );

  const verifiedArtifactsCount = useMemo(
    () => snapshot.artifacts.filter((a) => a.verified).length,
    [snapshot.artifacts]
  );
  const pendingReviewArtifactsCount = Math.max(
    0,
    snapshot.artifacts.length - verifiedArtifactsCount
  );

  const filteredSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return snapshot.skills.filter((skill) => {
      if (statusFilter !== "all" && skill.verificationStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        skill.name.toLowerCase().includes(q) ||
        skill.domain.toLowerCase().includes(q)
      );
    });
  }, [snapshot.skills, statusFilter, searchQuery]);

  async function handleRecalculate() {
    await runSync(
      "digital_twin",
      async ({ signal, setStage }) => {
        setStage("connecting", "Reading uploaded resume, repos, and tests...");
        const res = await fetch("/api/twin/recalculate", {
          method: "POST",
          signal,
        });
        setStage("syncing", "Recalculating domain scores and provenance links...");
        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          throw new Error(json.error || "Unable to update Digital Twin scores.");
        }
        setStage("processing", "Saving updated Digital Twin snapshot...");
        const data = (await res.json()) as {
          snapshot: TwinDashboardSnapshot;
        };
        if (data.snapshot) {
          setSnapshot(data.snapshot);
        }
        return data.snapshot;
      },
      {
        timeoutMs: 45_000,
        syncedCount: (snap) => snap?.counts.skillsCount ?? 0,
        completedMessage: (snap) =>
          snap
            ? `Digital Twin updated: Overall ${snap.twin.overallScore}/100 · Readiness ${snap.twin.readinessScore}%.`
            : "Digital Twin updated.",
      }
    );
  }

  async function handleCopyPublicUrl() {
    if (!snapshot.user.publicHandle || typeof window === "undefined") return;
    const url = `${window.location.origin}/twin/${snapshot.user.publicHandle}`;
    await navigator.clipboard.writeText(url);
    setCopiedPublic(true);
    setTimeout(() => setCopiedPublic(false), 2000);
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Twin Intelligence Hero */}
      <motion.section variants={staggerItem}>
        <InteractiveCard padding="lg" featured>
          <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-center">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="champagne" dot>
                  Digital Twin {snapshot.twin.version}
                </Badge>
                <Badge
                  variant={snapshot.user.isPublic ? "verified" : "neutral"}
                  dot
                >
                  {snapshot.user.isPublic ? (
                    <span className="inline-flex items-center gap-1">
                      <Globe className="h-3 w-3" />
                      Public Profile Enabled
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      Private Profile
                    </span>
                  )}
                </Badge>
                {snapshot.twin.lastSyncedAt && (
                  <span className="text-[11px] text-[#8E8C86]">
                    Updated{" "}
                    {new Date(snapshot.twin.lastSyncedAt).toLocaleDateString(
                      "en-US",
                      { month: "short", day: "numeric" }
                    )}
                  </span>
                )}
              </div>

              <div>
                <PageHeading as="h1">{snapshot.user.name}</PageHeading>
                <ScrollReveal
                  as="p"
                  mode="enter"
                  splitBy="words"
                  effect="fade"
                  enableBlur
                  blurStrength={2}
                  baseOpacity={0.35}
                  duration={0.45}
                  stagger={0.02}
                  containerClassName="mt-1"
                  textClassName="font-editorial text-lg font-normal leading-[1.45] tracking-normal text-[#C6B99F]"
                >
                  {snapshot.user.headline || snapshot.user.targetRole}
                </ScrollReveal>
                <p className="mt-1 font-mono text-xs text-[#999999]">
                  Target Role:{" "}
                  <span className="text-[#F5F3EE]">
                    {snapshot.user.targetRole}
                  </span>{" "}
                  · {snapshot.counts.skillsCount} tracked skills ·{" "}
                  {snapshot.counts.evidenceCount} proof artifacts
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={handleRecalculate}
                  disabled={syncing}
                >
                  <RefreshCw
                    className={cn("h-3.5 w-3.5", syncing && "animate-spin")}
                    strokeWidth={1.6}
                  />
                  {syncing
                    ? getSyncStateLabel(syncRecords.digital_twin.state)
                    : "Refresh Profile"}
                </Button>

                {snapshot.user.isPublic && snapshot.user.publicHandle ? (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleCopyPublicUrl}
                    >
                      {copiedPublic ? (
                        <Check className="h-3.5 w-3.5 text-[#91A58C]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedPublic ? "Link Copied" : "Copy Share Link"}
                    </Button>
                    <Link
                      href={`/twin/${snapshot.user.publicHandle}`}
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
                    >
                      View Public Page
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </>
                ) : (
                  <Link
                    href="/settings"
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                  >
                    Manage Sharing in Settings
                  </Link>
                )}
              </div>
            </div>

            {/* Dual Precision Gauges */}
            <div className="flex flex-wrap items-center gap-5 self-start rounded-xl border border-[#292929] bg-[#111111]/90 px-5 py-4 xl:self-auto">
              <ReadinessRing
                value={snapshot.twin.overallScore}
                suffix="/100"
                label="Skill Index"
                size={126}
                strokeWidth={9}
              />
              <div className="hidden h-20 w-px bg-[#292929] sm:block" />
              <ReadinessRing
                value={snapshot.twin.readinessScore}
                suffix="%"
                label="Role Match"
                size={126}
                strokeWidth={9}
                tone={snapshot.twin.readinessScore >= 75 ? "sage" : "champagne"}
              />
            </div>
          </div>
        </InteractiveCard>
      </motion.section>

      <IntegrationSyncBanner
        record={syncRecords.digital_twin}
        onRetry={() => void handleRecalculate()}
      />

      {/* Radar + Growth Visualization */}
      <motion.section variants={staggerItem}>
        <SkillRadarChart
          domains={snapshot.domains}
          growthSeries={snapshot.growthSeries}
          ownerLabel={snapshot.user.name}
        />
      </motion.section>

      {/* Six Canonical Engineering Domains */}
      <motion.section variants={staggerItem}>
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
                Six Engineering Domains
              </h2>
              <p className="text-xs text-[#8E8C86]">
                Domain averages and verified skill coverage for your target role
              </p>
            </div>
            <Badge variant="champagne">
              {verifiedCount}/{snapshot.counts.skillsCount} tested skills
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {snapshot.domains.map((domain) => {
              const meetsTarget =
                domain.skillCount > 0 && domain.score >= domain.benchmark;
              return (
                <div
                  key={domain.domain}
                  className="rounded-lg border border-[#292929] bg-[#111111] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-[#F5F3EE]">
                      {domain.domain}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#C6B99F]">
                      {domain.skillCount > 0 ? `${domain.score}/100` : "No data"}
                    </span>
                  </div>
                  <ProgressBar
                    value={domain.score}
                    tone={
                      meetsTarget
                        ? "sage"
                        : domain.score > 0
                          ? "champagne"
                          : "warning"
                    }
                    className="mt-3"
                  />
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#8E8C86]">
                    <span>Target Goal: {domain.benchmark}</span>
                    <span>
                      {domain.verifiedCount} tested of {domain.skillCount}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </motion.section>

      {/* Evidence-Backed Skills & Competencies */}
      <motion.section variants={staggerItem}>
        <Card padding="lg" className="space-y-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
                Skills &amp; Evidence Provenance
              </h2>
              <p className="text-xs text-[#8E8C86]">
                Every score clearly separates tested capability from work signals
                or self-reported claims
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8C86]"
                  strokeWidth={1.6}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter skills..."
                  aria-label="Filter skills by name or domain"
                  className="h-8 w-44 rounded-md border border-[#292929] bg-[#111111] pl-8 pr-3 text-xs text-[#F5F3EE] placeholder:text-[#8E8C86] focus:border-[#C6B99F] focus:outline-none"
                />
              </div>

              <div
                role="tablist"
                aria-label="Filter skills by proof status"
                className="inline-flex rounded-lg border border-[#292929] bg-[#111111] p-1"
              >
                {(
                  [
                    { key: "all", label: "All" },
                    { key: "Verified", label: "Tested" },
                    { key: "Inferred", label: "From Work" },
                    { key: "Unverified", label: "Unverified" },
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(tab.key)}
                      className={cn(
                        "relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                        active
                          ? "text-[#0B0B0B]"
                          : "text-[#8E8C86] hover:text-[#F5F3EE]"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="twin-skill-filter-pill"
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
          </div>

          <VerificationSplitBar
            verified={verifiedCount}
            inferred={inferredCount}
            unverified={unverifiedCount}
          />

          {filteredSkills.length === 0 ? (
            <EmptyState
              compact
              icon={SlidersHorizontal}
              title="No skills match this filter"
              description="Try clearing your search filter or complete a coding test to verify additional skills."
              action={
                statusFilter !== "all" || searchQuery ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setStatusFilter("all");
                      setSearchQuery("");
                    }}
                  >
                    Reset Filters
                  </Button>
                ) : (
                  <Link
                    href="/onboarding"
                    className={buttonVariants({ variant: "default", size: "sm" })}
                  >
                    Upload Work
                  </Link>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
              {filteredSkills.map((skill) => (
                <div
                  key={skill.id}
                  className="rounded-lg border border-[#292929] bg-[#111111] p-3.5 transition-colors hover:border-[#3A3A3A]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-semibold text-[#F5F3EE]">
                          {skill.name}
                        </span>
                        <Badge
                          variant={
                            skill.verificationStatus === "Verified"
                              ? "verified"
                              : skill.verificationStatus === "Inferred"
                                ? "champagne"
                                : "neutral"
                          }
                          dot
                        >
                          {skill.verificationStatus === "Verified"
                            ? "Tested"
                            : skill.verificationStatus === "Inferred"
                              ? "From Work"
                              : "Self-Reported"}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#8E8C86]">
                        {skill.domain} · Target {skill.targetBenchmark}
                      </p>
                    </div>

                    <div className="text-right font-mono">
                      <span className="text-lg font-semibold tabular-nums text-[#F5F3EE]">
                        {skill.score}
                      </span>
                      <span className="text-xs text-[#8E8C86]">/100</span>
                    </div>
                  </div>

                  <ProgressBar
                    value={skill.score}
                    tone={
                      skill.score >= skill.targetBenchmark
                        ? "sage"
                        : skill.score >= 55
                          ? "champagne"
                          : "warning"
                    }
                    className="mt-2.5"
                  />

                  {skill.rationale && (
                    <p className="mt-2 text-xs leading-relaxed text-[#999999]">
                      {skill.rationale}
                    </p>
                  )}

                  {skill.artifacts.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#292929] pt-2">
                      {skill.artifacts.slice(0, 3).map((art) => (
                        <span
                          key={art.id}
                          className="inline-flex items-center gap-1.5 rounded border border-[#292929] bg-[#171717] px-2 py-0.5 text-[10px] text-[#D8D4CC]"
                        >
                          <ArtifactTypeIcon type={art.type} size={11} />
                          <span className="max-w-[160px] truncate">
                            {art.title}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </motion.section>

      {/* Bottom Row: Evidence & Verification Portfolio (7 cols) + Activity Timeline (5 cols) */}
      <motion.section
        variants={staggerItem}
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        <Card padding="md" className="space-y-4 lg:col-span-7">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#F5F3EE]">
                <FolderGit2 className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                Evidence &amp; Proof Sources
              </h2>
              <p className="mt-0.5 text-xs text-[#8E8C86]">
                {verifiedArtifactsCount} verified · {pendingReviewArtifactsCount}{" "}
                pending review
              </p>
            </div>
            <Link
              href="/onboarding"
              className="text-xs font-medium text-[#C6B99F] hover:underline"
            >
              Add Proof →
            </Link>
          </div>

          <EvidenceSourceBreakdown
            repos={snapshot.counts.reposCount}
            projects={snapshot.counts.projectsCount}
            certificates={snapshot.counts.certificatesCount}
            resumes={resumeCount}
          />

          {snapshot.artifacts.length === 0 ? (
            <EmptyState
              compact
              icon={Award}
              title="No uploaded work items yet"
              description="Upload your resume, connect GitHub repositories, or add projects and certificates to back your Digital Twin skills."
              action={
                <Link
                  href="/onboarding"
                  className={buttonVariants({ variant: "default", size: "sm" })}
                >
                  Upload Proof
                </Link>
              }
            />
          ) : (
            <div className="space-y-2">
              {snapshot.artifacts.slice(0, 8).map((art) => (
                <div
                  key={art.id}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-[#292929] bg-[#111111] p-3 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#292929] bg-[#171717] text-[#C6B99F]">
                      <ArtifactTypeIcon type={art.type} size={15} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-xs font-semibold text-[#F5F3EE]">
                          {art.title}
                        </span>
                        <Badge variant={art.verified ? "verified" : "warning"}>
                          {art.verified ? "Verified" : "Pending Review"}
                        </Badge>
                      </div>
                      {art.subtitle && (
                        <p className="mt-0.5 truncate text-[11px] text-[#8E8C86]">
                          {art.subtitle}
                        </p>
                      )}
                      {art.techStack.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {art.techStack.slice(0, 4).map((tech) => (
                            <span
                              key={tech}
                              className="rounded border border-[#292929] bg-[#171717] px-1.5 py-0.5 font-mono text-[10px] text-[#999999]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {art.sourceUrl && (
                    <a
                      href={art.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#C6B99F] hover:underline"
                    >
                      Open
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card padding="md" className="space-y-3.5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#F5F3EE]">
                <Activity className="h-4 w-4 text-[#C6B99F]" strokeWidth={1.6} />
                Twin Activity Timeline
              </h2>
              <p className="mt-0.5 text-xs text-[#8E8C86]">
                Chronological updates to your verified profile
              </p>
            </div>
            <Link
              href="/arena"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C6B99F] hover:underline"
            >
              <Code2 className="h-3.5 w-3.5" />
              Arena
            </Link>
          </div>

          {snapshot.activityFeed.length === 0 ? (
            <EmptyState
              compact
              icon={ShieldCheck}
              title="No timeline events recorded yet"
              description="Profile refreshes, coding runs, and interview scores will appear chronologically here."
            />
          ) : (
            <ol className="relative space-y-3 pl-5 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-[#292929] before:content-['']">
              {snapshot.activityFeed.slice(0, 10).map((evt) => (
                <li
                  key={evt.id}
                  className="relative rounded-lg border border-[#292929] bg-[#111111] p-3 text-xs"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[18px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[#171717] bg-[#C6B99F]"
                  />
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium text-[#F5F3EE]">
                      {evt.title}
                    </span>
                    {typeof evt.scoreDelta === "number" && evt.scoreDelta !== 0 && (
                      <Badge
                        variant={evt.scoreDelta > 0 ? "verified" : "warning"}
                      >
                        {evt.scoreDelta > 0 ? `+${evt.scoreDelta}` : evt.scoreDelta}
                      </Badge>
                    )}
                  </div>
                  {evt.description && (
                    <p className="mt-1 text-[11px] leading-relaxed text-[#999999]">
                      {evt.description}
                    </p>
                  )}
                  <p className="mt-1.5 font-mono text-[10px] text-[#8E8C86]">
                    {new Date(evt.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </motion.section>
    </motion.div>
  );
}
