import { Octokit } from "@octokit/rest";

export class GitHubRateLimitError extends Error {
  retryAfterSeconds: number;
  resetAt: string | null;

  constructor(message: string, retryAfterSeconds: number, resetAt: string | null) {
    super(message);
    this.name = "GitHubRateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
    this.resetAt = resetAt;
  }
}

export interface GitHubFileSnippet {
  path: string;
  content: string;
}

export interface GitHubRepoInspection {
  repoId: number;
  name: string;
  fullName: string;
  htmlUrl: string;
  description: string | null;
  primaryLanguage: string | null;
  languagesBreakdown: Record<string, number>;
  topics: string[];
  stars: number;
  isPrivate: boolean;
  pushedAt: string | null;
  latestCommitSha: string | null;
  commitDates: { oldest: string | null; newest: string | null };
  commitFocusSamples: string[];
  readmeExcerpt: string;
  manifests: GitHubFileSnippet[];
  codeExcerpts: GitHubFileSnippet[];
  skippedPrivateCode: boolean;
  unchanged?: boolean;
}

export interface StoredRepoSnapshot {
  lastSyncedSha?: string | null;
  pushedAt?: string | null;
}

export interface SyncGitHubResult {
  username: string;
  notModified: boolean;
  etag: string | null;
  repos: GitHubRepoInspection[];
  unchangedCount: number;
  rateLimitRemaining: number | null;
}

const MANIFEST_FILES = [
  "package.json",
  "pyproject.toml",
  "go.mod",
  "requirements.txt",
  "Cargo.toml",
  "Dockerfile",
];

const SECRET_OR_LOCK_PATTERNS: RegExp[] = [
  /(^|\/)\.env($|\.)/i,
  /\.pem$/i,
  /\.key$/i,
  /\.p12$/i,
  /\.pfx$/i,
  /(^|\/)id_(rsa|ed25519|ecdsa)/i,
  /secret/i,
  /credential/i,
  /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|Cargo\.lock|poetry\.lock)$/i,
  /\.min\.(js|css)$/i,
  /^(node_modules|dist|build|\.next|\.git)\//i,
];

const CODE_EXTENSION_REGEX = /\.(ts|tsx|js|jsx|py|go|rs|java|sql|prisma)$/i;

export function isSecretOrRestrictedPath(filePath: string): boolean {
  const normalized = filePath.replace(/^\/+/, "");
  return SECRET_OR_LOCK_PATTERNS.some((pattern) => pattern.test(normalized));
}

function assertSafeQuota(headers: Record<string, unknown> | undefined) {
  if (!headers) return null;
  const remainingRaw = headers["x-ratelimit-remaining"];
  const resetRaw = headers["x-ratelimit-reset"];
  const remaining =
    typeof remainingRaw === "string"
      ? Number.parseInt(remainingRaw, 10)
      : typeof remainingRaw === "number"
        ? remainingRaw
        : null;
  const resetEpoch =
    typeof resetRaw === "string"
      ? Number.parseInt(resetRaw, 10)
      : typeof resetRaw === "number"
        ? resetRaw
        : null;

  if (remaining !== null && Number.isFinite(remaining) && remaining < 20) {
    const nowSec = Math.floor(Date.now() / 1000);
    const retryAfterSeconds =
      resetEpoch && resetEpoch > nowSec ? Math.min(3600, resetEpoch - nowSec) : 300;
    const resetAt = resetEpoch ? new Date(resetEpoch * 1000).toISOString() : null;
    throw new GitHubRateLimitError(
      "GitHub API rate limit is nearly exhausted. Please wait a few minutes and try syncing again.",
      retryAfterSeconds,
      resetAt
    );
  }

  return remaining;
}

function decodeBase64Content(encoded: string, limit: number): string {
  return Buffer.from(encoded, "base64")
    .toString("utf8")
    .replace(/\u0000/g, "")
    .slice(0, limit);
}

async function fetchRepoFileContent(
  octokit: Octokit,
  owner: string,
  repo: string,
  path: string,
  maxChars: number
): Promise<string | null> {
  if (isSecretOrRestrictedPath(path)) return null;
  try {
    const res = await octokit.repos.getContent({ owner, repo, path });
    assertSafeQuota(res.headers as Record<string, unknown>);
    if (
      !Array.isArray(res.data) &&
      "type" in res.data &&
      res.data.type === "file" &&
      "content" in res.data &&
      typeof res.data.content === "string"
    ) {
      return decodeBase64Content(res.data.content, maxChars);
    }
    return null;
  } catch (err) {
    if (err instanceof GitHubRateLimitError) throw err;
    return null;
  }
}

export async function syncGitHubRepositories(
  accessToken: string,
  options?: {
    etag?: string | null;
    includePrivateCode?: boolean;
    existingSnapshots?: Record<string, StoredRepoSnapshot>;
  }
): Promise<SyncGitHubResult> {
  const octokit = new Octokit({ auth: accessToken });

  const userResp = await octokit.users.getAuthenticated();
  let remainingQuota = assertSafeQuota(
    userResp.headers as Record<string, unknown>
  );
  const username = userResp.data.login;

  const listHeaders: Record<string, string> = {};
  if (options?.etag) {
    listHeaders["If-None-Match"] = options.etag;
  }

  let reposResponse: Awaited<
    ReturnType<typeof octokit.repos.listForAuthenticatedUser>
  > | null = null;

  try {
    reposResponse = await octokit.repos.listForAuthenticatedUser({
      sort: "pushed",
      direction: "desc",
      per_page: 30,
      page: 1,
      affiliation: "owner,collaborator",
      headers: listHeaders,
    });
  } catch (err) {
    const status =
      typeof (err as { status?: unknown })?.status === "number"
        ? (err as { status: number }).status
        : null;
    if (status === 304) {
      return {
        username,
        notModified: true,
        etag: options?.etag ?? null,
        repos: [],
        unchangedCount: 0,
        rateLimitRemaining: remainingQuota,
      };
    }
    if (status === 403 || status === 429) {
      throw new GitHubRateLimitError(
        "GitHub temporarily paused sync requests due to API rate limits. Please try again shortly.",
        300,
        null
      );
    }
    throw err;
  }

  remainingQuota =
    assertSafeQuota(reposResponse.headers as Record<string, unknown>) ??
    remainingQuota;
  const nextEtag =
    typeof (reposResponse.headers as Record<string, unknown>)?.etag === "string"
      ? ((reposResponse.headers as Record<string, unknown>).etag as string)
      : null;

  const candidateRepos = reposResponse.data
    .filter((repo) => !repo.fork)
    .slice(0, 10);

  const includePrivateCode = Boolean(options?.includePrivateCode);
  const existingSnapshots = options?.existingSnapshots ?? {};
  const inspected: GitHubRepoInspection[] = [];
  let unchangedCount = 0;

  for (const repo of candidateRepos) {
    const ownerLogin = repo.owner?.login || username;
    const pushedAt = repo.pushed_at ?? null;
    const previous = existingSnapshots[repo.full_name];

    if (
      previous &&
      previous.pushedAt &&
      pushedAt &&
      previous.pushedAt === pushedAt
    ) {
      unchangedCount += 1;
      inspected.push({
        repoId: repo.id,
        name: repo.name,
        fullName: repo.full_name,
        htmlUrl: repo.html_url,
        description: repo.description,
        primaryLanguage: repo.language,
        languagesBreakdown: {},
        topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 8) : [],
        stars: repo.stargazers_count ?? 0,
        isPrivate: Boolean(repo.private),
        pushedAt,
        latestCommitSha: previous.lastSyncedSha ?? null,
        commitDates: { oldest: null, newest: null },
        commitFocusSamples: [],
        readmeExcerpt: "",
        manifests: [],
        codeExcerpts: [],
        skippedPrivateCode: Boolean(repo.private && !includePrivateCode),
        unchanged: true,
      });
      continue;
    }

    let languagesBreakdown: Record<string, number> = {};
    try {
      const langRes = await octokit.repos.listLanguages({
        owner: ownerLogin,
        repo: repo.name,
      });
      remainingQuota =
        assertSafeQuota(langRes.headers as Record<string, unknown>) ??
        remainingQuota;
      languagesBreakdown = langRes.data;
    } catch (err) {
      if (err instanceof GitHubRateLimitError) throw err;
    }

    let latestCommitSha: string | null = null;
    let commitDates: { oldest: string | null; newest: string | null } = {
      oldest: null,
      newest: null,
    };
    let commitFocusSamples: string[] = [];

    try {
      const commitsRes = await octokit.repos.listCommits({
        owner: ownerLogin,
        repo: repo.name,
        per_page: 20,
      });
      remainingQuota =
        assertSafeQuota(commitsRes.headers as Record<string, unknown>) ??
        remainingQuota;
      const commits = commitsRes.data;
      if (commits.length > 0) {
        latestCommitSha = commits[0].sha;
        const newestDate = commits[0].commit.author?.date ?? null;
        const oldestDate =
          commits[commits.length - 1]?.commit.author?.date ?? newestDate;
        commitDates = { oldest: oldestDate, newest: newestDate };
        commitFocusSamples = commits
          .slice(0, 8)
          .map((c) => c.commit.message.split("\n")[0]?.trim() || "")
          .filter(Boolean)
          .map((line) => line.slice(0, 120));
      }
    } catch (err) {
      if (err instanceof GitHubRateLimitError) throw err;
    }

    if (
      previous &&
      previous.lastSyncedSha &&
      latestCommitSha &&
      previous.lastSyncedSha === latestCommitSha
    ) {
      unchangedCount += 1;
      inspected.push({
        repoId: repo.id,
        name: repo.name,
        fullName: repo.full_name,
        htmlUrl: repo.html_url,
        description: repo.description,
        primaryLanguage: repo.language,
        languagesBreakdown,
        topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 8) : [],
        stars: repo.stargazers_count ?? 0,
        isPrivate: Boolean(repo.private),
        pushedAt,
        latestCommitSha,
        commitDates,
        commitFocusSamples,
        readmeExcerpt: "",
        manifests: [],
        codeExcerpts: [],
        skippedPrivateCode: Boolean(repo.private && !includePrivateCode),
        unchanged: true,
      });
      continue;
    }

    const skippedPrivateCode = Boolean(repo.private && !includePrivateCode);
    let readmeExcerpt = "";
    const manifests: GitHubFileSnippet[] = [];
    const codeExcerpts: GitHubFileSnippet[] = [];

    if (!skippedPrivateCode) {
      try {
        const readmeRes = await octokit.repos.getReadme({
          owner: ownerLogin,
          repo: repo.name,
        });
        remainingQuota =
          assertSafeQuota(readmeRes.headers as Record<string, unknown>) ??
          remainingQuota;
        if (typeof readmeRes.data.content === "string") {
          readmeExcerpt = decodeBase64Content(readmeRes.data.content, 6000);
        }
      } catch (err) {
        if (err instanceof GitHubRateLimitError) throw err;
      }

      try {
        const rootDirRes = await octokit.repos.getContent({
          owner: ownerLogin,
          repo: repo.name,
          path: "",
        });
        remainingQuota =
          assertSafeQuota(rootDirRes.headers as Record<string, unknown>) ??
          remainingQuota;

        const rootItems = Array.isArray(rootDirRes.data) ? rootDirRes.data : [];
        const presentManifests = rootItems
          .filter(
            (item) =>
              item.type === "file" &&
              MANIFEST_FILES.includes(item.name) &&
              !isSecretOrRestrictedPath(item.path)
          )
          .slice(0, 4);

        for (const mf of presentManifests) {
          const content = await fetchRepoFileContent(
            octokit,
            ownerLogin,
            repo.name,
            mf.path,
            3500
          );
          if (content) {
            manifests.push({ path: mf.path, content });
          }
        }

        const candidateCodeFiles = rootItems
          .filter(
            (item) =>
              item.type === "file" &&
              CODE_EXTENSION_REGEX.test(item.name) &&
              !isSecretOrRestrictedPath(item.path)
          )
          .map((item) => item.path);

        if (candidateCodeFiles.length < 3) {
          const hasSrc = rootItems.some(
            (item) => item.type === "dir" && item.path === "src"
          );
          if (hasSrc) {
            try {
              const srcRes = await octokit.repos.getContent({
                owner: ownerLogin,
                repo: repo.name,
                path: "src",
              });
              remainingQuota =
                assertSafeQuota(srcRes.headers as Record<string, unknown>) ??
                remainingQuota;
              if (Array.isArray(srcRes.data)) {
                for (const item of srcRes.data) {
                  if (
                    item.type === "file" &&
                    CODE_EXTENSION_REGEX.test(item.name) &&
                    !isSecretOrRestrictedPath(item.path)
                  ) {
                    candidateCodeFiles.push(item.path);
                  }
                }
              }
            } catch (err) {
              if (err instanceof GitHubRateLimitError) throw err;
            }
          }
        }

        for (const codePath of candidateCodeFiles.slice(0, 3)) {
          const content = await fetchRepoFileContent(
            octokit,
            ownerLogin,
            repo.name,
            codePath,
            3500
          );
          if (content) {
            codeExcerpts.push({ path: codePath, content });
          }
        }
      } catch (err) {
        if (err instanceof GitHubRateLimitError) throw err;
      }
    }

    inspected.push({
      repoId: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      htmlUrl: repo.html_url,
      description: repo.description,
      primaryLanguage: repo.language,
      languagesBreakdown,
      topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 8) : [],
      stars: repo.stargazers_count ?? 0,
      isPrivate: Boolean(repo.private),
      pushedAt,
      latestCommitSha,
      commitDates,
      commitFocusSamples,
      readmeExcerpt,
      manifests,
      codeExcerpts,
      skippedPrivateCode,
    });
  }

  return {
    username,
    notModified: false,
    etag: nextEtag,
    repos: inspected,
    unchangedCount,
    rateLimitRemaining: remainingQuota,
  };
}

/**
 * Resolves the authenticated GitHub login from a plaintext OAuth access token.
 * Returns null cleanly if GitHub is unreachable or rejects the token.
 */
export async function resolveGitHubLoginFromToken(
  accessToken: string
): Promise<string | null> {
  const trimmed = accessToken.trim();
  if (!trimmed) return null;

  try {
    const octokit = new Octokit({ auth: trimmed });
    const { data } = await octokit.users.getAuthenticated();
    return typeof data?.login === "string" && data.login.trim().length > 0
      ? data.login.trim()
      : null;
  } catch {
    return null;
  }
}
