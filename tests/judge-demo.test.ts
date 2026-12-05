import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";

const {
  mockAuth,
  mockSignIn,
  mockQueryRaw,
  mockUserFindUnique,
  mockVerificationDeleteMany,
  mockVerificationCreate,
  mockEvidenceFindFirst,
  mockEvidenceDelete,
  mockResetFindUnique,
  mockAccountDeleteMany,
  mockEnsureChallengesSeeded,
  mockTransaction,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockSignIn: vi.fn(),
  mockQueryRaw: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockVerificationDeleteMany: vi.fn(),
  mockVerificationCreate: vi.fn(),
  mockEvidenceFindFirst: vi.fn(),
  mockEvidenceDelete: vi.fn(),
  mockResetFindUnique: vi.fn(),
  mockAccountDeleteMany: vi.fn(),
  mockEnsureChallengesSeeded: vi.fn(),
  mockTransaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    $queryRaw: mockQueryRaw,
    $transaction: mockTransaction,
    user: {
      findUnique: mockUserFindUnique,
      findFirst: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    verificationToken: {
      deleteMany: mockVerificationDeleteMany,
      create: mockVerificationCreate,
    },
    evidenceArtifact: {
      findFirst: mockEvidenceFindFirst,
      delete: mockEvidenceDelete,
      deleteMany: vi.fn(),
      create: vi.fn(),
    },
    passwordResetToken: {
      findUnique: mockResetFindUnique,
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
import {
  isJudgeDemoEnabled,
  resolveJudgeDemoEmail,
} from "@/lib/demo/judge-seed";
import {
  isDemoUser,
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
import {
  DELETE as evidenceDelete,
} from "@/app/api/evidence/route";
import { PATCH as settingsPatch } from "@/app/api/settings/route";
import { POST as twoFaSetupPost } from "@/app/api/settings/2fa/setup/route";
import { POST as resetPasswordPost } from "@/app/api/auth/reset-password/route";

const ENV_KEYS = [
  "NODE_ENV",
  "JUDGE_DEMO_ENABLED",
  "JUDGE_DEMO_EMAIL",
  "GEMINI_API_KEY",
  "AUTH_URL",
] as const;
const savedEnv: Record<string, string | undefined> = {};

describe("Judge Demo Access System (Phase 8)", () => {
  beforeEach(() => {
    for (const k of ENV_KEYS) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
    vi.clearAllMocks();
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    mockQueryRaw.mockResolvedValue([{ count: 1, ttlSeconds: 900 }]);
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

  it("disables judge demo access cleanly by default and rejects judge-demo logins", async () => {
    expect(isJudgeDemoEnabled({})).toBe(false);
    expect(resolveJudgeDemoEmail({})).toBe("judge-demo@capabl.demo");

    const res = await judgeDemoPost(
      new Request("http://localhost:3000/api/auth/judge-demo", {
        method: "POST",
      })
    );
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.code).toBe("JUDGE_DEMO_DISABLED");

    const denied = await authorizeJudgeDemoProof({
      tokenId: "abc",
      rawSecret: "secret",
    });
    expect(denied).toBeNull();
  });

  it("authenticates strictly single-use nonce for demo user, refuses replay and non-demo targets", async () => {
    process.env.JUDGE_DEMO_ENABLED = "true";
    process.env.JUDGE_DEMO_EMAIL = "judge@capabl.test";

    const rawSecret = "server-only-nonce-secret";
    const expectedHash = hashJudgeDemoSecret(rawSecret);

    // 1. Valid single-use nonce succeeds only for isDemo && role === "judge_demo"
    mockVerificationDeleteMany.mockResolvedValueOnce({ count: 1 });
    mockUserFindUnique.mockResolvedValueOnce({
      id: "demo_user_1",
      name: "Jordan Mercer",
      email: "judge@capabl.test",
      image: null,
      isDemo: true,
      role: "judge_demo",
    });

    const ok = await authorizeJudgeDemoProof({
      tokenId: "tok_1",
      rawSecret,
    });
    expect(ok).toEqual({
      id: "demo_user_1",
      name: "Jordan Mercer",
      email: "judge@capabl.test",
      image: null,
    });
    expect(mockVerificationDeleteMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          identifier: "judge-demo:tok_1",
          token: expectedHash,
        }),
      })
    );

    // 2. Replaying same nonce fails (consumed count === 0)
    mockVerificationDeleteMany.mockResolvedValueOnce({ count: 0 });
    expect(
      await authorizeJudgeDemoProof({ tokenId: "tok_1", rawSecret })
    ).toBeNull();

    // 3. Non-demo user CANNOT be authenticated via judge-demo provider
    mockVerificationDeleteMany.mockResolvedValueOnce({ count: 1 });
    mockUserFindUnique.mockResolvedValueOnce({
      id: "real_user_1",
      name: "Real User",
      email: "judge@capabl.test",
      image: null,
      isDemo: false,
      role: "user",
    });
    expect(
      await authorizeJudgeDemoProof({ tokenId: "tok_2", rawSecret })
    ).toBeNull();

    // 4. Demo user CANNOT authenticate via normal password login
    const hash = await bcrypt.hash("AnyPass123!", 4);
    mockUserFindUnique.mockResolvedValueOnce({
      id: "demo_user_1",
      name: "Jordan Mercer",
      email: "judge@capabl.test",
      image: null,
      passwordHash: hash,
      isDemo: true,
      twoFactorEnabled: false,
      twoFactorVerifiedAt: null,
      twoFactorSecretEnc: null,
      twoFactorLastUsedStep: null,
      twoFactorBackupHashes: [],
    });
    expect(
      await authorizeCredentials({
        email: "judge@capabl.test",
        password: "AnyPass123!",
      })
    ).toBeNull();
  });

  it("enforces rate limiting and Origin CSRF validation on judge-demo and demo/reset", async () => {
    process.env.JUDGE_DEMO_ENABLED = "true";

    // Cross-origin CSRF blocked
    const csrfRes = await judgeDemoPost(
      new Request("https://capabl.test/api/auth/judge-demo", {
        method: "POST",
        headers: {
          host: "capabl.test",
          origin: "https://evil.attacker.test",
        },
      })
    );
    expect(csrfRes.status).toBe(403);

    // Exceeded rate limit -> 429
    mockQueryRaw.mockResolvedValueOnce([{ count: 21, ttlSeconds: 600 }]);
    const rlRes = await judgeDemoPost(
      new Request("http://localhost:3000/api/auth/judge-demo", {
        method: "POST",
        headers: { "x-forwarded-for": "198.51.100.12" },
      })
    );
    expect(rlRes.status).toBe(429);
    expect(rlRes.headers.get("Retry-After")).toBe("600");

    // Non-demo user cannot call POST /api/demo/reset
    mockAuth.mockResolvedValueOnce({
      user: { id: "real_user_1", isDemo: false, role: "user" },
    });
    mockUserFindUnique.mockResolvedValueOnce({
      id: "real_user_1",
      email: "real@capabl.test",
      isDemo: false,
      role: "user",
    });
    const nonDemoReset = await demoResetPost(
      new Request("http://localhost:3000/api/demo/reset", { method: "POST" })
    );
    expect(nonDemoReset.status).toBe(403);
  });

  it("protects demo identity, security settings, GitHub linking, canonical artifacts, and admin controls", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "demo_user_1", isDemo: true, role: "judge_demo" },
    });
    mockUserFindUnique.mockResolvedValue({
      id: "demo_user_1",
      email: "judge-demo@capabl.demo",
      isDemo: true,
      role: "judge_demo",
    });

    expect(isDemoUser({ isDemo: true })).toBe(true);
    expect((await requireNonDemoUser("demo_user_1")).allowed).toBe(false);
    expect((await requireAdminUser("demo_user_1")).response?.status).toBe(403);

    // GitHub connect & delete blocked
    const ghPost = await githubPost(
      new Request("http://localhost:3000/api/integrations/github", {
        method: "POST",
      })
    );
    expect(ghPost.status).toBe(403);
    const ghDel = await githubDelete();
    expect(ghDel.status).toBe(403);

    // Settings identity/security fields blocked
    const idPatch = await settingsPatch(
      new Request("http://localhost:3000/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Hijacked Identity", publicHandle: "evil" }),
      })
    );
    expect(idPatch.status).toBe(403);

    // 2FA setup blocked
    const setup2fa = await twoFaSetupPost(
      new Request("http://localhost:3000/api/settings/2fa/setup", {
        method: "POST",
      })
    );
    expect(setup2fa.status).toBe(403);

    // Canonical seeded artifact cannot be deleted, while session-added artifact can
    mockEvidenceFindFirst.mockResolvedValueOnce({
      id: "art_seeded",
      metadata: { seededDemo: true },
    });
    const delSeeded = await evidenceDelete(
      new Request("http://localhost:3000/api/evidence?id=art_seeded", {
        method: "DELETE",
      })
    );
    expect(delSeeded.status).toBe(403);

    // Password reset token for demo user refused
    mockResetFindUnique.mockResolvedValueOnce({
      id: "tok_demo",
      userId: "demo_user_1",
      expiresAt: new Date(Date.now() + 300_000),
      usedAt: null,
      user: { isDemo: true },
    });
    const demoResetPwd = await resetPasswordPost(
      new Request("http://localhost:3000/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: crypto.randomBytes(24).toString("hex"),
          password: "NewPassword123!",
        }),
      })
    );
    expect(demoResetPwd.status).toBe(403);
  });

  it("enforces cross-tenant isolation and deterministic AI fallback without GEMINI_API_KEY", async () => {
    // Demo user attempting to delete real user's artifact gets 404 (scoped by userId: session.user.id)
    mockAuth.mockResolvedValueOnce({
      user: { id: "demo_user_1", isDemo: true, role: "judge_demo" },
    });
    mockEvidenceFindFirst.mockResolvedValueOnce(null);

    const crossTenantDel = await evidenceDelete(
      new Request("http://localhost:3000/api/evidence?id=real_user_art_99", {
        method: "DELETE",
      })
    );
    expect(crossTenantDel.status).toBe(404);
    expect(mockEvidenceFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "real_user_art_99", userId: "demo_user_1" },
      })
    );

    // Deterministic AI fallback when GEMINI_API_KEY is unset
    const opening = await generateInterviewOpening({
      targetRole: "Senior Full-Stack Engineer",
      category: "System Design",
      difficulty: "Hard",
    });
    expect(opening.provider).toBe("deterministic-fallback");
    expect(opening.prompt.length).toBeGreaterThan(20);

    const workplaceEval = await evaluateWorkplaceSubmission({
      title: "API Gateway Latency Triage",
      prompt: "Eliminate retry amplification and protect core availability.",
      criteria: [
        {
          name: "Circuit Breaking",
          weight: 50,
          guidance: "Prevent retry storms",
        },
        {
          name: "Observability",
          weight: 50,
          guidance: "p99 alerts",
        },
      ],
      keywordChecks: [
        {
          id: "k1",
          criterion: "Circuit Breaking",
          keywords: ["circuit", "retry", "bulkhead"],
        },
      ],
      architectureChoice: "Circuit breakers and retry budgets",
      tradeoffs: "Shed non-critical calls with jittered backoff",
      executionPlan: "Canary rollout with p99 SLO alert",
    });
    expect(workplaceEval.provider).toBe("deterministic-fallback");
    expect(workplaceEval.overallScore).toBeGreaterThan(0);
  });
});
