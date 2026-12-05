"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Award,
  Check,
  Copy,
  ExternalLink,
  FolderGit2,
  GitBranch,
  Layers,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { ReadinessRing } from "@/components/charts/ReadinessRing";
import { SkillRadarChart } from "@/components/charts/SkillRadarChart";
import type { TwinDashboardSnapshot } from "@/lib/twin/engine";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "Verified" | "Inferred" | "Unverified";

export function DigitalTwinProfileView({
  initialSnapshot,
}: {
  initialSnapshot: TwinDashboardSnapshot;
}) {
  const [snapshot, setSnapshot] =
    useState<TwinDashboardSnapshot>(initialSnapshot);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [recalculating, setRecalculating] = useState(false);
  const [copiedPublic, setCopiedPublic] = useState(false);

  async function handleRecalculate() {
    setRecalculating(true);
    try {
      const res = await fetch("/api/twin/recalculate", { method: "POST" });
      if (res.ok) {
        const next: TwinDashboardSnapshot = await res.json();
        setSnapshot(next);
      }
    } finally {
      setRecalculating(false);
    }
  }

  function handleCopyPublicUrl() {
    if (!snapshot.user.publicHandle) return;
    const url = `${window.location.origin}/twin/${snapshot.user.publicHandle}`;
    navigator.clipboard?.writeText(url);
    setCopiedPublic(true);
    setTimeout(() => setCopiedPublic(false), 1800);
  }

  const filteredSkills = snapshot.skills.filter((skill) => {
    const matchesStatus =
      statusFilter === "all" || skill.verificationStatus === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      skill.name.toLowerCase().includes(q) ||
      skill.domain.toLowerCase().includes(q) ||
      skill.artifacts.some((a) => a.title.toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  const portfolioArtifacts = snapshot.artifacts.filter(
    (a) => a.type === "project" || a.type === "github_repo" || a.type === "certificate"
  );

  const initials = snapshot.user.name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      {/* 1. Profile Header + Overall Score Ring */}
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-lg border border-[#292929] bg-[#171717] p-6"
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-[#C6B99F]/50 bg-[#1D1D1D] font-display text-xl font-semibold text-[#C6B99F]">
              {initials || "C"}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F5F3EE]">
                  {snapshot.user.name}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded border border-[#292929] bg-[#1D1D1D] px-2.5 py-0.5 text-[11px] font-medium text-[#C6B99F]">
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>
                    Digital Twin {snapshot.twin.version}
                  </span>
                </span>
              </div>

              <p className="text-sm text-[#999999]">
                {snapshot.user.headline || snapshot.user.targetRole}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#999999]">
                <span className="inline-flex items-center gap-1.5">
                  <Layers
                    className="h-3.5 w-3.5 text-[#C6B99F]"
                    strokeWidth={1.6}
                  />
                  <span>{snapshot.counts.skillsCount} Tracked Skills</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FolderGit2
                    className="h-3.5 w-3.5 text-[#C6B99F]"
                    strokeWidth={1.6}
                  />
                  <span>
                    {snapshot.counts.projectsCount + snapshot.counts.reposCount}{" "}
                    Projects &amp; Repos
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Award
                    className="h-3.5 w-3.5 text-[#91A58C]"
                    strokeWidth={1.6}
                  />
                  <span>
                    {snapshot.counts.certificatesCount} Certifications
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={recalculating}
                  onClick={handleRecalculate}
                >
                  <RefreshCw
                    className={cn(
                      "h-3.5 w-3.5",
                      recalculating && "animate-spin"
                    )}
                    strokeWidth={1.6}
                  />
                  <span>{recalculating ? "Syncing..." : "Recalculate Twin"}</span>
                </Button>

                {snapshot.user.isPublic && snapshot.user.publicHandle ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCopyPublicUrl}
                    >
                      {copiedPublic ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#91A58C]" />
                          <span>Link Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Public Link</span>
                        </>
                      )}
                    </Button>
                    <Link
                      href={`/twin/${snapshot.user.publicHandle}`}
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "sm" })
                      )}
                    >
                      <span>View Public Page</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </>
                ) : (
                  <Link
                    href="/settings"
                    className={cn(
                      buttonVariants({ variant: "ghost", size: "sm" })
                    )}
                  >
                    <span>Enable Public Profile in Settings</span>
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5 self-start rounded-lg border border-[#292929] bg-[#111111] p-4 lg:self-auto">
            <ReadinessRing
              value={snapshot.twin.overallScore}
              label="Overall"
              size={112}
              strokeWidth={8}
              suffix=""
            />
            <div className="space-y-1">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
                Competency Index
              </p>
              <p className="font-display text-base font-semibold text-[#F5F3EE]">
                Readiness: {snapshot.twin.readinessScore}%
              </p>
              <p className="text-xs text-[#999999]">
                Target: {snapshot.user.targetRole}
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 2 & 3. Skill Radar Chart + 6 Technical Skill Categories */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SkillRadarChart
            domains={snapshot.domains}
            growthSeries={snapshot.growthSeries}
            ownerLabel={snapshot.user.name}
          />
        </div>

        <section className="flex flex-col justify-between gap-4 rounded-lg border border-[#292929] bg-[#171717] p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
              Technical Skill Categories
            </h2>
            <span className="font-mono text-xs text-[#C6B99F]">
              6 Core Domains
            </span>
          </div>

          <div className="space-y-4">
            {snapshot.domains.map((dom) => (
              <div key={dom.domain} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#F5F3EE]">
                    {dom.domain}
                  </span>
                  <span className="font-mono tabular-nums text-[#C6B99F]">
                    {dom.score}%
                  </span>
                </div>
                <ProgressBar
                  value={dom.score}
                  tone={dom.verifiedCount > 0 ? "sage" : "champagne"}
                />
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 4. Filterable Evidence-Backed Skills Provenance Ledger */}
      <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
              Evidence-Backed Skills
            </h2>
            <p className="text-xs text-[#999999]">
              Skills traced directly to ingested resumes, repositories,
              projects, and assessments
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#707070]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter skills..."
                className="h-8 rounded-md border border-[#292929] bg-[#111111] pl-8 pr-3 text-xs text-[#F5F3EE] placeholder:text-[#707070] focus:border-[#C6B99F] focus:outline-none"
              />
            </div>

            <div className="inline-flex rounded-md border border-[#292929] bg-[#111111] p-1">
              {(["all", "Verified", "Inferred", "Unverified"] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={cn(
                      "rounded px-2.5 py-1 text-[11px] font-medium transition-colors",
                      statusFilter === tab
                        ? "bg-[#C6B99F] text-[#0B0B0B]"
                        : "text-[#999999] hover:text-[#F5F3EE]"
                    )}
                  >
                    {tab === "all" ? "All" : tab}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {filteredSkills.length === 0 ? (
          <div className="rounded-md border border-[#292929] bg-[#111111] p-6 text-center text-xs text-[#999999]">
            No matching skills found.{" "}
            <Link href="/onboarding" className="text-[#C6B99F] hover:underline">
              Ingest evidence in Onboarding
            </Link>{" "}
            to populate your ledger.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#292929] text-[11px] font-medium uppercase tracking-[0.06em] text-[#707070]">
                  <th className="py-2.5 pr-4">Skill</th>
                  <th className="py-2.5 px-4">Domain</th>
                  <th className="py-2.5 px-4">Competency</th>
                  <th className="py-2.5 px-4">Supporting Artifacts</th>
                  <th className="py-2.5 pl-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#292929]/70 text-xs">
                {filteredSkills.map((skill) => (
                  <tr
                    key={skill.id}
                    className="transition-colors hover:bg-[#1D1D1D]/50"
                  >
                    <td className="py-3 pr-4 font-medium text-[#F5F3EE]">
                      {skill.name}
                    </td>
                    <td className="py-3 px-4 text-[#999999]">{skill.domain}</td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#C6B99F]">
                      {skill.score}/100
                    </td>
                    <td className="py-3 px-4">
                      {skill.artifacts.length === 0 ? (
                        <span className="text-[#707070]">Declared only</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {skill.artifacts.map((art) => (
                            <span
                              key={art.id}
                              className="rounded border border-[#292929] bg-[#111111] px-2 py-0.5 text-[11px] text-[#F5F3EE]"
                            >
                              {art.title}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <span
                        className={cn(
                          "inline-flex rounded border px-2 py-0.5 text-[11px] font-medium",
                          skill.verificationStatus === "Verified"
                            ? "border-[#91A58C]/40 bg-[#91A58C]/10 text-[#91A58C]"
                            : skill.verificationStatus === "Inferred"
                              ? "border-[#C6B99F]/40 bg-[#C6B99F]/10 text-[#C6B99F]"
                              : "border-[#292929] bg-[#1D1D1D] text-[#707070]"
                        )}
                      >
                        {skill.verificationStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 5 & 6. Project Portfolio & Certifications + Digital Twin Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
              Project Portfolio &amp; Certifications
            </h2>
            <Link
              href="/onboarding"
              className="text-xs font-medium text-[#C6B99F] hover:underline"
            >
              Manage Evidence
            </Link>
          </div>

          {portfolioArtifacts.length === 0 ? (
            <div className="rounded-md border border-[#292929] bg-[#111111] p-6 text-center text-xs text-[#999999]">
              No repositories, projects, or certificates attached yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {portfolioArtifacts.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-md border border-[#292929] bg-[#111111] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded border border-[#292929] bg-[#171717] text-[#C6B99F]">
                      {item.type === "certificate" ? (
                        <Award className="h-4 w-4 text-[#91A58C]" />
                      ) : item.type === "github_repo" ? (
                        <GitBranch className="h-4 w-4" />
                      ) : (
                        <FolderGit2 className="h-4 w-4" />
                      )}
                    </div>
                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#999999] hover:text-[#C6B99F]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-[#F5F3EE]">
                      {item.title}
                    </h3>
                    {item.subtitle && (
                      <p className="mt-1 text-xs text-[#999999]">
                        {item.subtitle}
                      </p>
                    )}
                  </div>

                  {item.techStack.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.techStack.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-[#292929] bg-[#171717] px-2 py-0.5 font-mono text-[10px] text-[#999999]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F5F3EE]">
              Digital Twin Activity
            </h2>
            <span className="font-mono text-xs text-[#C6B99F]">
              {snapshot.activityFeed.length} events
            </span>
          </div>

          {snapshot.activityFeed.length === 0 ? (
            <div className="rounded-md border border-[#292929] bg-[#111111] p-6 text-center text-xs text-[#999999]">
              No Twin events logged yet.
            </div>
          ) : (
            <div className="relative space-y-4 pl-5 before:absolute before:bottom-2 before:left-1.5 before:top-2 before:w-px before:bg-[#292929]">
              {snapshot.activityFeed.map((evt, index) => (
                <div key={evt.id} className="relative">
                  <span
                    className={cn(
                      "absolute -left-[18px] top-1.5 h-2 w-2 rounded-full",
                      index === 0 ? "bg-[#C6B99F]" : "bg-[#707070]"
                    )}
                  />
                  <p className="text-xs font-medium text-[#F5F3EE]">
                    {evt.title}
                  </p>
                  {evt.description && (
                    <p className="mt-0.5 text-[11px] text-[#999999]">
                      {evt.description}
                    </p>
                  )}
                  <span className="mt-1 block font-mono text-[10px] text-[#707070]">
                    {new Date(evt.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Explicit Non-Accreditation Disclaimer */}
      <div className="flex items-start gap-3 rounded-md border border-[#292929] bg-[#171717] p-4">
        <ShieldAlert
          className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A56B]"
          strokeWidth={1.6}
        />
        <p className="text-xs leading-relaxed text-[#999999]">
          Capabl Digital Twin scores, readiness metrics, and evidence links are
          AI-assisted, artifact-backed platform evaluations — not formally
          accredited academic degrees or third-party certifications.
        </p>
      </div>
    </div>
  );
}
