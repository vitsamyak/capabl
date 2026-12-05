import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getOrCreateCareerRoadmap,
  regenerateCareerRoadmap,
} from "@/lib/roadmap/engine";
import { roadmapGenerateSchema } from "@/lib/validation";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const snapshot = await getOrCreateCareerRoadmap(session.user.id);
    if (!snapshot) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    return NextResponse.json(snapshot);
  } catch {
    return NextResponse.json(
      { error: "Unable to load career roadmap right now." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = roadmapGenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid roadmap parameters",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const snapshot = await regenerateCareerRoadmap(session.user.id, {
      targetRole: parsed.data.targetRole,
      weeklyHours: parsed.data.weeklyHours,
    });
    if (!snapshot) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    return NextResponse.json(snapshot);
  } catch {
    return NextResponse.json(
      { error: "Unable to regenerate career roadmap right now." },
      { status: 500 }
    );
  }
}
