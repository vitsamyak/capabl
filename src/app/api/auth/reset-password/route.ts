import crypto from "node:crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { demoForbiddenResponse } from "@/lib/security/demo-guard";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";
import { resetPasswordSchema } from "@/lib/validation";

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
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid reset payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const tokenHash = crypto
      .createHash("sha256")
      .update(parsed.data.token, "utf8")
      .digest("hex");
    const now = new Date();

    const record = await db.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        usedAt: true,
        user: { select: { isDemo: true } },
      },
    });

    if (!record || record.usedAt !== null || record.expiresAt <= now) {
      return NextResponse.json(
        { error: "Reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    if (record.user?.isDemo) {
      return demoForbiddenResponse(
        "Password reset is disabled for the Judge Demo account."
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const updated = await db.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null },
        data: { usedAt: now },
      });
      if (claimed.count === 0) {
        return false;
      }

      await tx.user.update({
        where: { id: record.userId },
        data: {
          passwordHash,
          passwordUpdatedAt: now,
        },
      });

      await tx.session.deleteMany({
        where: { userId: record.userId },
      });

      await tx.twinActivityEvent.create({
        data: {
          userId: record.userId,
          kind: "security",
          title: "Password updated via recovery link",
          description:
            "Previous sessions invalidated after single-use password reset.",
        },
      });

      return true;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Reset link has already been used." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      reset: true,
      message: "Password updated cleanly. Please sign in with your new password.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to reset password right now." },
      { status: 500 }
    );
  }
}
