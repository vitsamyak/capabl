import Link from "next/link";
import { ArrowRight, BrainCircuit, Settings, Sparkles } from "lucide-react";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function DashboardPage() {
  const session = await auth();
  const user = session?.user?.id
    ? await db.user.findUnique({
        where: { id: session.user.id },
        select: { name: true, targetRole: true },
      })
    : null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4055ff]/30 bg-[#4055ff]/15 px-3 py-1 text-xs font-semibold text-[#bcc2ff]">
              <Sparkles className="h-3.5 w-3.5" />
              Phase 1 Foundation Active
            </span>
            <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
              Hello, {user?.name || "Capabl Member"}!
            </h1>
            <p className="mt-1 text-sm text-[#929292]">
              Target Role: {user?.targetRole || "Senior Full-Stack Engineer"} —
              Full Digital Twin synthesis and analytics will launch in Phases
              2–3.
            </p>
          </div>
          <Link
            href="/settings"
            className="primary-glow inline-flex items-center gap-2 rounded-full bg-[#4055ff] px-5 py-2.5 font-display text-sm font-semibold text-white"
          >
            <Settings className="h-4 w-4" />
            <span>Manage Settings</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-[#151515] p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1b1b1b] text-[#bcc2ff]">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              No verified evidence yet
            </h2>
            <p className="mt-1 text-sm text-[#929292]">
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
