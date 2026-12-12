import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { analyzeGitHubRepositories } from "@/lib/github/analyze";
import { resolveUserGitHubConnection } from "@/lib/github/connection";
import {
  GitHubRateLimitError,
  syncGitHubRepositories,
  type StoredRepoSnapshot,
} from "@/lib/github/sync";
import { logger } from "@/lib/logger";
import { enqueueBackgroundJob } from "@/lib/jobs/runner";
import { triggerContinuousProfileSync } from "@/lib/roadmap/engine";
import { decryptSecret } from "@/lib/security/crypto";
import { requireNonDemoUser } from "@/lib/security/demo-guard";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";

export const maxDuration = 120;

const consentSchema = z.object({
  githubPrivateCodeConsent: z.boolean(),
});

async function revokeGitHubOAuthGrant(accessToken: string): Promise<boolean> {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret || !accessToken) {
    return false;
  }

  try {
    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const res = await fetch(`https://api.github.com/applications/${clientId}/token`, {
      method: "DELETE",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({ access_token: accessToken }),
    });
    return res.ok || res.status === 204 || res.status === 404;
  } catch (err) {
    logger.warn("github.revoke_failed", {
      reason: err instanceof Error ? err.message : "network_error",
    });
    return false;
  }
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  if (session.user.isDemo) {
    return NextResponse.json({
      connected: false,
      hasToken: false,
      needsReconnect: false,
      githubUsername: null,
      githubConnectedAt: null,
      githubPrivateCodeConsent: false,
      artifacts: [],
      isDemo: true,
    });
  }

  const [connection, artifacts] = await Promise.all([
    resolveUserGitHubConnection(userId),
    db.evidenceArtifact.findMany({
      where: { userId, type: "github_repo" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        title: true,
        subtitle: true,
        sourceUrl: true,
        metadata: true,
        verified: true,
        aiStatus: true,
        aiProvider: true,
        aiModel: true,
        createdAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    connected: connection.connected,
    hasToken: connection.hasToken,
    needsReconnect: connection.needsReconnect,
    githubUsername: connection.githubUsername,
    githubConnectedAt: connection.githubConnectedAt?.toISOString() ?? null,
    githubPrivateCodeConsent: connection.githubPrivateCodeConsent,
    artifacts,
  });
}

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
  const demoGate = await requireNonDemoUser(userId, session.user);
  if (!demoGate.allowed) return demoGate.response;

  const [account, userProfile, existingArtifacts] = await Promise.all([
    db.account.findFirst({
      where: { userId, provider: "github" },
      select: { access_token: true },
    }),
    db.user.findUnique({
      where: { id: userId },
      select: {
        targetRole: true,
        githubSyncEtag: true,
        githubPrivateCodeConsent: true,
      },
    }),
    db.evidenceArtifact.findMany({
      where: { userId, type: "github_repo" },
      select: {
        id: true,
        type: true,
        title: true,
        subtitle: true,
        sourceUrl: true,
        metadata: true,
        verified: true,
        aiStatus: true,
        aiProvider: true,
        aiModel: true,
        createdAt: true,
      },
    }),
  ]);

  let decryptedToken: string | null = null;
  if (account?.access_token) {
    try {
      decryptedToken = decryptSecret(account.access_token);
    } catch {
      return NextResponse.json(
        {
          error:
            "Your GitHub connection needs to be refreshed. Please disconnect and reconnect GitHub.",
        },
        { status: 400 }
      );
    }
  }

  if (!decryptedToken) {
    return NextResponse.json(
      {
        error:
          "No GitHub account is connected yet. Connect GitHub via OAuth to import repositories.",
      },
      { status: 400 }
    );
  }

  const existingByFullName = new Map(
    existingArtifacts.map((art) => [art.title, art])
  );
  const existingSnapshots: Record<string, StoredRepoSnapshot> = {};
  for (const art of existingArtifacts) {
    const meta =
      art.metadata && typeof art.metadata === "object"
        ? (art.metadata as Record<string, unknown>)
        : {};
    existingSnapshots[art.title] = {
      lastSyncedSha:
        typeof meta.lastSyncedSha === "string" ? meta.lastSyncedSha : null,
      pushedAt: typeof meta.pushedAt === "string" ? meta.pushedAt : null,
    };
  }

  const targetRole = userProfile?.targetRole || "Senior Full-Stack Engineer";
  const isAsync = new URL(req.url).searchParams.get("async") === "true";

  async function executeGitHubSyncPass(
    setProgress?: (progress: number, stepLabel: string) => Promise<void>
  ) {
    await setProgress?.(20, "Connecting to GitHub API...");
    const syncResult = await syncGitHubRepositories(decryptedToken!, {
      etag: existingArtifacts.length > 0 ? userProfile?.githubSyncEtag : null,
      includePrivateCode: Boolean(userProfile?.githubPrivateCodeConsent),
      existingSnapshots,
    });

    if (syncResult.notModified) {
      if (syncResult.username) {
        await db.user
          .update({
            where: { id: userId },
            data: {
              githubUsername: syncResult.username,
              githubConnectedAt: new Date(),
            },
          })
          .catch(() => {});
      }
      return {
        unchanged: true,
        githubUsername: syncResult.username,
        importedCount: existingArtifacts.length,
        unchangedCount: existingArtifacts.length,
        aiStatus: "unchanged",
        aiProvider: null,
        aiModel: null,
        aiNotice: null,
        artifacts: existingArtifacts,
        message: "Your GitHub repositories are already up to date.",
      };
    }

    await setProgress?.(
      55,
      `Syncing ${syncResult.repos.length} GitHub ${syncResult.repos.length === 1 ? "repository" : "repositories"}...`
    );

    const analysis = await analyzeGitHubRepositories({
      targetRole,
      repos: syncResult.repos,
    });

    await setProgress?.(85, "Saving repository evidence to your Digital Twin...");

    const summaryMap = new Map(
      analysis.repositories.map((item) => [item.fullName, item])
    );
    const currentRepoNames = new Set(syncResult.repos.map((r) => r.fullName));

    const savedArtifacts = await db.$transaction(async (tx) => {
      const staleIds = existingArtifacts
        .filter((a) => !currentRepoNames.has(a.title))
        .map((a) => a.id);

      if (staleIds.length > 0) {
        await tx.evidenceArtifact.deleteMany({
          where: { userId, id: { in: staleIds } },
        });
      }

      const updatedList = [];
      const repoArtifactIdByFullName = new Map<string, string>();

      for (const repo of syncResult.repos) {
        const existing = existingByFullName.get(repo.fullName);
        if (repo.unchanged && existing) {
          updatedList.push(existing);
          repoArtifactIdByFullName.set(repo.fullName, existing.id);
          continue;
        }

        const aiSummary = summaryMap.get(repo.fullName);
        const topLangs = Object.keys(repo.languagesBreakdown).slice(0, 4);
        const frameworks = aiSummary?.frameworks ?? [];
        const subtitleParts = [
          topLangs.join(" / ") || repo.primaryLanguage || "Code",
          `${repo.stars} stars`,
          repo.commitDates.newest
            ? `Active ${repo.commitDates.newest.slice(0, 10)}`
            : null,
        ].filter(Boolean);

        const metaPayload = {
          repoId: repo.repoId,
          stars: repo.stars,
          isPrivate: repo.isPrivate,
          language: repo.primaryLanguage,
          languagesBreakdown: repo.languagesBreakdown,
          topics: repo.topics,
          pushedAt: repo.pushedAt,
          lastSyncedSha: repo.latestCommitSha,
          commitDates: repo.commitDates,
          commitFocusSamples: repo.commitFocusSamples,
          frameworks,
          techStack: Array.from(new Set([...topLangs, ...frameworks])).slice(0, 8),
          summary: aiSummary?.summary ?? repo.description ?? "",
          description: repo.description ?? "",
          manifestsCount: repo.manifests.length,
          codeFilesInspected: repo.codeExcerpts.map((c) => c.path),
          skippedPrivateCode: repo.skippedPrivateCode,
        };

        const dataPayload = {
          type: "github_repo",
          title: repo.fullName,
          subtitle: subtitleParts.join(" • "),
          sourceUrl: repo.htmlUrl,
          verified: false,
          aiStatus: analysis.aiStatus,
          aiProvider: analysis.provider,
          aiModel: analysis.model,
          metadata: metaPayload as unknown as Prisma.InputJsonValue,
        };

        const saved = existing
          ? await tx.evidenceArtifact.update({
              where: { id: existing.id },
              data: dataPayload,
              select: {
                id: true,
                type: true,
                title: true,
                subtitle: true,
                sourceUrl: true,
                metadata: true,
                verified: true,
                aiStatus: true,
                aiProvider: true,
                aiModel: true,
                createdAt: true,
              },
            })
          : await tx.evidenceArtifact.create({
              data: { userId, ...dataPayload },
              select: {
                id: true,
                type: true,
                title: true,
                subtitle: true,
                sourceUrl: true,
                metadata: true,
                verified: true,
                aiStatus: true,
                aiProvider: true,
                aiModel: true,
                createdAt: true,
              },
            });

        updatedList.push(saved);
        repoArtifactIdByFullName.set(repo.fullName, saved.id);
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          githubUsername: syncResult.username,
          githubConnectedAt: new Date(),
          githubSyncEtag: syncResult.etag,
        },
      });

      if (analysis.ok && analysis.skillEvidence.length > 0) {
        const twin = await tx.digitalTwin.findFirst({
          where: { userId, status: "active" },
          orderBy: { updatedAt: "desc" },
          select: { id: true },
        });

        if (twin) {
          for (const item of analysis.skillEvidence) {
            const skill = await tx.skill.upsert({
              where: { slug: item.slug },
              update: { name: item.skillName, domain: item.domain },
              create: {
                slug: item.slug,
                name: item.skillName,
                domain: item.domain,
              },
            });

            const twinSkill = await tx.twinSkill.upsert({
              where: {
                twinId_skillId: { twinId: twin.id, skillId: skill.id },
              },
              update: {
                score: item.score,
                confidence: item.confidence,
                verificationStatus: "Inferred",
                rationale: `${item.rationale} (${item.citation})`,
                sourceKind: "inferred",
                aiProvider: analysis.provider,
                aiModel: analysis.model,
              },
              create: {
                twinId: twin.id,
                skillId: skill.id,
                score: item.score,
                targetBenchmark: 80,
                verificationStatus: "Inferred",
                confidence: item.confidence,
                rationale: `${item.rationale} (${item.citation})`,
                sourceKind: "inferred",
                aiProvider: analysis.provider,
                aiModel: analysis.model,
              },
            });

            const linkedArtifactId = repoArtifactIdByFullName.get(item.repoFullName);
            if (linkedArtifactId) {
              await tx.skillEvidenceLink.upsert({
                where: {
                  twinSkillId_artifactId: {
                    twinSkillId: twinSkill.id,
                    artifactId: linkedArtifactId,
                  },
                },
                update: { weight: 1.0 },
                create: {
                  twinSkillId: twinSkill.id,
                  artifactId: linkedArtifactId,
                  weight: 1.0,
                },
              });
            }
          }
        }
      }

      return updatedList;
    });

    await triggerContinuousProfileSync(userId, {
      kind: "github_synced",
      title: "GitHub Repositories Analyzed",
      description: analysis.ok
        ? `Synced ${savedArtifacts.length} repo(s) for @${syncResult.username} (${syncResult.unchangedCount} unchanged) using ${analysis.provider} (${analysis.model}).`
        : `Imported ${savedArtifacts.length} repo(s) for @${syncResult.username}; AI project summaries pending.`,
      scoreDelta: 0,
    });

    return {
      unchanged: false,
      githubUsername: syncResult.username,
      importedCount: savedArtifacts.length,
      unchangedCount: syncResult.unchangedCount,
      aiStatus: analysis.aiStatus,
      aiProvider: analysis.provider,
      aiModel: analysis.model,
      aiNotice: analysis.ok ? null : analysis.message,
      artifacts: savedArtifacts,
    };
  }

  if (isAsync) {
    const queued = await enqueueBackgroundJob({
      userId,
      kind: "github_sync",
      initialLabel: "Connecting to GitHub API...",
      run: async ({ setProgress }) => {
        const result = await executeGitHubSyncPass(setProgress);
        return {
          githubUsername: result.githubUsername,
          importedCount: result.importedCount,
          unchangedCount: result.unchangedCount,
          unchanged: result.unchanged,
          aiNotice: result.aiNotice,
        };
      },
    });
    return NextResponse.json(
      { queued: true, job: queued.job, deduplicated: queued.deduplicated },
      { status: 202 }
    );
  }

  try {
    const payload = await executeGitHubSyncPass();
    return NextResponse.json(payload);
  } catch (err) {
    if (err instanceof GitHubRateLimitError) {
      return NextResponse.json(
        { error: err.message, retryAfter: err.resetAt },
        {
          status: 429,
          headers: { "Retry-After": String(err.retryAfterSeconds) },
        }
      );
    }
    return NextResponse.json(
      {
        error:
          "Couldn't reach GitHub to read your repositories right now. Please try again in a moment.",
      },
      { status: 502 }
    );
  }
}

export async function PATCH(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;
  const demoGate = await requireNonDemoUser(userId, session.user);
  if (!demoGate.allowed) return demoGate.response;

  try {
    const body = await req.json();
    const parsed = consentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please choose valid private repository consent settings." },
        { status: 400 }
      );
    }

    const updated = await db.user.update({
      where: { id: userId },
      data: {
        githubPrivateCodeConsent: parsed.data.githubPrivateCodeConsent,
        githubPrivateConsentAt: parsed.data.githubPrivateCodeConsent
          ? new Date()
          : null,
      },
      select: {
        githubPrivateCodeConsent: true,
        githubPrivateConsentAt: true,
      },
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Unable to save repository privacy setting." },
      { status: 500 }
    );
  }
}

export async function DELETE(req?: Request) {
  if (req) {
    const originCheck = validateRequestOrigin(req);
    if (!originCheck.valid) {
      return invalidOriginResponse();
    }
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;
  const demoGate = await requireNonDemoUser(userId, session.user);
  if (!demoGate.allowed) return demoGate.response;

  let remoteRevoked = false;
  const account = await db.account.findFirst({
    where: { userId, provider: "github" },
    select: { access_token: true },
  });
  if (account?.access_token) {
    try {
      const decrypted = decryptSecret(account.access_token);
      remoteRevoked = await revokeGitHubOAuthGrant(decrypted);
    } catch {
      remoteRevoked = false;
    }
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
        githubSyncEtag: null,
      },
    });
  });

  await triggerContinuousProfileSync(userId, {
    kind: "github_disconnected",
    title: "GitHub Access Revoked",
    description: remoteRevoked
      ? "Revoked GitHub OAuth grant and cleared synced repositories."
      : "Disconnected GitHub and cleared synced repositories.",
    scoreDelta: 0,
  });

  return NextResponse.json({ disconnected: true, remoteRevoked });
}
