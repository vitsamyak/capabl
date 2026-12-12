import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { buildTwinDashboardData } from "@/lib/twin/engine";
import { DigitalTwinProfileView } from "@/components/twin/DigitalTwinProfileView";

export const metadata: Metadata = {
  title: "My Digital Twin | CAPABL",
  description:
    "Your evidence-backed Digital Twin skill profile, domain benchmarks, and verified portfolio proof.",
};

export default async function DigitalTwinPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth?callbackUrl=/twin");
  }

  const snapshot = await buildTwinDashboardData(session.user.id);
  if (!snapshot) {
    redirect("/auth");
  }

  return <DigitalTwinProfileView initialSnapshot={snapshot} />;
}
