import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { buildCareerAnalytics } from "@/lib/analytics/engine";
import { getUserDsaProgress } from "@/lib/dsa/progress";
import { CareerAnalyticsView } from "@/components/analytics/CareerAnalyticsView";

export const metadata: Metadata = {
  title: "Progress & Analytics | CAPABL",
  description:
    "Compare skill scores against target benchmarks, inspect Coding Arena performance, and track readiness trends.",
};

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth?callbackUrl=/analytics");
  }

  const [analytics, dsaProgress] = await Promise.all([
    buildCareerAnalytics(session.user.id),
    getUserDsaProgress(session.user.id),
  ]);
  if (!analytics) {
    redirect("/auth");
  }

  return <CareerAnalyticsView initialData={analytics} dsaProgress={dsaProgress} />;
}
