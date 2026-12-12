import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { evaluateCodeSubmission } from "@/lib/ai/evaluate-submission";
import {
  findProblemByIdOrSlug,
  maskHiddenTestResults,
} from "@/lib/dsa/problems";
import { invalidateUserRecommendations } from "@/lib/dsa/recommendations";
import { getSkillMappingForTopic } from "@/lib/dsa/topics";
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
import { recalculateDigitalTwin } from "@/lib/twin/engine";
import { problemExecuteSchema } from "@/lib/validation";

const DUPLICATE_SUBMISSION_WINDOW_MS = 15_000;

export const maxDuration = 60;

export async function POST(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const limitCheck = await enforceRateLimit({
    req,
    policy: RATE_LIMIT_POLICIES.arenaExec,
    userId,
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
          error: "Invalid coding submission payload",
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
            "This external problem is metadata-only and cannot be graded inside CAPABL.",
        },
        { status: 400 }
      );
    }

    // Prevent rapid duplicate/double-click identical submissions from double-counting attempts/events
    const latestSubmission = await db.problemSubmission.findFirst({
      where: { userId, problemId: problem.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        language: true,
        code: true,
        passedCount: true,
        totalCount: true,
        passRate: true,
        status: true,
        codeQualityScore: true,
        timeComplexity: true,
        spaceComplexity: true,
        aiFeedback: true,
        aiReviewStatus: true,
        createdAt: true,
      },
    });

    if (
      latestSubmission &&
      latestSubmission.language === parsed.data.language &&
      latestSubmission.code.trim() === parsed.data.code.trim() &&
      Date.now() - latestSubmission.createdAt.getTime() <
        DUPLICATE_SUBMISSION_WINDOW_MS
    ) {
      return NextResponse.json(
        {
          duplicate: true,
          message:
            "Identical submission already graded a few seconds ago. Modify your solution before resubmitting.",
          submission: {
            id: latestSubmission.id,
            problemId: problem.id,
            language: latestSubmission.language,
            passedCount: latestSubmission.passedCount,
            totalCount: latestSubmission.totalCount,
            passRate: latestSubmission.passRate,
            status: latestSubmission.status,
            codeQualityScore: latestSubmission.codeQualityScore,
            timeComplexity: latestSubmission.timeComplexity,
            spaceComplexity: latestSubmission.spaceComplexity,
            aiFeedback: latestSubmission.aiFeedback,
            aiReviewStatus: latestSubmission.aiReviewStatus,
            createdAt: latestSubmission.createdAt.toISOString(),
          },
        },
        { status: 409 }
      );
    }

    const sampleCases: SandboxTestCase[] = (
      Array.isArray(problem.sampleTestCases)
        ? (problem.sampleTestCases as unknown as SandboxTestCase[])
        : []
    ).map((tc) => ({ ...tc, hidden: false }));

    const hiddenCases: SandboxTestCase[] = (
      Array.isArray(problem.hiddenTestCases)
        ? (problem.hiddenTestCases as unknown as SandboxTestCase[])
        : []
    ).map((tc) => ({ ...tc, hidden: true }));

    const allCases = [...sampleCases, ...hiddenCases];
    if (allCases.length === 0) {
      return NextResponse.json(
        { error: "No verified test cases available for grading." },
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

    const execution = await runCodeInSandbox({
      language: parsed.data.language,
      code: parsed.data.code,
      testCases: allCases,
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

    const maskedResults = maskHiddenTestResults(execution.results, allCases);
    const totalCount = execution.totalCount || allCases.length;
    const passedCount = execution.passedCount;
    const passRate = totalCount > 0 ? passedCount / totalCount : 0;

    const verdictMatchesPass = !execution.verdict || execution.verdict === "Accepted";
    const submissionStatus =
      execution.status === "passed" &&
      verdictMatchesPass &&
      totalCount > 0 &&
      passedCount === totalCount
        ? "passed"
        : execution.status === "timeout"
          ? "timeout"
          : execution.status === "error"
            ? "error"
            : "failed";

    const isVerifiedPass = submissionStatus === "passed";

    // Request AI code quality review only after sandbox execution finishes
    const evaluation = await evaluateCodeSubmission({
      challengeTitle: problem.title,
      challengePrompt: problem.description.slice(0, 1200),
      language: parsed.data.language,
      code: parsed.data.code,
      passedCount,
      totalCount,
      results: maskedResults,
    });

    const primaryTopicSlug = problem.topics[0]?.topicSlug ?? "arrays";
    const skillMapping = getSkillMappingForTopic(primaryTopicSlug);
    const now = new Date();

    const { submission, progress, twinUpdated } = await db.$transaction(
      async (tx) => {
        const existingProgress = await tx.userProblemProgress.findUnique({
          where: { userId_problemId: { userId, problemId: problem.id } },
          select: {
            status: true,
            attemptsCount: true,
            bestPassRate: true,
            bestScore: true,
            bestTimeTakenSec: true,
            firstSolvedAt: true,
          },
        });

        const alreadySolved = existingProgress?.status === "solved";
        const createdSubmission = await tx.problemSubmission.create({
          data: {
            userId,
            problemId: problem.id,
            language: parsed.data.language,
            code: parsed.data.code,
            passedCount,
            totalCount,
            passRate: Number(passRate.toFixed(4)),
            status: submissionStatus,
            durationMs: execution.durationMs,
            timeTakenSec: parsed.data.timeTakenSec ?? null,
            codeQualityScore: evaluation.codeQualityScore,
            timeComplexity: evaluation.timeComplexity,
            spaceComplexity: evaluation.spaceComplexity,
            aiFeedback: evaluation.feedback,
            aiReviewStatus: evaluation.aiReviewStatus,
            aiProvider: evaluation.provider,
            aiModel: evaluation.model,
            sandboxMode: execution.mode,
          },
          select: {
            id: true,
            problemId: true,
            language: true,
            passedCount: true,
            totalCount: true,
            passRate: true,
            status: true,
            durationMs: true,
            timeTakenSec: true,
            codeQualityScore: true,
            timeComplexity: true,
            spaceComplexity: true,
            aiFeedback: true,
            aiReviewStatus: true,
            aiProvider: true,
            aiModel: true,
            createdAt: true,
          },
        });

        const nextStatus = alreadySolved || isVerifiedPass ? "solved" : "attempted";
        const candidateScore =
          typeof evaluation.codeQualityScore === "number"
            ? Math.round(passRate * 60 + evaluation.codeQualityScore * 0.4)
            : Math.round(passRate * 100);
        const bestPassRate = Math.max(
          existingProgress?.bestPassRate ?? 0,
          Number(passRate.toFixed(4))
        );
        const bestScore = Math.max(
          existingProgress?.bestScore ?? 0,
          isVerifiedPass ? Math.max(70, candidateScore) : candidateScore
        );

        const nextBestTime =
          isVerifiedPass && typeof parsed.data.timeTakenSec === "number"
            ? existingProgress?.bestTimeTakenSec
              ? Math.min(existingProgress.bestTimeTakenSec, parsed.data.timeTakenSec)
              : parsed.data.timeTakenSec
            : existingProgress?.bestTimeTakenSec ?? null;

        const savedProgress = await tx.userProblemProgress.upsert({
          where: { userId_problemId: { userId, problemId: problem.id } },
          update: {
            status: nextStatus,
            attemptsCount: (existingProgress?.attemptsCount ?? 0) + 1,
            bestPassRate,
            bestScore,
            lastLanguage: parsed.data.language,
            lastCode: parsed.data.code,
            bestTimeTakenSec: nextBestTime,
            firstSolvedAt: existingProgress?.firstSolvedAt ?? (isVerifiedPass ? now : null),
            lastAttemptAt: now,
          },
          create: {
            userId,
            problemId: problem.id,
            status: nextStatus,
            attemptsCount: 1,
            bestPassRate,
            bestScore,
            lastLanguage: parsed.data.language,
            lastCode: parsed.data.code,
            bestTimeTakenSec:
              isVerifiedPass && typeof parsed.data.timeTakenSec === "number"
                ? parsed.data.timeTakenSec
                : null,
            firstSolvedAt: isVerifiedPass ? now : null,
            lastAttemptAt: now,
          },
          select: {
            status: true,
            attemptsCount: true,
            bestPassRate: true,
            bestScore: true,
            firstSolvedAt: true,
            lastAttemptAt: true,
          },
        });

        // Digital Twin Integrity: NEVER increase TwinSkill scores on failing/partial attempts!
        // Only meaningful verified passes update DSA-related TwinSkill records.
        let updatedTwinFlag = false;
        if (isVerifiedPass) {
          const activeTwin = await tx.digitalTwin.findFirst({
            where: { userId, status: "active" },
            orderBy: { updatedAt: "desc" },
            select: { id: true },
          });

          const twinId =
            activeTwin?.id ??
            (
              await tx.digitalTwin.create({
                data: { userId, version: "v1.0", status: "active" },
                select: { id: true },
              })
            ).id;

          const skill = await tx.skill.upsert({
            where: { slug: skillMapping.skillSlug },
            update: { name: skillMapping.skillName, domain: skillMapping.domain },
            create: {
              slug: skillMapping.skillSlug,
              name: skillMapping.skillName,
              domain: skillMapping.domain,
            },
          });

          const existingSkill = await tx.twinSkill.findUnique({
            where: { twinId_skillId: { twinId, skillId: skill.id } },
            select: { score: true },
          });

          const difficultyBase = problem.difficulty === "Medium" ? 84 : 76;
          const qualityWeighted =
            typeof evaluation.codeQualityScore === "number"
              ? Math.round(difficultyBase * 0.5 + evaluation.codeQualityScore * 0.5)
              : difficultyBase;
          const nextSkillScore = Math.max(
            existingSkill?.score ?? 0,
            Math.min(96, Math.max(72, qualityWeighted))
          );

          await tx.twinSkill.upsert({
            where: { twinId_skillId: { twinId, skillId: skill.id } },
            update: {
              score: nextSkillScore,
              verificationStatus: "Verified",
              confidence: problem.difficulty === "Medium" ? 0.92 : 0.85,
              sourceKind: "dsa_assessment",
              rationale: `Verified by passing ${passedCount}/${totalCount} tests on ${problem.title} (${problem.difficulty}).`,
              aiProvider: evaluation.provider,
              aiModel: evaluation.model,
            },
            create: {
              twinId,
              skillId: skill.id,
              score: nextSkillScore,
              targetBenchmark: 80,
              verificationStatus: "Verified",
              confidence: problem.difficulty === "Medium" ? 0.92 : 0.85,
              sourceKind: "dsa_assessment",
              rationale: `Verified by passing ${passedCount}/${totalCount} tests on ${problem.title} (${problem.difficulty}).`,
              aiProvider: evaluation.provider,
              aiModel: evaluation.model,
            },
          });

          if (!alreadySolved) {
            await tx.twinActivityEvent.create({
              data: {
                userId,
                kind: "coding_assessment",
                title: `Solved: ${problem.title}`,
                description: `Passed ${passedCount}/${totalCount} tests (${problem.difficulty} • ${problem.topics[0]?.topicName ?? "Algorithms"})`,
                scoreDelta: problem.difficulty === "Medium" ? 4 : 2,
              },
            });
          }

          updatedTwinFlag = true;
        }

        return {
          submission: createdSubmission,
          progress: savedProgress,
          twinUpdated: updatedTwinFlag,
        };
      }
    );

    if (twinUpdated) {
      await recalculateDigitalTwin(userId);
    }

    // Invalidate stale recommendation cache whenever progress meaningfully updates (solve or failure)
    await invalidateUserRecommendations(userId);

    return NextResponse.json(
      {
        submission,
        progress,
        twinUpdated,
        execution: {
          ...execution,
          results: maskedResults,
        },
        evaluation,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to grade problem submission right now." },
      { status: 500 }
    );
  }
}
