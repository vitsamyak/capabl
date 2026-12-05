import crypto from "node:crypto";
import { db } from "@/lib/db";
import { isJudgeDemoEnabled } from "@/lib/demo/judge-seed";

export function hashJudgeDemoSecret(rawSecret: string): string {
  return crypto.createHash("sha256").update(rawSecret, "utf8").digest("hex");
}

/**
 * Single-use server-only credential verifier bound strictly to a specific
 * individual Judge Demo workspace (`userId`) where `isDemo === true && role === "judge_demo"`.
 * TOTP verification is explicitly bypassed ONLY through this verified nonce channel.
 */
export async function authorizeJudgeDemoProof(rawCredentials: unknown) {
  if (!isJudgeDemoEnabled()) {
    return null;
  }

  if (!rawCredentials || typeof rawCredentials !== "object") {
    return null;
  }

  const creds = rawCredentials as Record<string, unknown>;
  const tokenId =
    typeof creds.tokenId === "string" ? creds.tokenId.trim() : "";
  const userId =
    typeof creds.userId === "string" ? creds.userId.trim() : "";
  const rawSecret =
    typeof creds.rawSecret === "string" ? creds.rawSecret.trim() : "";

  if (!tokenId || !userId || !rawSecret) {
    return null;
  }

  const identifier = `judge-demo:${tokenId}:${userId}`;
  const tokenHash = hashJudgeDemoSecret(rawSecret);
  const now = new Date();

  const consumed = await db.verificationToken.deleteMany({
    where: {
      identifier,
      token: tokenHash,
      expires: { gt: now },
    },
  });

  if (consumed.count !== 1) {
    return null;
  }

  const demoUser = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      isDemo: true,
      role: true,
    },
  });

  if (!demoUser || !demoUser.isDemo || demoUser.role !== "judge_demo") {
    return null;
  }

  return {
    id: demoUser.id,
    name: demoUser.name,
    email: demoUser.email,
    image: demoUser.image,
  };
}
