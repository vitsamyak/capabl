import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, ExternalLink, FolderGit2, GitBranch, ShieldAlert, ShieldCheck } from "lucide-react";
import { getPublicTwinByHandle } from "@/lib/twin/engine";
import { buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export default async function PublicTwinPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const twin = await getPublicTwinByHandle(handle);

  if (!twin) {
    notFound();
  }

  const initials = twin.name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3EE]">
      <header className="border-b border-[#292929] bg-[#111111]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#292929] bg-[#171717] font-display text-sm font-semibold text-[#C6B99F]">
              C
            </div>
            <div>
              <span className="font-display text-base font-semibold text-[#F5F3EE]">
                CAPABL
              </span>
              <span className="ml-2 rounded border border-[#292929] bg-[#1D1D1D] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] text-[#999999]">
                Public Twin
              </span>
            </div>
          </Link>

          <Link
            href="/auth?tab=register"
            className={cn(buttonVariants({ variant: "default", size: "sm" }))}
          >
            Build Your Twin
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        <section className="flex flex-col justify-between gap-6 rounded-lg border border-[#292929] bg-[#171717] p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-[#C6B99F]/40 bg-[#1D1D1D] font-display text-xl font-semibold text-[#C6B99F]">
              {initials || "C"}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-semibold text-[#F5F3EE]">
                  {twin.name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded border border-[#292929] bg-[#1D1D1D] px-2 py-0.5 text-[11px] font-medium text-[#C6B99F]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{twin.version}</span>
                </span>
              </div>
              <p className="mt-1 text-sm text-[#999999]">
                {twin.headline || twin.targetRole}
              </p>
              <p className="mt-1 font-mono text-xs text-[#707070]">
                @{twin.publicHandle} • {twin.skills.length} skills •{" "}
                {twin.artifacts.length} public artifacts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5 rounded-md border border-[#292929] bg-[#111111] px-5 py-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.08em] text-[#707070]">
                Overall Score
              </p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#C6B99F]">
                {twin.overallScore}
                <span className="text-xs font-normal text-[#707070]">/100</span>
              </p>
            </div>
            <div className="h-8 w-px bg-[#292929]" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.08em] text-[#707070]">
                Role Readiness
              </p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#F5F3EE]">
                {twin.readinessScore}%
              </p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
            <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
              Domain Competencies
            </h2>
            <div className="space-y-3.5">
              {twin.domains.map((dom) => (
                <div key={dom.domain} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#F5F3EE]">{dom.domain}</span>
                    <span className="font-mono tabular-nums text-[#C6B99F]">
                      {dom.score}%
                    </span>
                  </div>
                  <ProgressBar value={dom.score} tone="champagne" />
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
            <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
              Tracked Skills ({twin.skills.length})
            </h2>
            {twin.skills.length === 0 ? (
              <p className="text-xs text-[#999999]">
                No public skills synthesized yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {twin.skills.slice(0, 10).map((skill) => (
                  <div
                    key={skill.name}
                    className="flex items-center justify-between rounded-md border border-[#292929] bg-[#111111] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-[#F5F3EE]">{skill.name}</p>
                      <p className="text-[11px] text-[#707070]">
                        {skill.domain} • {skill.verificationStatus}
                      </p>
                    </div>
                    <span className="font-mono font-medium tabular-nums text-[#C6B99F]">
                      {skill.score}/100
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="space-y-4 rounded-lg border border-[#292929] bg-[#171717] p-6">
          <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
            Public Portfolio &amp; Credentials
          </h2>
          {twin.artifacts.length === 0 ? (
            <p className="text-xs text-[#999999]">
              No public projects, repositories, or certificates linked yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {twin.artifacts.map((art) => (
                <div
                  key={art.id}
                  className="flex items-start justify-between gap-3 rounded-md border border-[#292929] bg-[#111111] p-4"
                >
                  <div className="flex items-start gap-3">
                    {art.type === "certificate" ? (
                      <Award className="mt-0.5 h-4 w-4 text-[#91A58C]" />
                    ) : art.type === "github_repo" ? (
                      <GitBranch className="mt-0.5 h-4 w-4 text-[#C6B99F]" />
                    ) : (
                      <FolderGit2 className="mt-0.5 h-4 w-4 text-[#C6B99F]" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-[#F5F3EE]">
                        {art.title}
                      </p>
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
                      className="text-[#C6B99F] hover:text-[#F5F3EE]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex items-start gap-3 rounded-md border border-[#292929] bg-[#171717] p-4">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A56B]" />
          <p className="text-xs leading-relaxed text-[#999999]">
            AI-assisted, evidence-backed Capabl Digital Twin evaluation — not a
            formally accredited certification. Private personal contact details
            and raw resume documents are excluded from public profiles.
          </p>
        </div>
      </main>
    </div>
  );
}
