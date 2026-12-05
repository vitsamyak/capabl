import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { triggerContinuousProfileSync } from "@/lib/roadmap/engine";
import {
  demoForbiddenResponse,
  isDemoUser,
} from "@/lib/security/demo-guard";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";
import { settingsPatchSchema } from "@/lib/validation";

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  image: true,
  targetRole: true,
  bio: true,
  publicHandle: true,
  isPublic: true,
  twoFactorEnabled: true,
  notifyAssessments: true,
  notifyTwinUpdates: true,
  notifyRecruiters: true,
  accentColor: true,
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

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: SAFE_USER_SELECT,
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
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
    const parsed = settingsPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid settings payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const {
      currentPassword,
      newPassword,
      publicHandle,
      twoFactorEnabled,
      ...profileFields
    } = parsed.data;

    const actorState = await db.user.findUnique({
      where: { id: session.user.id },
      select: { isDemo: true, role: true },
    });
    if (isDemoUser(session.user) || isDemoUser(actorState)) {
      const restrictedAttempt =
        profileFields.name !== undefined ||
        profileFields.bio !== undefined ||
        profileFields.image !== undefined ||
        profileFields.isPublic !== undefined ||
        publicHandle !== undefined ||
        newPassword !== undefined ||
        currentPassword !== undefined ||
        typeof twoFactorEnabled === "boolean";
      if (restrictedAttempt) {
        return demoForbiddenResponse(
          "Demo account identity, public handle, password, and 2FA settings cannot be modified."
        );
      }
    }

    if (typeof twoFactorEnabled === "boolean") {
      const twoFactorState = await db.user.findUnique({
        where: { id: session.user.id },
        select: { twoFactorEnabled: true, twoFactorVerifiedAt: true },
      });

      if (twoFactorEnabled && !twoFactorState?.twoFactorVerifiedAt) {
        return NextResponse.json(
          {
            error:
              "Complete authenticator setup and verification before enabling two-factor authentication.",
          },
          { status: 400 }
        );
      }

      if (!twoFactorEnabled && twoFactorState?.twoFactorEnabled) {
        return NextResponse.json(
          {
            error:
              "Use the verified 2FA disable workflow with your current code to turn off two-factor authentication.",
          },
          { status: 400 }
        );
      }
    }

    if (publicHandle) {
      const taken = await db.user.findFirst({
        where: {
          publicHandle,
          NOT: { id: session.user.id },
        },
        select: { id: true },
      });
      if (taken) {
        return NextResponse.json(
          { error: "That public Twin handle is already taken." },
          { status: 409 }
        );
      }
    }

    let nextPasswordHash: string | undefined;
    if (newPassword) {
      const existing = await db.user.findUnique({
        where: { id: session.user.id },
        select: { passwordHash: true },
      });
      if (existing?.passwordHash) {
        if (!currentPassword) {
          return NextResponse.json(
            { error: "Current password is required to set a new password." },
            { status: 400 }
          );
        }
        const ok = await bcrypt.compare(currentPassword, existing.passwordHash);
        if (!ok) {
          return NextResponse.json(
            { error: "Current password is incorrect." },
            { status: 400 }
          );
        }
      }
      nextPasswordHash = await bcrypt.hash(newPassword, 12);
    }

    const updated = await db.user.update({
      where: { id: session.user.id },
      data: {
        ...profileFields,
        ...(typeof twoFactorEnabled === "boolean" ? { twoFactorEnabled } : {}),
        ...(publicHandle ? { publicHandle } : {}),
        ...(nextPasswordHash
          ? { passwordHash: nextPasswordHash, passwordUpdatedAt: new Date() }
          : {}),
      },
      select: SAFE_USER_SELECT,
    });

    if (profileFields.targetRole) {
      await triggerContinuousProfileSync(session.user.id, {
        kind: "role_recalibrated",
        title: `Target Role Updated: ${profileFields.targetRole}`,
        description: "Recalculated Digital Twin alignment and Career Roadmap benchmarks.",
        scoreDelta: 0,
      });
    }

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to save settings." },
      { status: 500 }
    );
  }
}
