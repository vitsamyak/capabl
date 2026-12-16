import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";
import { buildDefaultHandle, registerSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  try {
    const limitCheck = await enforceRateLimit({
      req,
      policy: RATE_LIMIT_POLICIES.authRegister,
    });
    if (!limitCheck.allowed) {
      return rateLimitResponse(limitCheck);
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid registration input",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;
    const existing = await db.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true },
    });

    if (existing) {
      return NextResponse.json(
        {
          error: existing.passwordHash
            ? "An account with this email already exists."
            : "An account with this email already exists via Google or GitHub sign-in. Sign in with that provider or use Forgot Password to set a password.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const handleSuffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6);
    const publicHandle = buildDefaultHandle(name, handleSuffix);

    const user = await db.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          publicHandle,
        },
        select: {
          id: true,
          name: true,
          email: true,
          publicHandle: true,
          createdAt: true,
        },
      });

      await tx.digitalTwin.create({
        data: {
          userId: created.id,
          version: "v1.0",
          targetRole: "Senior Full-Stack Engineer",
          overallScore: 0,
          readinessScore: 0,
          status: "draft",
        },
      });

      return created;
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    logger.error("auth.register_failed", {
      message: err instanceof Error ? err.message : "unknown_error",
    });
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
