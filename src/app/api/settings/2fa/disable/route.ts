import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { decryptSecret } from "@/lib/security/crypto";
import { demoForbiddenResponse, isDemoUser } from "@/lib/security/demo-guard";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";
import { consumeBackupCode, verifyTotpCode } from "@/lib/security/totp";
import { twoFactorDisableSchema } from "@/lib/validation";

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
    const parsed = twoFactorDisableSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid authenticator or recovery code." },
        { status: 400 }
      );
    }

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        isDemo: true,
        role: true,
        passwordHash: true,
        twoFactorEnabled: true,
        twoFactorSecretEnc: true,
        twoFactorLastUsedStep: true,
        twoFactorBackupHashes: true,
      },
    });

    if (isDemoUser(user) || isDemoUser(session.user)) {
      return demoForbiddenResponse(
        "Two-factor authentication settings cannot be modified on the Judge Demo account."
      );
    }

    if (!user || !user.twoFactorEnabled || !user.twoFactorSecretEnc) {
      return NextResponse.json(
        { error: "Two-factor authentication is not enabled on this account." },
        { status: 400 }
      );
    }

    if (user.passwordHash) {
      if (!parsed.data.currentPassword) {
        return NextResponse.json(
          { error: "Current password is required to disable 2FA." },
          { status: 400 }
        );
      }
      const passwordOk = await bcrypt.compare(
        parsed.data.currentPassword,
        user.passwordHash
      );
      if (!passwordOk) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }
    }

    const secret = decryptSecret(user.twoFactorSecretEnc);
    const totpCheck = verifyTotpCode({
      secretBase32: secret,
      code: parsed.data.code,
      lastUsedStep: user.twoFactorLastUsedStep,
    });

    const backupCheck = totpCheck.valid
      ? { valid: false, remainingHashes: [] as string[] }
      : consumeBackupCode(parsed.data.code, user.twoFactorBackupHashes);

    if (!totpCheck.valid && !backupCheck.valid) {
      return NextResponse.json(
        {
          error:
            totpCheck.reason === "replayed_code"
              ? "That TOTP code was already used. Use the next code or a recovery code."
              : "Invalid authenticator or recovery code.",
        },
        { status: 400 }
      );
    }

    await db.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: false,
        twoFactorSecretEnc: null,
        twoFactorVerifiedAt: null,
        twoFactorLastUsedStep: null,
        twoFactorBackupHashes: Prisma.DbNull,
      },
    });

    return NextResponse.json({ enabled: false });
  } catch {
    return NextResponse.json(
      { error: "Unable to disable two-factor authentication right now." },
      { status: 500 }
    );
  }
}
