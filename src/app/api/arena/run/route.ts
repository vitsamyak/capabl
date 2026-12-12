import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureChallengesSeeded } from "@/lib/assessments/catalog";
import { runCodeInSandbox, type SandboxTestCase } from "@/lib/sandbox/runner";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import { arenaExecuteSchema } from "@/lib/validation";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.arenaExec,
    userId: session.user.id,
  });
  if (!limitCheck.allowed) {
    return rateLimitResponse(limitCheck);
  }

  try {
    const body = await req.json();
    const parsed = arenaExecuteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid code execution payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    await ensureChallengesSeeded();
    const challenge = await db.assessmentChallenge.findUnique({
      where: { slug: parsed.data.challengeSlug },
      select: { id: true, kind: true, testCases: true },
    });

    if (!challenge || challenge.kind !== "coding") {
      return NextResponse.json(
        { error: "Coding challenge not found" },
        { status: 404 }
      );
    }

    const allCases = Array.isArray(challenge.testCases)
      ? (challenge.testCases as unknown as SandboxTestCase[])
      : [];
    const publicCases = allCases.filter((tc) => !tc.hidden);

    const execution = await runCodeInSandbox({
      language: parsed.data.language,
      code: parsed.data.code,
      testCases: publicCases.length > 0 ? publicCases : allCases,
    });

    if (execution.status === "sandbox_unavailable") {
      return NextResponse.json(
        {
          error:
            execution.error ||
            "Isolated coding sandbox unavailable. Configure SANDBOX_API_URL.",
          execution,
        },
        { status: 503 }
      );
    }

    return NextResponse.json({ execution });
  } catch {
    return NextResponse.json(
      { error: "Unable to execute code in sandbox right now." },
      { status: 500 }
    );
  }
}
