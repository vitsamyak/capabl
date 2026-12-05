import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { onboardingPatchSchema } from "@/lib/validation";
import { demoForbiddenResponse, isDemoUser } from "@/lib/security/demo-guard";

const ONBOARDING_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  location: true,
  headline: true,
  educationInstitution: true,
  educationDegree: true,
  graduationYear: true,
  targetRole: true,
  selectedSkills: true,
  onboardingStep: true,
  onboardingCompleted: true,
  githubUsername: true,
  githubConnectedAt: true,
  resumeFileName: true,
  resumeParsedAt: true,
} as const;

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user, artifacts] = await Promise.all([
    db.user.findUnique({
      where: { id: session.user.id },
      select: ONBOARDING_USER_SELECT,
    }),
    db.evidenceArtifact.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        title: true,
        subtitle: true,
        sourceUrl: true,
        metadata: true,
        verified: true,
        createdAt: true,
      },
    }),
  ]);

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ user, artifacts });
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = onboardingPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid onboarding draft payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    if (isDemoUser(session.user) && parsed.data.name !== undefined) {
      return demoForbiddenResponse(
        "Demo account identity name cannot be altered."
      );
    }

    const updated = await db.user.update({
      where: { id: session.user.id },
      data: parsed.data,
      select: ONBOARDING_USER_SELECT,
    });

    if (parsed.data.targetRole) {
      await db.digitalTwin.updateMany({
        where: { userId: session.user.id, status: "active" },
        data: { targetRole: parsed.data.targetRole },
      });
    }

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to persist onboarding state." },
      { status: 500 }
    );
  }
}
