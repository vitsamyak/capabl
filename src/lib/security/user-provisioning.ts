import "server-only";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { buildDefaultHandle } from "@/lib/validation";

/**
 * Ensures any newly created or existing OAuth user has a public handle and
 * an initial Digital Twin record matching email/password registration.
 */
export async function ensureUserProvisioned(userId: string): Promise<void> {
  if (!userId || typeof db.user?.findUnique !== "function") {
    return;
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      isDemo: true,
      publicHandle: true,
      targetRole: true,
      digitalTwins: {
        take: 1,
        select: { id: true },
      },
    },
  });

  if (!user || user.isDemo) {
    return;
  }

  if (!user.publicHandle) {
    const baseName =
      user.name?.trim() || user.email?.split("@")[0] || "member";
    const suffix = crypto.randomBytes(3).toString("hex");
    const candidateHandle = buildDefaultHandle(baseName, suffix);

    await db.user
      .update({
        where: { id: user.id },
        data: { publicHandle: candidateHandle },
      })
      .catch(() => {
        logger.warn("auth.provision_handle_failed", { userId: user.id });
      });
  }

  if (
    user.digitalTwins.length === 0 &&
    typeof db.digitalTwin?.create === "function"
  ) {
    await db.digitalTwin
      .create({
        data: {
          userId: user.id,
          version: "v1.0",
          targetRole: user.targetRole || "Senior Full-Stack Engineer",
          overallScore: 0,
          readinessScore: 0,
          status: "draft",
        },
      })
      .catch(() => {
        logger.warn("auth.provision_twin_failed", { userId: user.id });
      });
  }
}
