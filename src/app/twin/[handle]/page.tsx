import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicTwinByHandle } from "@/lib/twin/engine";
import { PublicTwinProfileView } from "@/components/twin/PublicTwinProfileView";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const twin = await getPublicTwinByHandle(handle);

  if (!twin) {
    return {
      title: "Public Digital Twin",
    };
  }

  return {
    title: `${twin.name} (@${twin.publicHandle})`,
    description: `Public CAPABL Digital Twin profile for ${twin.name} — ${twin.targetRole}.`,
  };
}

export default async function PublicTwinPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const twin = await getPublicTwinByHandle(handle);

  if (!twin) {
    notFound();
  }

  return <PublicTwinProfileView twin={twin} />;
}
