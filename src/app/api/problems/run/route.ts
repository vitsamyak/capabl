import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  findProblemByIdOrSlug,
  maskHiddenTestResults,
} from "@/lib/dsa/problems";
import { resolveProblemLanguageCompatibility } from "@/lib/sandbox/languages";
import { runCodeInSandbox, type SandboxTestCase } from "@/lib/sandbox/runner";
import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
} from "@/lib/security/rate-limit";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";
import { problemExecuteSchema } from "@/lib/validation";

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
    const parsed = problemExecuteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid code execution payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const problem = await findProblemByIdOrSlug({
      problemId: parsed.data.problemId,
      slug: parsed.data.slug,
    });

    if (!problem) {
      return NextResponse.json({ error: "Problem not found" }, { status: 404 });
    }

    if (
      !problem.isRunnable ||
      problem.metadataOnly ||
      !problem.licenseVerified
    ) {
      return NextResponse.json(
        {
          error:
            "This external problem is metadata-only and does not include an executable Capabl test harness.",
        },
        { status: 400 }
      );
    }

    const sampleCases = (
      Array.isArray(problem.sampleTestCases)
        ? (problem.sampleTestCases as unknown as SandboxTestCase[])
        : []
    ).map((tc) => ({ ...tc, hidden: false }));

    if (sampleCases.length === 0) {
      return NextResponse.json(
        { error: "No sample test cases available for this problem." },
        { status: 400 }
      );
    }

    const compat = resolveProblemLanguageCompatibility({
      harnessType: problem.harnessType,
      sampleTestCases: problem.sampleTestCases,
      hiddenTestCases: problem.hiddenTestCases,
      starterCode: problem.starterCode,
      isRunnable: problem.isRunnable,
      metadataOnly: problem.metadataOnly,
    });
    if (
      compat.supportedLanguages.length > 0 &&
      !compat.supportedLanguages.includes(parsed.data.language)
    ) {
      return NextResponse.json(
        {
          error: `${parsed.data.language} is not supported by this problem's test harness.`,
        },
        { status: 400 }
      );
    }

    // Never pass hiddenTestCases into /run; strictly run sample cases only
    const execution = await runCodeInSandbox({
      language: parsed.data.language,
      code: parsed.data.code,
      testCases: sampleCases,
    });

    if (execution.status === "sandbox_unavailable") {
      return NextResponse.json(
        {
          error:
            "Code execution service is currently unavailable in this environment.",
          code: "SANDBOX_UNAVAILABLE",
          execution: {
            ...execution,
            results: [],
          },
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      execution: {
        ...execution,
        results: maskHiddenTestResults(execution.results, sampleCases),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to execute sample tests right now." },
      { status: 500 }
    );
  }
}
