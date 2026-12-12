import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getOrCreateCareerRoadmap } from "@/lib/roadmap/engine";
import { CareerRoadmapView } from "@/components/roadmap/CareerRoadmapView";

export const metadata: Metadata = {
  title: "Learning Plan | CAPABL",
  description:
    "Personalized weekly milestones, skill gap breakdown, and role readiness calibration.",
};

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
