import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { signIn } from "@/lib/auth";
import { db } from "@/lib/db";
import { hashJudgeDemoSecret } from "@/lib/demo/judge-auth";
import {
  ensureJudgeDemoAccount,
  isJudgeDemoEnabled,
} from "@/lib/demo/judge-seed";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.judgeDemo,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  if (!isJudgeDemoEnabled()) {
    return NextResponse.json(
      {
        error: "Judge demo access is disabled in this environment.",
        code: "JUDGE_DEMO_DISABLED",
      },
      { status: 403 }
    );
  }

  try {
    await ensureJudgeDemoAccount();

    const tokenId = crypto.randomBytes(16).toString("hex");
    const rawSecret = crypto.randomBytes(32).toString("base64url");
    const tokenHash = hashJudgeDemoSecret(rawSecret);

    // Opportunistic expired demo proof cleanup
    await db.verificationToken.deleteMany({
      where: {
        identifier: { startsWith: "judge-demo:" },
        expires: { lte: new Date() },
      },
    });

    await db.verificationToken.create({
      data: {
        identifier: `judge-demo:${tokenId}`,
        token: tokenHash,
        expires: new Date(Date.now() + 30_000),
      },
    });

    const redirectUrl = await signIn("judge-demo", {
      tokenId,
      rawSecret,
      redirect: false,
      redirectTo: "/dashboard",
    });

    if (typeof redirectUrl === "string" && redirectUrl.includes("error=")) {
      return NextResponse.json(
        { error: "Unable to start Judge Demo session." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      redirectTo: "/dashboard",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to initialize Judge Demo access right now." },
      { status: 500 }
    );
  }
}
