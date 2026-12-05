import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { buildTwinDashboardData } from "@/lib/twin/engine";
import { DashboardOverview } from "@/components/dashboard/DashboardOverview";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth?callbackUrl=/dashboard");
  }

  const snapshot = await buildTwinDashboardData(session.user.id);
  if (!snapshot) {
    redirect("/auth");
  }

  return <DashboardOverview initialSnapshot={snapshot} />;
}
