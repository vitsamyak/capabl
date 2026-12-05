import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";

const {
  mockAuth,
  mockUserFindUnique,
  mockUserUpdate,
  mockUserUpdateMany,
  mockResetFindUnique,
  mockResetCreate,
  mockResetDeleteMany,
  mockResetUpdateMany,
  mockSessionDeleteMany,
  mockActivityCreate,
  mockTransaction,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockUserUpdate: vi.fn(),
  mockUserUpdateMany: vi.fn(),
  mockResetFindUnique: vi.fn(),
  mockResetCreate: vi.fn(),
  mockResetDeleteMany: vi.fn(),
  mockResetUpdateMany: vi.fn(),
  mockSessionDeleteMany: vi.fn(),
  mockActivityCreate: vi.fn(),
  mockTransaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    $transaction: mockTransaction,
    user: {
      findUnique: mockUserFindUnique,
      findFirst: vi.fn(),
      update: mockUserUpdate,
      updateMany: mockUserUpdateMany,
    },
    passwordResetToken: {
      findUnique: mockResetFindUnique,
      create: mockResetCreate,
      deleteMany: mockResetDeleteMany,
      updateMany: mockResetUpdateMany,
    },
    session: {
      deleteMany: mockSessionDeleteMany,
    },
    twinActivityEvent: {
      create: mockActivityCreate,
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

import {
  consumeBackupCode,
  generateBackupCodes,
  generateTotpCode,
  generateTotpSecret,
  hashBackupCode,
  verifyTotpCode,
} from "@/lib/security/totp";
import { encryptSecret } from "@/lib/security/crypto";
import { sendPasswordResetEmail } from "@/lib/email/mailer";
import {
  authorizeCredentials,
  isSessionInvalidatedByPasswordReset,
} from "@/lib/security/credentials-auth";
import { POST as forgotPasswordPost } from "@/app/api/auth/forgot-password/route";
import { POST as resetPasswordPost } from "@/app/api/auth/reset-password/route";
import { PATCH as settingsPatch } from "@/app/api/settings/route";

const ENV_KEYS = [
  "NODE_ENV",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "ENCRYPTION_KEY",
  "AUTH_URL",
] as const;
const savedEnv: Record<string, string | undefined> = {};

describe("Auth hardening: Password reset, anti-replay TOTP & recovery codes (07-04)", () => {
  beforeEach(() => {
    for (const k of ENV_KEYS) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
    vi.clearAllMocks();
    mockTransaction.mockImplementation(async (fn) =>
      fn({
        passwordResetToken: {
          findUnique: mockResetFindUnique,
          create: mockResetCreate,
          deleteMany: mockResetDeleteMany,
          updateMany: mockResetUpdateMany,
        },
        user: {
          update: mockUserUpdate,
        },
        session: {
          deleteMany: mockSessionDeleteMany,
        },
        twinActivityEvent: {
          create: mockActivityCreate,
        },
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

  it("enforces RFC 6238 TOTP anti-replay within the same time step and hashes recovery codes", () => {
    const secret = generateTotpSecret();
    const fixedNow = 1_765_000_000_000;
    const step = Math.floor(fixedNow / 1000 / 30);
    const code = generateTotpCode(secret, step);

    const first = verifyTotpCode({
      secretBase32: secret,
      code,
      lastUsedStep: null,
      nowMs: fixedNow,
    });
    expect(first).toEqual({ valid: true, step });

    // Reusing the exact same time step must fail anti-replay
    const replay = verifyTotpCode({
      secretBase32: secret,
      code,
      lastUsedStep: first.step,
      nowMs: fixedNow,
    });
    expect(replay.valid).toBe(false);
    expect(replay.reason).toBe("replayed_code");

    // Next 30s window works cleanly
    const nextStepCode = generateTotpCode(secret, step + 1);
    const nextResult = verifyTotpCode({
      secretBase32: secret,
      code: nextStepCode,
      lastUsedStep: first.step,
      nowMs: fixedNow + 30_000,
    });
    expect(nextResult).toEqual({ valid: true, step: step + 1 });

    // Backup codes are stored exclusively as SHA-256 hashes and consumed once
    const { plaintextCodes, hashedCodes } = generateBackupCodes(8);
    expect(plaintextCodes).toHaveLength(8);
    expect(hashedCodes).toHaveLength(8);
    expect(hashedCodes[0]).toBe(hashBackupCode(plaintextCodes[0]));
    expect(hashedCodes[0]).not.toBe(plaintextCodes[0]);

    const usedOnce = consumeBackupCode(plaintextCodes[0], hashedCodes);
    expect(usedOnce.valid).toBe(true);
    expect(usedOnce.remainingHashes).toHaveLength(7);

    const usedTwice = consumeBackupCode(
      plaintextCodes[0],
      usedOnce.remainingHashes
    );
    expect(usedTwice.valid).toBe(false);
  });

  it("gates dev reset email preview strictly to NODE_ENV=development and refuses missing Resend in production", async () => {
    const consoleSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    const devRes = await sendPasswordResetEmail({
      toEmail: "dev@capabl.test",
      resetUrl: "http://localhost:3000/auth/reset?token=dev-only-token",
      expiresMinutes: 30,
    });
    expect(devRes.mode).toBe("dev-preview");
    consoleSpy.mockRestore();

    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    await expect(
      sendPasswordResetEmail({
        toEmail: "prod@capabl.test",
        resetUrl: "https://capabl.test/auth/reset?token=secret-never-log",
        expiresMinutes: 30,
      })
    ).rejects.toThrow("RESEND_API_KEY");
  });

  it("never exposes reset tokens in HTTP responses, consumes single-use tokens atomically, and invalidates prior sessions", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    const consoleSpy = vi.spyOn(console, "info").mockImplementation(() => {});

    mockUserFindUnique.mockResolvedValueOnce({
      id: "user_reset_1",
      email: "user@capabl.test",
    });

    const forgotRes = await forgotPasswordPost(
      new Request("http://localhost:3000/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "user@capabl.test" }),
      })
    );
    const forgotText = await forgotRes.text();
    expect(forgotRes.status).toBe(200);
    expect(forgotText).not.toContain("/auth/reset?token=");
    expect(mockResetCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user_reset_1",
          tokenHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        }),
      })
    );
    consoleSpy.mockRestore();

    // Expired token rejected
    mockResetFindUnique.mockResolvedValueOnce({
      id: "tok_expired",
      userId: "user_reset_1",
      expiresAt: new Date(Date.now() - 60_000),
      usedAt: null,
    });
    const expiredRes = await resetPasswordPost(
      new Request("http://localhost:3000/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: "a".repeat(32),
          password: "NewPassword123!",
        }),
      })
    );
    expect(expiredRes.status).toBe(400);

    // Valid token updates passwordUpdatedAt & deletes sessions
    const rawToken = "valid-single-use-reset-token-123456";
    const expectedHash = crypto
      .createHash("sha256")
      .update(rawToken, "utf8")
      .digest("hex");

    mockResetFindUnique.mockResolvedValueOnce({
      id: "tok_valid",
      userId: "user_reset_1",
      expiresAt: new Date(Date.now() + 600_000),
      usedAt: null,
    });
    mockResetUpdateMany.mockResolvedValueOnce({ count: 1 });

    const resetRes = await resetPasswordPost(
      new Request("http://localhost:3000/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: rawToken,
          password: "UpdatedStrongPassword1!",
        }),
      })
    );
    expect(resetRes.status).toBe(200);
    expect(mockResetFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tokenHash: expectedHash } })
    );
    expect(mockSessionDeleteMany).toHaveBeenCalledWith({
      where: { userId: "user_reset_1" },
    });
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "user_reset_1" },
        data: expect.objectContaining({
          passwordUpdatedAt: expect.any(Date),
        }),
      })
    );

    const passwordResetTime = new Date(1_765_000_100_000);
    expect(
      isSessionInvalidatedByPasswordReset(1_765_000_050_000, passwordResetTime)
    ).toBe(true);
    expect(
      isSessionInvalidatedByPasswordReset(1_765_000_200_000, passwordResetTime)
    ).toBe(false);
  });

  it("blocks unverified PATCH twoFactorEnabled=true and enforces anti-replay TOTP during login", async () => {
    mockAuth.mockResolvedValueOnce({ user: { id: "user_2fa" } });
    mockUserFindUnique.mockResolvedValueOnce({
      twoFactorEnabled: false,
      twoFactorVerifiedAt: null,
    });

    const patchRes = await settingsPatch(
      new Request("http://localhost:3000/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ twoFactorEnabled: true }),
      })
    );
    expect(patchRes.status).toBe(400);

    // Login-time 2FA enforcement
    const passwordHash = await bcrypt.hash("CorrectHorse9!", 4);
    const secret = generateTotpSecret();
    const secretEnc = encryptSecret(secret);
    const currentStep = Math.floor(Date.now() / 1000 / 30);
    const currentOtp = generateTotpCode(secret, currentStep);

    // Missing TOTP rejects with 2FA_REQUIRED
    mockUserFindUnique.mockResolvedValueOnce({
      id: "user_2fa",
      name: "Test",
      email: "2fa@capabl.test",
      image: null,
      passwordHash,
      twoFactorEnabled: true,
      twoFactorSecretEnc: secretEnc,
      twoFactorLastUsedStep: null,
      twoFactorBackupHashes: [],
    });
    await expect(
      authorizeCredentials({
        email: "2fa@capabl.test",
        password: "CorrectHorse9!",
      })
    ).rejects.toMatchObject({ code: "2FA_REQUIRED" });

    // Valid TOTP succeeds and updates lastUsedStep
    mockUserFindUnique.mockResolvedValueOnce({
      id: "user_2fa",
      name: "Test",
      email: "2fa@capabl.test",
      image: null,
      passwordHash,
      isDemo: false,
      twoFactorEnabled: true,
      twoFactorVerifiedAt: new Date(),
      twoFactorSecretEnc: secretEnc,
      twoFactorLastUsedStep: null,
      twoFactorBackupHashes: [],
    });
    mockUserUpdateMany.mockResolvedValueOnce({ count: 1 });
    const authedUser = await authorizeCredentials({
      email: "2fa@capabl.test",
      password: "CorrectHorse9!",
      totpCode: currentOtp,
    });
    expect(authedUser?.id).toBe("user_2fa");

    // Replaying same code is rejected
    mockUserFindUnique.mockResolvedValueOnce({
      id: "user_2fa",
      name: "Test",
      email: "2fa@capabl.test",
      image: null,
      passwordHash,
      isDemo: false,
      twoFactorEnabled: true,
      twoFactorVerifiedAt: new Date(),
      twoFactorSecretEnc: secretEnc,
      twoFactorLastUsedStep: currentStep,
      twoFactorBackupHashes: [],
    });
    await expect(
      authorizeCredentials({
        email: "2fa@capabl.test",
        password: "CorrectHorse9!",
        totpCode: currentOtp,
      })
    ).rejects.toMatchObject({ code: "TOTP_REPLAYED" });

    // Pre-Phase 7 compatibility: legacy account with unverified twoFactorEnabled=true & null secret does not lock out
    mockUserFindUnique.mockResolvedValueOnce({
      id: "legacy_user_1",
      name: "Legacy User",
      email: "legacy@capabl.test",
      image: null,
      passwordHash,
      isDemo: false,
      twoFactorEnabled: true,
      twoFactorVerifiedAt: null,
      twoFactorSecretEnc: null,
      twoFactorLastUsedStep: null,
      twoFactorBackupHashes: [],
    });
    const legacyAuthed = await authorizeCredentials({
      email: "legacy@capabl.test",
      password: "CorrectHorse9!",
    });
    expect(legacyAuthed?.id).toBe("legacy_user_1");
  });
});
