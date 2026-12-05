import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { signIn } from "@/lib/auth";
import { ensureChallengesSeeded } from "@/lib/assessments/catalog";
import { db } from "@/lib/db";
import { hashJudgeDemoSecret } from "@/lib/demo/judge-auth";
import { isJudgeDemoEnabled } from "@/lib/demo/judge-seed";
import {
  cleanupExpiredJudgeWorkspaces,
  JUDGE_WORKSPACE_COOKIE,
  JUDGE_WORKSPACE_COOKIE_MAX_AGE_SEC,
  provisionOrRestoreJudgeWorkspace,
} from "@/lib/demo/workspace";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";

function extractCookieValue(req: Request, name: string): string | null {
  const cookieHeader = req.headers.get("cookie");
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    if (key === name) {
      return decodeURIComponent(trimmed.slice(eqIndex + 1).trim());
    }
  }
  return null;
}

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
    await ensureChallengesSeeded();
    const rawCookie = extractCookieValue(req, JUDGE_WORKSPACE_COOKIE);
    const provisioned = await provisionOrRestoreJudgeWorkspace(rawCookie);

    await cleanupExpiredJudgeWorkspaces(5).catch(() => 0);

    const tokenId = crypto.randomBytes(16).toString("hex");
    const rawSecret = crypto.randomBytes(32).toString("base64url");
    const tokenHash = hashJudgeDemoSecret(rawSecret);
    const redirectTo = provisioned.user.onboardingCompleted
      ? "/dashboard"
      : "/onboarding";

    await db.verificationToken.deleteMany({
      where: {
        identifier: { startsWith: "judge-demo:" },
        expires: { lte: new Date() },
      },
    });

    await db.verificationToken.create({
      data: {
        identifier: `judge-demo:${tokenId}:${provisioned.user.id}`,
        token: tokenHash,
        expires: new Date(Date.now() + 30_000),
      },
    });

    const redirectUrl = await signIn("judge-demo", {
      tokenId,
      userId: provisioned.user.id,
      rawSecret,
      redirect: false,
      redirectTo,
    });

    if (typeof redirectUrl === "string" && redirectUrl.includes("error=")) {
      return NextResponse.json(
        { error: "Unable to start Judge Demo session." },
        { status: 500 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      redirectTo,
      created: provisioned.created,
    });

    if (provisioned.workspaceCookieValue) {
      response.cookies.set(
        JUDGE_WORKSPACE_COOKIE,
        provisioned.workspaceCookieValue,
        {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: JUDGE_WORKSPACE_COOKIE_MAX_AGE_SEC,
        }
      );
    }

    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to initialize Judge Demo workspace right now." },
      { status: 500 }
    );
  }
}
