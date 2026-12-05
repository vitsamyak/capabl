import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { decryptSecret } from "@/lib/security/crypto";
import { demoForbiddenResponse, isDemoUser } from "@/lib/security/demo-guard";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";
import { generateBackupCodes, verifyTotpCode } from "@/lib/security/totp";
import { twoFactorVerifySchema } from "@/lib/validation";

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
    const parsed = twoFactorVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid 6-digit authenticator code." },
        { status: 400 }
      );
    }

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        isDemo: true,
        role: true,
        twoFactorSecretEnc: true,
        twoFactorLastUsedStep: true,
      },
    });

    if (isDemoUser(user) || isDemoUser(session.user)) {
      return demoForbiddenResponse(
        "Two-factor authentication cannot be enabled on the Judge Demo account."
      );
    }

    if (!user?.twoFactorSecretEnc) {
      return NextResponse.json(
        { error: "Start two-factor setup before verifying a code." },
        { status: 400 }
      );
    }

    const secret = decryptSecret(user.twoFactorSecretEnc);
    const verification = verifyTotpCode({
      secretBase32: secret,
      code: parsed.data.code,
      lastUsedStep: user.twoFactorLastUsedStep,
    });

    if (!verification.valid || typeof verification.step !== "number") {
      return NextResponse.json(
        {
          error:
            verification.reason === "replayed_code"
              ? "That code was already used. Wait for the next 30-second code."
              : "Invalid 6-digit verification code.",
        },
        { status: 400 }
      );
    }

    const { plaintextCodes, hashedCodes } = generateBackupCodes(8);

    await db.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: true,
        twoFactorVerifiedAt: new Date(),
        twoFactorLastUsedStep: verification.step,
        twoFactorBackupHashes: hashedCodes,
      },
    });

    return NextResponse.json({
      enabled: true,
      recoveryCodes: plaintextCodes,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to verify two-factor authentication right now." },
      { status: 500 }
    );
  }
}
