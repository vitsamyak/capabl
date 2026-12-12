import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { touchUserEvidenceTimestamp } from "@/lib/jobs/runner";
import { triggerContinuousProfileSync } from "@/lib/roadmap/engine";
import { demoForbiddenResponse } from "@/lib/security/demo-guard";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";
import { evidenceCreateSchema } from "@/lib/validation";

const ARTIFACT_SELECT = {
  id: true,
  type: true,
  title: true,
  subtitle: true,
  sourceUrl: true,
  metadata: true,
  verified: true,
  createdAt: true,
} as const;

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");

  const artifacts = await db.evidenceArtifact.findMany({
    where: {
      userId: session.user.id,
      ...(type ? { type } : {}),
    },
    orderBy: { createdAt: "desc" },
    select: ARTIFACT_SELECT,
  });

  return NextResponse.json({ artifacts });
}

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = evidenceCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid evidence artifact payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { type, title, subtitle, sourceUrl, metadata } = parsed.data;

    const artifact = await db.evidenceArtifact.create({
      data: {
        userId: session.user.id,
        type,
        title,
        subtitle: subtitle || null,
        sourceUrl: sourceUrl || null,
        metadata: metadata ?? {},
        verified: false,
      },
      select: ARTIFACT_SELECT,
    });

    await touchUserEvidenceTimestamp(session.user.id);
    await triggerContinuousProfileSync(session.user.id, {
      kind: "evidence_added",
      title: `Evidence Added: ${title}`,
      description: `Added ${type} proof artifact${subtitle ? ` (${subtitle})` : ""}.`,
      scoreDelta: 1,
    });

    return NextResponse.json({ artifact }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create evidence artifact." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json(
      { error: "Missing artifact id parameter" },
      { status: 400 }
    );
  }

  const existing = await db.evidenceArtifact.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true, metadata: true },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Evidence artifact not found" },
      { status: 404 }
    );
  }

  const meta =
    existing.metadata && typeof existing.metadata === "object"
      ? (existing.metadata as Record<string, unknown>)
      : null;
  if (meta?.seededDemo === true) {
    return demoForbiddenResponse(
      "Canonical Judge Demo evidence records cannot be deleted. Use Reset Demo Data to restore initial state."
    );
  }

  await db.evidenceArtifact.delete({
    where: { id: existing.id },
  });

  await touchUserEvidenceTimestamp(session.user.id);
  await triggerContinuousProfileSync(session.user.id, {
    kind: "evidence_removed",
    title: "Evidence Artifact Removed",
    description: "Recalculated Digital Twin and Skill Gap alignment after artifact removal.",
    scoreDelta: 0,
  });

  return NextResponse.json({ deletedId: existing.id });
}
