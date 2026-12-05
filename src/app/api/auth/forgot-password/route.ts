import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email/mailer";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";
import { forgotPasswordSchema } from "@/lib/validation";

const GENERIC_NOTICE =
  "If an account exists for that email address, password reset instructions have been issued.";

function resolveAppOrigin(req: Request): string {
  const configured =
    process.env.AUTH_URL?.trim() || process.env.NEXTAUTH_URL?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // Fall back to request URL origin
    }
  }
  return new URL(req.url).origin;
}

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.forgotPassword,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  try {
    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    const user = await db.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, email: true, isDemo: true },
    });

    if (user?.email && !user.isDemo) {
      const rawToken = crypto.randomBytes(32).toString("base64url");
      const tokenHash = crypto
        .createHash("sha256")
        .update(rawToken, "utf8")
        .digest("hex");
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

      await db.$transaction(async (tx) => {
        await tx.passwordResetToken.deleteMany({
          where: { userId: user.id, usedAt: null },
        });
        await tx.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash,
            expiresAt,
          },
        });
      });

      const resetUrl = new URL(
        `/auth/reset?token=${encodeURIComponent(rawToken)}`,
        resolveAppOrigin(req)
      ).toString();

      try {
        await sendPasswordResetEmail({
          toEmail: user.email,
          resetUrl,
          expiresMinutes: 30,
        });
      } catch {
        // Never leak reset tokens or email configuration details in production logs or HTTP responses
        console.error("[forgot-password] Reset email dispatch failed.");
      }
    }

    return NextResponse.json({
      submitted: true,
      message: GENERIC_NOTICE,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process password reset request right now." },
      { status: 500 }
    );
  }
}
