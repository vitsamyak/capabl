import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { buildTwinDashboardData } from "@/lib/twin/engine";
import { DigitalTwinProfileView } from "@/components/twin/DigitalTwinProfileView";

export default async function MyDigitalTwinPage() {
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
