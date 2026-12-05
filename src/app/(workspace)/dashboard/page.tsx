import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  FileText,
  GitBranch,
  Settings,
  Sparkles,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await auth();
  const user = session?.user?.id
    ? await db.user.findUnique({
        where: { id: session.user.id },
        select: {
          name: true,
          targetRole: true,
          onboardingCompleted: true,
          onboardingStep: true,
          resumeFileName: true,
          githubUsername: true,
          digitalTwins: {
            orderBy: { updatedAt: "desc" },
            take: 1,
            select: {
              version: true,
              overallScore: true,
              readinessScore: true,
              skills: {
                take: 6,
                orderBy: { score: "desc" },
                select: {
                  score: true,
                  verificationStatus: true,
                  skill: { select: { name: true, domain: true } },
                },
              },
            },
          },
          _count: {
            select: { evidenceArtifacts: true },
          },
        },
      })
    : null;

  const twin = user?.digitalTwins[0];
  const artifactsCount = user?._count.evidenceArtifacts ?? 0;

  return (
    <div className="animate-fade-slide-up space-y-6">
      <div className="rounded-lg border border-[#292929] bg-[#171717] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#91A58C]" />
              {user?.onboardingCompleted
                ? `Digital Twin ${twin?.version ?? "v1.0"} Synthesized`
                : `Onboarding Step ${user?.onboardingStep ?? 1} of 8`}
            </span>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F5F3EE] sm:text-3xl">
              Hello, {user?.name || "Capabl Member"}
            </h1>
            <p className="mt-1 text-sm text-[#999999]">
              Target Role: {user?.targetRole || "Senior Full-Stack Engineer"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/onboarding"
              className={cn(buttonVariants({ variant: "default", size: "default" }))}
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.6} />
              <span>
                {user?.onboardingCompleted
                  ? "Update Evidence"
                  : "Continue Onboarding"}
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
            </Link>
            <Link
              href="/settings"
              className={cn(
                buttonVariants({ variant: "secondary", size: "default" })
              )}
            >
              <Settings className="h-4 w-4" strokeWidth={1.6} />
              <span>Settings</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-[#292929] bg-[#171717] p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#707070]">
            Twin Readiness
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#C6B99F]">
            {twin?.readinessScore ?? 0}%
          </p>
          <ProgressBar
            value={twin?.readinessScore ?? 0}
            tone="champagne"
            className="mt-3"
          />
        </div>

        <div className="rounded-lg border border-[#292929] bg-[#171717] p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#707070]">
              Ingested Artifacts
            </p>
            <FileText className="h-4 w-4 text-[#999999]" strokeWidth={1.6} />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#F5F3EE]">
            {artifactsCount}
          </p>
          <p className="mt-2 truncate text-xs text-[#999999]">
            {user?.resumeFileName
              ? `Resume: ${user.resumeFileName}`
              : "Upload resume or projects in Onboarding"}
          </p>
        </div>

        <div className="rounded-lg border border-[#292929] bg-[#171717] p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#707070]">
              GitHub Link
            </p>
            <GitBranch className="h-4 w-4 text-[#999999]" strokeWidth={1.6} />
          </div>
          <p className="mt-2 truncate font-display text-lg font-semibold text-[#F5F3EE]">
            {user?.githubUsername ? `@${user.githubUsername}` : "Not Linked"}
          </p>
          <p className="mt-2 text-xs text-[#999999]">
            {user?.githubUsername
              ? "Repository telemetry synced"
              : "Connect in Onboarding or Settings"}
          </p>
        </div>
      </div>

      {/* Baseline Extracted Skills */}
      <div className="rounded-lg border border-[#292929] bg-[#171717] p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
            <BrainCircuit className="h-4 w-4" strokeWidth={1.6} />
          </div>
          <div className="w-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
                {twin?.skills.length
                  ? "Extracted Baseline Skill Graph"
                  : "No evidence-backed skills synthesized yet"}
              </h2>
              <span className="text-[11px] text-[#707070]">
                AI-assisted evidence summary — not a formal accreditation
              </span>
            </div>

            {twin?.skills.length ? (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {twin.skills.map((item) => (
                  <div
                    key={item.skill.name}
                    className="rounded-md border border-[#292929] bg-[#111111] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#F5F3EE]">
                        {item.skill.name}
                      </span>
                      <span className="font-mono text-xs font-medium tabular-nums text-[#C6B99F]">
                        {item.score}/100
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#707070]">
                      <span>{item.skill.domain}</span>
                      <span>{item.verificationStatus}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-sm text-[#999999]">
                Complete Onboarding Steps 1–8 and click{" "}
                <span className="text-[#C6B99F]">Generate Digital Twin</span>{" "}
                to populate your baseline skill scores.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
