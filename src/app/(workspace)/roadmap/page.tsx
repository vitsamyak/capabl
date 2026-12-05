import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getOrCreateCareerRoadmap } from "@/lib/roadmap/engine";
import { CareerRoadmapView } from "@/components/roadmap/CareerRoadmapView";

export default async function RoadmapPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth?callbackUrl=/roadmap");
  }

  const snapshot = await getOrCreateCareerRoadmap(session.user.id);
  if (!snapshot) {
    redirect("/onboarding");
  }

  return <CareerRoadmapView initialData={snapshot} />;
}
