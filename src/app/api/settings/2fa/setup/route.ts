import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { encryptSecret } from "@/lib/security/crypto";
import { demoForbiddenResponse, isDemoUser } from "@/lib/security/demo-guard";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";
import { buildOtpAuthUri, generateTotpSecret } from "@/lib/security/totp";

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      isDemo: true,
      role: true,
      twoFactorEnabled: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (isDemoUser(user) || isDemoUser(session.user)) {
    return demoForbiddenResponse(
      "Two-factor authentication cannot be configured on the Judge Demo account."
    );
  }

  if (user.twoFactorEnabled) {
    return NextResponse.json(
      {
        error:
          "Two-factor authentication is already active. Disable it before setting up a new authenticator.",
      },
      { status: 400 }
    );
  }

  const secret = generateTotpSecret();
  const otpauthUri = buildOtpAuthUri({
    accountName: user.email,
    secret,
    issuer: "CAPABL",
  });
  const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
    width: 192,
    margin: 2,
    color: { dark: "#0B0B0B", light: "#F5F3EE" },
  });

  await db.user.update({
    where: { id: user.id },
    data: {
      twoFactorSecretEnc: encryptSecret(secret),
      twoFactorEnabled: false,
      twoFactorVerifiedAt: null,
      twoFactorLastUsedStep: null,
    },
  });

  return NextResponse.json({
    secret,
    otpauthUri,
    qrDataUrl,
  });
}
