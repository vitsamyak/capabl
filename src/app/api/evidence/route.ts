import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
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

    return NextResponse.json({ artifact }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create evidence artifact." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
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
    select: { id: true },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Evidence artifact not found" },
      { status: 404 }
    );
  }

  await db.evidenceArtifact.delete({
    where: { id: existing.id },
  });

  return NextResponse.json({ deletedId: existing.id });
}
