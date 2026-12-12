import { db } from "@/lib/db";
import { resolveGitHubLoginFromToken } from "@/lib/github/sync";
import { logger } from "@/lib/logger";
import { decryptSecret, encryptSecret } from "@/lib/security/crypto";

export interface ResolvedGitHubConnection {
  connected: boolean;
  hasToken: boolean;
  needsReconnect: boolean;
  githubUsername: string | null;
  githubConnectedAt: Date | null;
  githubPrivateCodeConsent: boolean;
}

/**
 * Persists a linked GitHub account's username, connection timestamp, and encrypted OAuth
 * token when Auth.js links or re-authenticates a GitHub provider account.
 */
export async function syncGitHubUserIdentity(params: {
  userId: string;
  account?: {
    provider?: string;
    providerAccountId?: string;
    access_token?: string | null;
    scope?: string | null;
  } | null;
  profile?: unknown;
}): Promise<{ login: string | null }> {
  const { userId, account, profile } = params;
  if (!account || account.provider !== "github") {
    return { login: null };
  }

  const rawProfileLogin =
    profile && typeof (profile as { login?: unknown }).login === "string"
      ? (profile as { login: string }).login.trim()
      : "";
  let login: string | null = rawProfileLogin || null;

  if (!login && typeof account.access_token === "string" && account.access_token) {
    login = await resolveGitHubLoginFromToken(account.access_token);
  }

  // Refresh stored encrypted token when an existing linked GitHub user re-authorizes.
  if (
    account.providerAccountId &&
    typeof account.access_token === "string" &&
    account.access_token
  ) {
    await db.account
      .updateMany({
        where: {
          userId,
          provider: "github",
          providerAccountId: account.providerAccountId,
        },
        data: {
          access_token: encryptSecret(account.access_token),
          ...(typeof account.scope === "string" ? { scope: account.scope } : {}),
        },
      })
      .catch(() => {
        logger.warn("auth.github_token_refresh_failed", { userId });
      });
  }

  await db.user
    .update({
      where: { id: userId },
      data: {
        ...(login ? { githubUsername: login } : {}),
        githubConnectedAt: new Date(),
      },
    })
    .catch(() => {
      logger.warn("auth.github_profile_sync_failed", { userId });
    });

  return { login };
}

/**
 * Verifies server-side GitHub Account link state for a user and self-heals missing
 * `githubUsername` or `githubConnectedAt` fields using the encrypted OAuth token.
 */
export async function resolveUserGitHubConnection(
  userId: string
): Promise<ResolvedGitHubConnection> {
  const [account, user] = await Promise.all([
    db.account.findFirst({
      where: { userId, provider: "github" },
      select: { access_token: true },
    }),
    db.user.findUnique({
      where: { id: userId },
      select: {
        githubUsername: true,
        githubConnectedAt: true,
        githubPrivateCodeConsent: true,
      },
    }),
  ]);

  const githubPrivateCodeConsent = Boolean(user?.githubPrivateCodeConsent);
  if (!account?.access_token) {
    return {
      connected: false,
      hasToken: false,
      needsReconnect: Boolean(account),
      githubUsername: user?.githubUsername ?? null,
      githubConnectedAt: user?.githubConnectedAt ?? null,
      githubPrivateCodeConsent,
    };
  }

  let decryptedToken: string | null = null;
  try {
    decryptedToken = decryptSecret(account.access_token);
  } catch {
    return {
      connected: false,
      hasToken: false,
      needsReconnect: true,
      githubUsername: null,
      githubConnectedAt: user?.githubConnectedAt ?? null,
      githubPrivateCodeConsent,
    };
  }

  if (!decryptedToken) {
    return {
      connected: false,
      hasToken: false,
      needsReconnect: true,
      githubUsername: null,
      githubConnectedAt: user?.githubConnectedAt ?? null,
      githubPrivateCodeConsent,
    };
  }

  let githubUsername = user?.githubUsername ?? null;
  let githubConnectedAt = user?.githubConnectedAt ?? null;

  if (!githubUsername || !githubConnectedAt) {
    const resolvedLogin = !githubUsername
      ? await resolveGitHubLoginFromToken(decryptedToken)
      : null;

    if (resolvedLogin || !githubConnectedAt) {
      const nextConnectedAt = githubConnectedAt ?? new Date();
      try {
        const updated = await db.user.update({
          where: { id: userId },
          data: {
            ...(resolvedLogin ? { githubUsername: resolvedLogin } : {}),
            ...(!githubConnectedAt ? { githubConnectedAt: nextConnectedAt } : {}),
          },
          select: {
            githubUsername: true,
            githubConnectedAt: true,
          },
        });
        githubUsername = updated?.githubUsername ?? resolvedLogin ?? githubUsername;
        githubConnectedAt = updated?.githubConnectedAt ?? nextConnectedAt;
      } catch {
        githubUsername = resolvedLogin ?? githubUsername;
        githubConnectedAt = nextConnectedAt;
      }
    }
  }

  return {
    connected: true,
    hasToken: true,
    needsReconnect: false,
    githubUsername,
    githubConnectedAt,
    githubPrivateCodeConsent,
  };
}
