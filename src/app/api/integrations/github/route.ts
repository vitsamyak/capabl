import { NextResponse } from "next/server";
import { auth, isGitHubOAuthEnabled } from "@/lib/auth";
import { db } from "@/lib/db";
import { syncGitHubRepositories } from "@/lib/github/sync";
import { triggerContinuousProfileSync } from "@/lib/roadmap/engine";
import { decryptSecret } from "@/lib/security/crypto";
import { requireNonDemoUser } from "@/lib/security/demo-guard";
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
  const userId = session.user.id;

  const nonDemo = await requireNonDemoUser(userId, session.user);
  if (!nonDemo.allowed) {
    return nonDemo.response;
  }

  const account = await db.account.findFirst({
    where: { userId, provider: "github" },
    select: { access_token: true },
  });

  if (!account?.access_token) {
    const message = isGitHubOAuthEnabled
      ? "Connect your GitHub account via OAuth before syncing repositories."
      : "GitHub OAuth is not configured in this environment — add your repositories manually or connect once OAuth keys are set.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const accessToken = decryptSecret(account.access_token);
    const { githubUsername, repos } = await syncGitHubRepositories(accessToken);
    const connectedAt = new Date();

    const artifacts = await db.$transaction(async (tx) => {
      await tx.evidenceArtifact.deleteMany({
        where: { userId, type: "github_repo" },
      });

      const created = [];
      for (const repo of repos) {
        const row = await tx.evidenceArtifact.create({
          data: {
            userId,
            type: "github_repo",
            title: repo.name,
            subtitle: `${repo.language || "Multi-language"} • ${repo.stars} stars`,
            sourceUrl: repo.htmlUrl,
            verified: true,
            metadata: {
              fullName: repo.fullName,
              description: repo.description,
              language: repo.language,
              stars: repo.stars,
              forks: repo.forks,
              topics: repo.topics,
              updatedAt: repo.updatedAt,
            },
          },
          select: {
            id: true,
            type: true,
            title: true,
            subtitle: true,
            sourceUrl: true,
            metadata: true,
            verified: true,
            createdAt: true,
          },
        });
        created.push(row);
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          githubUsername,
          githubConnectedAt: connectedAt,
        },
      });

      return created;
    });

    await triggerContinuousProfileSync(userId, {
      kind: "github_synced",
      title: `GitHub Repositories Synced (${artifacts.length})`,
      description: `Indexed ${artifacts.length} repositories for @${githubUsername} and recalculated Twin readiness.`,
      scoreDelta: artifacts.length > 0 ? 2 : 0,
    });

    return NextResponse.json({
      githubUsername,
      githubConnectedAt: connectedAt.toISOString(),
      syncedCount: artifacts.length,
      artifacts,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to sync repositories from GitHub right now." },
      { status: 502 }
    );
  }
}

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const nonDemo = await requireNonDemoUser(userId, session.user);
  if (!nonDemo.allowed) {
    return nonDemo.response;
  }

  await db.$transaction(async (tx) => {
    await tx.account.deleteMany({
      where: { userId, provider: "github" },
    });
    await tx.evidenceArtifact.deleteMany({
      where: { userId, type: "github_repo" },
    });
    await tx.user.update({
      where: { id: userId },
      data: {
        githubUsername: null,
        githubConnectedAt: null,
      },
    });
  });

  await triggerContinuousProfileSync(userId, {
    kind: "github_disconnected",
    title: "GitHub Connection Removed",
    description: "Recalculated Digital Twin and roadmap gaps after disconnecting GitHub.",
    scoreDelta: 0,
  });

  return NextResponse.json({ disconnected: true });
}
