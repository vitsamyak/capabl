import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { buildCareerAnalytics } from "@/lib/analytics/engine";
import { CareerAnalyticsView } from "@/components/analytics/CareerAnalyticsView";

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth?callbackUrl=/analytics");
  }

  const analytics = await buildCareerAnalytics(session.user.id);
  if (!analytics) {
    redirect("/onboarding");
  }

  return <CareerAnalyticsView initialData={analytics} />;
}
