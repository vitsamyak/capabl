import { Octokit } from "@octokit/rest";

export interface SyncedGitHubRepo {
  name: string;
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  htmlUrl: string;
  topics: string[];
  updatedAt: string | null;
}

export interface GitHubSyncOutput {
  githubUsername: string;
  repos: SyncedGitHubRepo[];
}

export async function syncGitHubRepositories(
  accessToken: string
): Promise<GitHubSyncOutput> {
  const octokit = new Octokit({ auth: accessToken });

  const { data: user } = await octokit.rest.users.getAuthenticated();
  const githubUsername = user.login;

  const { data: repos } = await octokit.rest.repos.listForAuthenticatedUser({
    sort: "updated",
    direction: "desc",
    visibility: "public",
    per_page: 12,
  });

  const sanitized: SyncedGitHubRepo[] = repos
    .filter((repo) => !repo.fork)
    .slice(0, 8)
    .map((repo) => ({
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description ? repo.description.slice(0, 240) : null,
      language: repo.language || null,
      stars: repo.stargazers_count ?? 0,
      forks: repo.forks_count ?? 0,
      htmlUrl: repo.html_url,
      topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 8) : [],
      updatedAt: repo.updated_at || null,
    }));

  return {
    githubUsername,
    repos: sanitized,
  };
}
