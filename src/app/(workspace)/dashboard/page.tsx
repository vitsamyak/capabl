import Link from "next/link";
import { ArrowRight, BrainCircuit, Settings } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await auth();
  const user = session?.user?.id
    ? await db.user.findUnique({
        where: { id: session.user.id },
        select: { name: true, targetRole: true },
      })
    : null;

  return (
    <div className="animate-fade-slide-up space-y-6">
      <div className="rounded-lg border border-[#292929] bg-[#171717] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.08em] text-[#C6B99F]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#91A58C]" />
              Phase 1 Foundation Active
            </span>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F5F3EE] sm:text-3xl">
              Hello, {user?.name || "Capabl Member"}
            </h1>
            <p className="mt-1 text-sm text-[#999999]">
              Target Role: {user?.targetRole || "Senior Full-Stack Engineer"} —
              Full Digital Twin synthesis and analytics launch in Phases 2–3.
            </p>
          </div>
          <Link
            href="/settings"
            className={cn(buttonVariants({ variant: "default", size: "default" }))}
          >
            <Settings className="h-4 w-4" strokeWidth={1.6} />
            <span>Manage Settings</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
          </Link>
        </div>
      </div>

      <div className="rounded-lg border border-[#292929] bg-[#171717] p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#292929] bg-[#1D1D1D] text-[#C6B99F]">
            <BrainCircuit className="h-4 w-4" strokeWidth={1.6} />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#F5F3EE]">
              No verified evidence yet
            </h2>
            <p className="mt-1 text-sm text-[#999999]">
              Connect GitHub or upload your resume once Phase 2 Onboarding &amp;
              Evidence Ingestion is executed to populate your Capabl Digital
              Twin.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
