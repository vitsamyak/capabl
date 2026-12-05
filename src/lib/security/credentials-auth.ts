import bcrypt from "bcryptjs";
import { CredentialsSignin } from "@auth/core/errors";
import { db } from "@/lib/db";
import { decryptSecret } from "@/lib/security/crypto";
import { consumeBackupCode, verifyTotpCode } from "@/lib/security/totp";
import { loginSchema } from "@/lib/validation";

export class TwoFactorChallengeError extends CredentialsSignin {
  constructor(code: string) {
    super();
    this.code = code;
  }
}

export function isSessionInvalidatedByPasswordReset(
  issuedAtMs: number,
  passwordUpdatedAt: Date | null | undefined
): boolean {
  if (!passwordUpdatedAt) {
    return false;
  }
  return issuedAtMs < passwordUpdatedAt.getTime();
}

export async function authorizeCredentials(rawCredentials: unknown) {
  const parsed = loginSchema.safeParse(rawCredentials);
  if (!parsed.success) return null;

  const user = await db.user.findUnique({
    where: { email: parsed.data.email },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      passwordHash: true,
      isDemo: true,
      twoFactorEnabled: true,
      twoFactorVerifiedAt: true,
      twoFactorSecretEnc: true,
      twoFactorLastUsedStep: true,
      twoFactorBackupHashes: true,
    },
  });

  if (!user || !user.passwordHash || user.isDemo) return null;

  const validPassword = await bcrypt.compare(
    parsed.data.password,
    user.passwordHash
  );
  if (!validPassword) return null;

  if (
    user.twoFactorEnabled &&
    (user.twoFactorVerifiedAt || user.twoFactorSecretEnc)
  ) {
    const totpCode = parsed.data.totpCode?.trim();
    const backupCode = parsed.data.backupCode?.trim();

    if (!totpCode && !backupCode) {
      throw new TwoFactorChallengeError("2FA_REQUIRED");
    }

    if (totpCode) {
      if (!user.twoFactorSecretEnc) {
        throw new TwoFactorChallengeError("INVALID_2FA");
      }

      const secret = decryptSecret(user.twoFactorSecretEnc);
      const verification = verifyTotpCode({
        secretBase32: secret,
        code: totpCode,
        lastUsedStep: user.twoFactorLastUsedStep,
      });

      if (!verification.valid || typeof verification.step !== "number") {
        throw new TwoFactorChallengeError(
          verification.reason === "replayed_code"
            ? "TOTP_REPLAYED"
            : "INVALID_2FA"
        );
      }

      const claimed = await db.user.updateMany({
        where: {
          id: user.id,
          OR: [
            { twoFactorLastUsedStep: null },
            { twoFactorLastUsedStep: { lt: verification.step } },
          ],
        },
        data: { twoFactorLastUsedStep: verification.step },
      });

      if (claimed.count === 0) {
        throw new TwoFactorChallengeError("TOTP_REPLAYED");
      }
    } else if (backupCode) {
      const backupResult = consumeBackupCode(
        backupCode,
        user.twoFactorBackupHashes
      );
      if (!backupResult.valid) {
        throw new TwoFactorChallengeError("INVALID_2FA");
      }

      await db.user.update({
        where: { id: user.id },
        data: { twoFactorBackupHashes: backupResult.remainingHashes },
      });
    }
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
  };
}
