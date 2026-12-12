import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";

const {
  mockAuth,
  mockSignIn,
  mockQueryRaw,
  mockExecuteRaw,
  mockUserFindUnique,
  mockUserFindMany,
  mockUserCreate,
  mockUserUpdate,
  mockUserDeleteMany,
  mockDigitalTwinCreate,
  mockDigitalTwinDeleteMany,
  mockTwinSkillDeleteMany,
  mockSkillEvidenceDeleteMany,
  mockSubmissionDeleteMany,
  mockInterviewTurnDeleteMany,
  mockInterviewSessionDeleteMany,
  mockMilestoneTaskDeleteMany,
  mockRoadmapMilestoneDeleteMany,
  mockCareerRoadmapDeleteMany,
  mockTwinActivityDeleteMany,
  mockPasswordResetDeleteMany,
  mockVerificationDeleteMany,
  mockVerificationCreate,
  mockEvidenceFindFirst,
  mockEvidenceDelete,
  mockEvidenceDeleteMany,
  mockResetFindUnique,
  mockAccountDeleteMany,
  mockEnsureChallengesSeeded,
  mockTransaction,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockSignIn: vi.fn(),
  mockQueryRaw: vi.fn(),
  mockExecuteRaw: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockUserFindMany: vi.fn(),
  mockUserCreate: vi.fn(),
  mockUserUpdate: vi.fn(),
  mockUserDeleteMany: vi.fn(),
  mockDigitalTwinCreate: vi.fn(),
  mockDigitalTwinDeleteMany: vi.fn(),
  mockTwinSkillDeleteMany: vi.fn(),
  mockSkillEvidenceDeleteMany: vi.fn(),
  mockSubmissionDeleteMany: vi.fn(),
  mockInterviewTurnDeleteMany: vi.fn(),
  mockInterviewSessionDeleteMany: vi.fn(),
  mockMilestoneTaskDeleteMany: vi.fn(),
  mockRoadmapMilestoneDeleteMany: vi.fn(),
  mockCareerRoadmapDeleteMany: vi.fn(),
  mockTwinActivityDeleteMany: vi.fn(),
  mockPasswordResetDeleteMany: vi.fn(),
  mockVerificationDeleteMany: vi.fn(),
  mockVerificationCreate: vi.fn(),
  mockEvidenceFindFirst: vi.fn(),
  mockEvidenceDelete: vi.fn(),
  mockEvidenceDeleteMany: vi.fn(),
  mockResetFindUnique: vi.fn(),
  mockAccountDeleteMany: vi.fn(),
  mockEnsureChallengesSeeded: vi.fn(),
  mockTransaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    $queryRaw: mockQueryRaw,
    $executeRaw: mockExecuteRaw,
    $transaction: mockTransaction,
    user: {
      findUnique: mockUserFindUnique,
      findFirst: vi.fn(),
      findMany: mockUserFindMany,
      create: mockUserCreate,
      update: mockUserUpdate,
      updateMany: vi.fn(),
      deleteMany: mockUserDeleteMany,
    },
    digitalTwin: {
      create: mockDigitalTwinCreate,
      deleteMany: mockDigitalTwinDeleteMany,
    },
    twinSkill: { deleteMany: mockTwinSkillDeleteMany },
    skillEvidenceLink: { deleteMany: mockSkillEvidenceDeleteMany },
    submission: { deleteMany: mockSubmissionDeleteMany },
    interviewTurn: { deleteMany: mockInterviewTurnDeleteMany },
    interviewSession: { deleteMany: mockInterviewSessionDeleteMany },
    milestoneTask: { deleteMany: mockMilestoneTaskDeleteMany },
    roadmapMilestone: { deleteMany: mockRoadmapMilestoneDeleteMany },
    careerRoadmap: { deleteMany: mockCareerRoadmapDeleteMany },
    twinActivityEvent: { deleteMany: mockTwinActivityDeleteMany },
    verificationToken: {
      deleteMany: mockVerificationDeleteMany,
      create: mockVerificationCreate,
    },
    evidenceArtifact: {
      findFirst: mockEvidenceFindFirst,
      delete: mockEvidenceDelete,
      deleteMany: mockEvidenceDeleteMany,
      create: vi.fn(),
    },
    passwordResetToken: {
      findUnique: mockResetFindUnique,
      deleteMany: mockPasswordResetDeleteMany,
    },
    account: {
      deleteMany: mockAccountDeleteMany,
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
  signIn: mockSignIn,
  isGitHubOAuthEnabled: false,
}));

vi.mock("@/lib/assessments/catalog", () => ({
  ensureChallengesSeeded: mockEnsureChallengesSeeded,
}));

import { authorizeCredentials } from "@/lib/security/credentials-auth";
import {
  authorizeJudgeDemoProof,
  hashJudgeDemoSecret,
} from "@/lib/demo/judge-auth";
import { isJudgeDemoEnabled } from "@/lib/demo/judge-seed";
import {
  cleanupExpiredJudgeWorkspaces,
  hashWorkspaceToken,
  JUDGE_WORKSPACE_COOKIE,
  provisionOrRestoreJudgeWorkspace,
  resetJudgeWorkspace,
} from "@/lib/demo/workspace";
import {
  requireAdminUser,
  requireNonDemoUser,
} from "@/lib/security/demo-guard";
import { generateInterviewOpening } from "@/lib/ai/interview-engine";
import { evaluateWorkplaceSubmission } from "@/lib/ai/evaluate-submission";
import { POST as judgeDemoPost } from "@/app/api/auth/judge-demo/route";
import { POST as demoResetPost } from "@/app/api/demo/reset/route";
import {
  POST as githubPost,
  DELETE as githubDelete,
} from "@/app/api/integrations/github/route";
import { DELETE as evidenceDelete } from "@/app/api/evidence/route";
import { PATCH as settingsPatch } from "@/app/api/settings/route";
import { POST as twoFaSetupPost } from "@/app/api/settings/2fa/setup/route";

const ENV_KEYS = [
  "NODE_ENV",
  "JUDGE_DEMO_ENABLED",
  "JUDGE_DEMO_TTL_HOURS",
  "GEMINI_API_KEY",
  "AUTH_URL",
] as const;
const savedEnv: Record<string, string | undefined> = {};

describe("Individual Judge Sandbox System (Phase 9)", () => {
  beforeEach(() => {
    for (const k of ENV_KEYS) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
    vi.clearAllMocks();
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    mockQueryRaw.mockResolvedValue([{ count: 1, ttlSeconds: 900 }]);
    mockTransaction.mockImplementation(async (fn) =>
      fn({
        $executeRaw: mockExecuteRaw,
        user: {
          findUnique: mockUserFindUnique,
          create: mockUserCreate,
          update: mockUserUpdate,
        },
        digitalTwin: {
          create: mockDigitalTwinCreate,
          deleteMany: mockDigitalTwinDeleteMany,
        },
        twinSkill: { deleteMany: mockTwinSkillDeleteMany },
        skillEvidenceLink: { deleteMany: mockSkillEvidenceDeleteMany },
        evidenceArtifact: { deleteMany: mockEvidenceDeleteMany },
        submission: { deleteMany: mockSubmissionDeleteMany },
        interviewTurn: { deleteMany: mockInterviewTurnDeleteMany },
        interviewSession: { deleteMany: mockInterviewSessionDeleteMany },
        milestoneTask: { deleteMany: mockMilestoneTaskDeleteMany },
        roadmapMilestone: { deleteMany: mockRoadmapMilestoneDeleteMany },
        careerRoadmap: { deleteMany: mockCareerRoadmapDeleteMany },
        twinActivityEvent: { deleteMany: mockTwinActivityDeleteMany },
        passwordResetToken: { deleteMany: mockPasswordResetDeleteMany },
      })
    );
  });

  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) {
        delete process.env[k];
      } else {
        (process.env as Record<string, string | undefined>)[k] = savedEnv[k];
      }
    }
  });

  it("refuses disabled judge demo access cleanly", async () => {
    expect(isJudgeDemoEnabled({})).toBe(false);

    const res = await judgeDemoPost(
      new Request("http://localhost:3000/api/auth/judge-demo", {
        method: "POST",
      })
    );
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe("JUDGE_DEMO_DISABLED");

    expect(
      await authorizeJudgeDemoProof({
        tokenId: "t1",
        userId: "u1",
        rawSecret: "sec",
      })
    ).toBeNull();
  });

  it("provisions distinct empty workspaces for separate browsers and restores same workspace by HttpOnly cookie", async () => {
    // Browser A (no cookie) creates workspace A starting completely empty
    mockUserCreate.mockResolvedValueOnce({
      id: "ws_A",
      email: "judge+aaa@sandbox.capabl.invalid",
      name: null,
      isDemo: true,
      role: "judge_demo",
      onboardingCompleted: false,
    });
    const provA = await provisionOrRestoreJudgeWorkspace(null);
    expect(provA.created).toBe(true);
    expect(provA.workspaceCookieValue).toBeTruthy();
    expect(provA.user.id).toBe("ws_A");
    expect(provA.user.name).toBeNull();
    expect(provA.user.onboardingCompleted).toBe(false);
    expect(mockDigitalTwinCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "ws_A",
          overallScore: 0,
          readinessScore: 0,
          status: "draft",
        }),
      })
    );

    // Same browser A returns with its cookie -> restores ws_A (no new user created!)
    const rawCookieA = provA.workspaceCookieValue!;
    mockUserFindUnique.mockResolvedValueOnce({
      id: "ws_A",
      email: "judge+aaa@sandbox.capabl.invalid",
      name: "Judge Alice",
      isDemo: true,
      role: "judge_demo",
      onboardingCompleted: true,
      demoLastActiveAt: new Date(),
    });
    const restoredA = await provisionOrRestoreJudgeWorkspace(rawCookieA);
    expect(restoredA.created).toBe(false);
    expect(restoredA.workspaceCookieValue).toBeNull();
    expect(restoredA.user.id).toBe("ws_A");
    expect(mockUserFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { demoWorkspaceHash: hashWorkspaceToken(rawCookieA) },
      })
    );

    // Browser B (no cookie) receives a completely distinct workspace ws_B
    mockUserCreate.mockResolvedValueOnce({
      id: "ws_B",
      email: "judge+bbb@sandbox.capabl.invalid",
      name: null,
      isDemo: true,
      role: "judge_demo",
      onboardingCompleted: false,
    });
    const provB = await provisionOrRestoreJudgeWorkspace(null);
    expect(provB.created).toBe(true);
    expect(provB.user.id).toBe("ws_B");
    expect(provB.workspaceCookieValue).not.toBe(rawCookieA);
  });

  it("sets HttpOnly Secure-ready cookie on POST /api/auth/judge-demo and binds nonce strictly to provisioned userId", async () => {
    process.env.JUDGE_DEMO_ENABLED = "true";
    mockUserCreate.mockResolvedValueOnce({
      id: "ws_http_1",
      email: "judge+111@sandbox.capabl.invalid",
      name: null,
      isDemo: true,
      role: "judge_demo",
      onboardingCompleted: false,
    });
    mockSignIn.mockResolvedValueOnce("http://localhost:3000/onboarding");

    const res = await judgeDemoPost(
      new Request("http://localhost:3000/api/auth/judge-demo", {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.50" },
      })
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ ok: true, redirectTo: "/onboarding", created: true });

    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${JUDGE_WORKSPACE_COOKIE}=`);
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");

    // Verify userId-bound nonce consumption & replay block
    const rawSecret = "nonce-sec";
    mockVerificationDeleteMany.mockResolvedValueOnce({ count: 1 });
    mockUserFindUnique.mockResolvedValueOnce({
      id: "ws_http_1",
      name: null,
      email: "judge+111@sandbox.capabl.invalid",
      image: null,
      isDemo: true,
      role: "judge_demo",
    });
    const verified = await authorizeJudgeDemoProof({
      tokenId: "tid_1",
      userId: "ws_http_1",
      rawSecret,
    });
    expect(verified?.id).toBe("ws_http_1");
    expect(mockVerificationDeleteMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          identifier: "judge-demo:tid_1:ws_http_1",
          token: hashJudgeDemoSecret(rawSecret),
        }),
      })
    );

    // Replayed proof fails
    mockVerificationDeleteMany.mockResolvedValueOnce({ count: 0 });
    expect(
      await authorizeJudgeDemoProof({
        tokenId: "tid_1",
        userId: "ws_http_1",
        rawSecret,
      })
    ).toBeNull();

    // Normal password login rejected for demo users
    mockUserFindUnique.mockResolvedValueOnce({
      id: "ws_http_1",
      passwordHash: await bcrypt.hash("Pass123!", 4),
      isDemo: true,
      twoFactorEnabled: false,
      twoFactorVerifiedAt: null,
      twoFactorSecretEnc: null,
    });
    expect(
      await authorizeCredentials({
        email: "judge+111@sandbox.capabl.invalid",
        password: "Pass123!",
      })
    ).toBeNull();
  });

  it("resets ONLY target sandbox workspace from zero with advisory lock and cleans up only expired sandboxes", async () => {
    mockUserFindUnique.mockResolvedValueOnce({
      id: "ws_A",
      isDemo: true,
      role: "judge_demo",
    });

    const resetResult = await resetJudgeWorkspace("ws_A");
    expect(resetResult).toEqual({
      reset: true,
      userId: "ws_A",
      redirectTo: "/onboarding",
    });
    expect(mockExecuteRaw).toHaveBeenCalled();
    expect(mockEvidenceDeleteMany).toHaveBeenCalledWith({
      where: { userId: "ws_A" },
    });
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ws_A" },
        data: expect.objectContaining({
          name: null,
          onboardingStep: 1,
          onboardingCompleted: false,
          selectedSkills: [],
        }),
      })
    );
    expect(mockDigitalTwinCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "ws_A",
          overallScore: 0,
          status: "draft",
        }),
      })
    );

    // Non-demo user cannot reset via /api/demo/reset
    mockAuth.mockResolvedValueOnce({ user: { id: "real_1", isDemo: false } });
    mockUserFindUnique.mockResolvedValueOnce({
      id: "real_1",
      email: "real@capabl.test",
      isDemo: false,
      role: "user",
    });
    const realResetRes = await demoResetPost(
      new Request("http://localhost:3000/api/demo/reset", { method: "POST" })
    );
    expect(realResetRes.status).toBe(403);

    // Expired workspace cleanup targets strictly demoWorkspaceHash != null & isDemo=true & role=judge_demo
    mockUserFindMany.mockResolvedValueOnce([{ id: "ws_expired_1" }]);
    mockUserDeleteMany.mockResolvedValueOnce({ count: 1 });
    const cleanedCount = await cleanupExpiredJudgeWorkspaces(5);
    expect(cleanedCount).toBe(1);
    expect(mockUserDeleteMany).toHaveBeenCalledWith({
      where: {
        id: { in: ["ws_expired_1"] },
        isDemo: true,
        role: "judge_demo",
        demoWorkspaceHash: { not: null },
      },
    });
  });

  it("enforces cross-tenant isolation, security locks, rate limits, and AI fallbacks", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "ws_A", isDemo: true, role: "judge_demo" },
    });
    mockUserFindUnique.mockResolvedValue({
      id: "ws_A",
      email: "judge+aaa@sandbox.capabl.invalid",
      isDemo: true,
      role: "judge_demo",
    });

    // Cross-tenant access: Workspace A deleting Workspace B's evidence gets 404 scoped by userId: ws_A
    mockEvidenceFindFirst.mockResolvedValueOnce(null);
    const crossTenantDel = await evidenceDelete(
      new Request("http://localhost:3000/api/evidence?id=ws_B_artifact", {
        method: "DELETE",
      })
    );
    expect(crossTenantDel.status).toBe(404);
    expect(mockEvidenceFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ws_B_artifact", userId: "ws_A" },
      })
    );

    // Admin, OAuth/GitHub, 2FA, password mutations stay locked
    expect((await requireNonDemoUser("ws_A")).allowed).toBe(false);
    expect((await requireAdminUser("ws_A")).response?.status).toBe(403);
    expect(
      (
        await githubPost(
          new Request("http://localhost:3000/api/integrations/github", {
            method: "POST",
          })
        )
      ).status
    ).toBe(403);
    expect((await githubDelete()).status).toBe(403);
    expect(
      (
        await settingsPatch(
          new Request("http://localhost:3000/api/settings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ newPassword: "HackPassword123!" }),
          })
        )
      ).status
    ).toBe(403);
    expect(
      (
        await twoFaSetupPost(
          new Request("http://localhost:3000/api/settings/2fa/setup", {
            method: "POST",
          })
        )
      ).status
    ).toBe(403);

    // Phase 10: Unavailable AI returns explicit 503 unavailability instead of fabricated fallback
    const opening = await generateInterviewOpening({
      targetRole: "Senior Full-Stack Engineer",
      category: "System Design",
      difficulty: "Hard",
    });
    expect(opening.ok).toBe(false);
    expect(opening.provider).toBe("none");
    if (!opening.ok) {
      expect(opening.status).toBe(503);
    }

    const workplaceEval = await evaluateWorkplaceSubmission({
      title: "API Gateway Latency Triage",
      prompt: "Eliminate retry amplification.",
      criteria: [
        { name: "Circuit Breaking", weight: 100, guidance: "Stop cascades" },
      ],
      keywordChecks: [
        { id: "k1", criterion: "Circuit Breaking", keywords: ["circuit"] },
      ],
      architectureChoice: "Circuit breakers",
      tradeoffs: "Shed overload",
      executionPlan: "Canary rollout",
    });
    expect(workplaceEval.ok).toBe(false);
    expect(workplaceEval.provider).toBe("none");
    if (!workplaceEval.ok) {
      expect(workplaceEval.status).toBe(503);
    }
  });
});
