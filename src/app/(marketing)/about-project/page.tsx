import type { Metadata } from "next";
import { ProjectOverviewPresentation } from "@/components/marketing/ProjectOverviewPresentation";

export const metadata: Metadata = {
  title: {
    absolute: "CAPABL | Project Overview",
  },
  description:
    "Turn Potential Into Proof. Explore how CAPABL transforms fragmented resumes, consented GitHub repositories, coding challenges, and AI interviews into a continuously evolving Professional Digital Twin.",
  openGraph: {
    title: "CAPABL | Project Overview",
    description:
      "Turn Potential Into Proof. Architecture, verification model, and live workflows of CAPABL's Professional Digital Twin platform.",
    type: "website",
  },
};

export default function AboutProjectPage() {
  return <ProjectOverviewPresentation />;
}
