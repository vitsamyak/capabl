"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import CountUp from "@/components/CountUp";
import ScrollReveal from "@/components/ScrollReveal";
import ShinyText from "@/components/ShinyText";
import { AmbientGradientBackground } from "@/components/backgrounds/AmbientGradientBackground";
import { BrandIcon } from "@/components/brand/BrandIcons";
import { PublicHeader } from "@/components/marketing/PublicHeader";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { ProgressBar } from "@/components/ui/progress";
import {
  EditorialText,
  EyebrowLabel,
  PageHeading,
  SectionTitle,
} from "@/components/ui/Typography";
import { MOTION_EASE, MOTION_SPRING } from "@/lib/motion/tokens";
import type { PublicTwinSnapshot } from "@/lib/twin/engine";
import { cn } from "@/lib/utils";

export function PublicTwinProfileView({ twin }: { twin: PublicTwinSnapshot }) {
  const [selectedDomain, setSelectedDomain] = useState<string>("all");

  const initials = twin.name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const availableDomains = useMemo(() => {
    const unique = Array.from(new Set(twin.skills.map((s) => s.domain)));
    return ["all", ...unique];
  }, [twin.skills]);

  const filteredSkills = useMemo(() => {
    if (selectedDomain === "all") return twin.skills.slice(0, 12);
    return twin.skills.filter((s) => s.domain === selectedDomain).slice(0, 12);
  }, [twin.skills, selectedDomain]);

  const verifiedSkillCount = twin.skills.filter(
    (s) => s.verificationStatus === "Verified"
  ).length;

  return (
    <div className="relative min-h-screen overflow-x-clip bg-transparent text-[#F5F3EE]">
      <AmbientGradientBackground position="top" intensity="subtle" />

      <PublicHeader
        navItems={[]}
        badgeLabel="Shared Profile"
        secondaryAction={{ label: "How It Works", href: "/about-project" }}
        primaryAction={{ label: "Build Your Twin", href: "/auth?tab=register" }}
        maxWidthClassName="max-w-5xl"
        layoutIdPrefix="public-twin-nav"
      />

      <main className="relative z-10 mx-auto max-w-5xl space-y-6 px-6 py-8">
        {/* Hero Identity Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: MOTION_EASE.editorial }}
        >
          <InteractiveCard featured padding="lg" className="space-y-6">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#C6B99F]/40 bg-[#1D1D1D] font-display text-xl font-semibold text-[#C6B99F] shadow-[inset_0_1px_0_rgba(198,185,159,0.2)]">
                  {initials || "C"}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PageHeading as="h1">{twin.name}</PageHeading>
                    <Badge variant="champagne">
                      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <span>{twin.version}</span>
                    </Badge>
                    {verifiedSkillCount > 0 && (
                      <Badge variant="verified" dot>
                        {verifiedSkillCount} Tested
                      </Badge>
                    )}
                  </div>
                  <ScrollReveal
                    as="p"
                    mode="enter"
                    splitBy="words"
                    effect="fade"
                    enableBlur
                    blurStrength={2}
                    baseOpacity={0.3}
                    duration={0.45}
                    stagger={0.02}
                    containerClassName="mt-1"
                    textClassName="type-body-sm font-sans font-normal text-[#999999]"
                  >
                    {twin.headline || twin.targetRole}
                  </ScrollReveal>
                  <p className="mt-1 font-mono text-xs text-[#8E8C86]">
                    @{twin.publicHandle} • {twin.skills.length} tracked skills •{" "}
                    {twin.artifacts.length} public evidence items
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-5 rounded-xl border border-[#292929] bg-[#111111] px-5 py-4">
                <div>
                  <EyebrowLabel tone="muted">Overall Score</EyebrowLabel>
                  <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#C6B99F]">
                    <CountUp to={twin.overallScore} duration={0.65} />
                    <span className="text-xs font-normal text-[#8E8C86]">
                      /100
                    </span>
                  </p>
                </div>
                <div className="h-8 w-px bg-[#292929]" />
                <div>
                  <EyebrowLabel tone="muted">Role Readiness</EyebrowLabel>
                  <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
                    <CountUp to={twin.readinessScore} duration={0.65} suffix="%" />
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#292929] pt-4 text-xs">
              <div className="inline-flex items-center gap-2 text-[#999999]">
                <Lock className="h-3.5 w-3.5 text-[#C6B99F]" strokeWidth={1.6} />
                <span>
                  Public Privacy Boundary: Private resumes, contact emails, and
                  account secrets are excluded.
                </span>
              </div>
              <ShinyText
                text={`Target Role: ${twin.targetRole}`}
                color="#C6B99F"
                shineColor="#F5F3EE"
                speed={5}
                trigger="hover"
                className="font-mono text-[11px]"
              />
            </div>
          </InteractiveCard>
        </motion.div>

        {/* Domain Breakdown + Filterable Tracked Skills */}
        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
          <Card variant="default" padding="md" className="space-y-3.5">
            <div className="flex items-center justify-between">
              <SectionTitle as="h2" level={3}>
                Engineering <EditorialText tone="champagne">Domain Profile</EditorialText>
              </SectionTitle>
              <Badge variant="code">{twin.domains.length} Domains</Badge>
            </div>
            <div className="space-y-3.5">
              {twin.domains.map((dom) => (
                <div key={dom.domain} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F5F3EE]">
                      {dom.domain}
                    </span>
                    <span className="font-mono tabular-nums text-[#C6B99F]">
                      {dom.score}%
                    </span>
                  </div>
                  <ProgressBar value={dom.score} tone="champagne" />
                </div>
              ))}
            </div>
          </Card>

          <Card variant="default" padding="md" className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionTitle as="h2" level={3}>
                Tracked Skills ({twin.skills.length})
              </SectionTitle>
              {twin.skills.length > 12 && (
                <span className="text-xs text-[#8E8C86]">Showing top 12</span>
              )}
            </div>

            {availableDomains.length > 2 && (
              <div className="flex flex-wrap gap-1.5">
                {availableDomains.map((dom) => {
                  const active = selectedDomain === dom;
                  return (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => setSelectedDomain(dom)}
                      className={cn(
                        "relative rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-[#C6B99F]/60 text-[#0B0B0B]"
                          : "border-[#292929] bg-[#111111] text-[#999999] hover:text-[#F5F3EE]"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="public-twin-domain-pill"
                          transition={MOTION_SPRING.indicator}
                          className="absolute inset-0 rounded-md bg-[#C6B99F]"
                        />
                      )}
                      <span className="relative z-10">
                        {dom === "all" ? "All Domains" : dom}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {filteredSkills.length === 0 ? (
              <EmptyState
                compact
                title="No public skills in this view"
                description="Select All Domains or wait until skills are backed by public artifacts."
              />
            ) : (
              <div className="space-y-2.5">
                {filteredSkills.map((skill) => {
                  const badgeVariant =
                    skill.verificationStatus === "Verified"
                      ? "verified"
                      : skill.verificationStatus === "Inferred"
                        ? "champagne"
                        : "neutral";
                  const statusLabel =
                    skill.verificationStatus === "Verified"
                      ? "Tested & Verified"
                      : skill.verificationStatus === "Inferred"
                        ? "Supported by Work"
                        : "Self-Reported";
                  return (
                    <div
                      key={`${skill.domain}-${skill.name}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#292929] bg-[#111111] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-[#F5F3EE]">
                            {skill.name}
                          </p>
                          <Badge variant={badgeVariant} size="sm">
                            {statusLabel}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[#8E8C86]">
                          {skill.domain}
                          {skill.artifactTitles.length > 0
                            ? ` • Evidence: ${skill.artifactTitles.slice(0, 2).join(", ")}`
                            : ""}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono font-medium tabular-nums text-[#C6B99F]">
                        {skill.score}/100
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Public Projects, Repositories & Certificates */}
        <Card variant="default" padding="lg" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
              Public Projects, GitHub &amp; Certificates
            </h2>
            <Badge variant="neutral">{twin.artifacts.length} Public Items</Badge>
          </div>

          {twin.artifacts.length === 0 ? (
            <EmptyState
              compact
              icon={FolderGit2}
              title="No public evidence items linked"
              description="No public projects, repositories, or certificates have been opted in for sharing yet."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {twin.artifacts.map((art) => (
                <InteractiveCard
                  key={art.id}
                  padding="sm"
                  className="flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {art.type === "certificate" ? (
                      <Award
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#91A58C]"
                        strokeWidth={1.6}
                      />
                    ) : art.type === "github_repo" ? (
                      <BrandIcon name="github" size={16} tone="champagne" className="mt-0.5" />
                    ) : (
                      <FolderGit2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#C6B99F]"
                        strokeWidth={1.6}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-[#F5F3EE]">
                          {art.title}
                        </p>
                        {art.verified && (
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-[#91A58C]"
                            strokeWidth={1.6}
                          />
                        )}
                      </div>
                      {art.subtitle && (
                        <p className="mt-0.5 text-xs text-[#999999]">
                          {art.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                  {art.sourceUrl && (
                    <a
                      href={art.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${art.title}`}
                      className="shrink-0 text-[#C6B99F] transition-colors hover:text-[#F5F3EE]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </a>
                  )}
                </InteractiveCard>
              ))}
            </div>
          )}
        </Card>

        {/* Non-Accreditation & Privacy Disclosure */}
        <Card variant="subtle" padding="sm" className="flex items-start gap-3">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A56B]"
            strokeWidth={1.6}
          />
          <p className="text-xs leading-relaxed text-[#999999]">
            CAPABL scores are AI-assisted evaluations based on real work—not
            formal degrees or official accreditations. Private contact details
            and raw resume files remain hidden from public view.
          </p>
        </Card>
      </main>
    </div>
  );
}
