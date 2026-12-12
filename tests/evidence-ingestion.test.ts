import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  MAX_RESUME_BYTES,
  ResumeValidationError,
  normalizeResumeText,
  validateResumeFile,
} from "@/lib/parsers/resume";

const mockAuth = vi.fn();
const mockAccountFindFirst = vi.fn();
const mockAccountDeleteMany = vi.fn();
const mockArtifactDeleteMany = vi.fn();
const mockArtifactCreate = vi.fn();
const mockUserUpdate = vi.fn();
const mockTransaction = vi.fn();
const mockSyncRepos = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
  isGitHubOAuthEnabled: true,
}));

vi.mock("@/lib/db", () => ({
  db: {
    account: {
      findFirst: (...args: unknown[]) => mockAccountFindFirst(...args),
      deleteMany: (...args: unknown[]) => mockAccountDeleteMany(...args),
    },
    evidenceArtifact: {
      findMany: vi.fn().mockResolvedValue([]),
      deleteMany: (...args: unknown[]) => mockArtifactDeleteMany(...args),
      create: (...args: unknown[]) => mockArtifactCreate(...args),
    },
    user: {
      findUnique: vi.fn().mockResolvedValue({
        isDemo: false,
        targetRole: "Senior Full-Stack Engineer",
        githubSyncEtag: null,
        githubPrivateCodeConsent: false,
      }),
      update: (...args: unknown[]) => mockUserUpdate(...args),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

vi.mock("@/lib/github/sync", () => ({
  GitHubRateLimitError: class GitHubRateLimitError extends Error {},
  syncGitHubRepositories: (...args: unknown[]) => mockSyncRepos(...args),
  resolveGitHubLoginFromToken: vi.fn().mockResolvedValue("octocat"),
}));

vi.mock("@/lib/github/analyze", () => ({
  analyzeGitHubRepositories: vi.fn().mockResolvedValue({
    ok: false,
    aiStatus: "unavailable",
    provider: "none",
    model: null,
    message: "AI unavailable",
    repositories: [],
    skillEvidence: [],
  }),
}));

describe("resume magic-byte & size validation", () => {
  it("accepts valid PDF and DOCX signatures and rejects spoofed or oversized files", () => {
    expect(
      validateResumeFile({
        name: "resume.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.7 sample content"),
      })
    ).toBe("pdf");

    expect(
      validateResumeFile({
        name: "cv.docx",
        mimeType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]),
      })
    ).toBe("docx");

    // Spoofed executable disguised as .pdf
    expect(() =>
      validateResumeFile({
        name: "malware.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("#!/bin/sh\nrm -rf /"),
      })
    ).toThrow(ResumeValidationError);

    // Oversized buffer > 10MB
    const bigBuf = Buffer.alloc(MAX_RESUME_BYTES + 1, 0x25);
    bigBuf.write("%PDF-", 0);
    expect(() =>
      validateResumeFile({
        name: "huge.pdf",
        mimeType: "application/pdf",
        buffer: bigBuf,
      })
    ).toThrow(ResumeValidationError);
  });

  it("normalizes whitespace and strips null bytes within bounded character cap", () => {
    const cleaned = normalizeResumeText("Hello\u0000   World\r\n\r\n\r\nNext");
    expect(cleaned).toBe("Hello World\n\nNext");
  });
});

describe("POST /api/evidence/resume", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValue(null);
    const { POST } = await import("@/app/api/evidence/resume/route");
    const res = await POST(
      new Request("http://localhost:3000/api/evidence/resume", { method: "POST" })
    );
    expect(res.status).toBe(401);
  });

  it("rejects spoofed PDF upload with HTTP 400 before DB write", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    const { POST } = await import("@/app/api/evidence/resume/route");

    const form = new FormData();
    const fakeFile = new File(["NOT A PDF"], "resume.pdf", {
      type: "application/pdf",
    });
    form.append("file", fakeFile);

    const res = await POST(
      new Request("http://localhost:3000/api/evidence/resume", {
        method: "POST",
        body: form,
      })
    );
    expect(res.status).toBe(400);
    expect(mockTransaction).not.toHaveBeenCalled();
  });
});

describe("/api/integrations/github route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("syncs sanitized repositories without exposing access_token and cleans up on DELETE", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    mockAccountFindFirst.mockResolvedValueOnce({
      access_token: "gho_secret_token_never_expose",
    });
    mockSyncRepos.mockResolvedValueOnce({
      username: "samyak-dev",
      notModified: false,
      etag: 'W/"1"',
      unchangedCount: 0,
      rateLimitRemaining: 4990,
      repos: [
        {
          repoId: 101,
          name: "capabl-core",
          fullName: "samyak-dev/capabl-core",
          description: "Digital twin engine",
          primaryLanguage: "TypeScript",
          languagesBreakdown: { TypeScript: 42000 },
          stars: 42,
          isPrivate: false,
          htmlUrl: "https://github.com/samyak-dev/capabl-core",
          topics: ["nextjs", "prisma"],
          pushedAt: "2026-12-01T00:00:00Z",
          latestCommitSha: "sha1",
          commitDates: { oldest: "2026-11-01T00:00:00Z", newest: "2026-12-01T00:00:00Z" },
          commitFocusSamples: ["Add digital twin scoring"],
          readmeExcerpt: "# Capabl",
          manifests: [],
          codeExcerpts: [],
          skippedPrivateCode: false,
        },
      ],
    });

    mockArtifactCreate.mockResolvedValueOnce({
      id: "art_gh_1",
      type: "github_repo",
      title: "capabl-core",
      subtitle: "TypeScript • 42 stars",
      sourceUrl: "https://github.com/samyak-dev/capabl-core",
      metadata: { language: "TypeScript", stars: 42 },
      verified: true,
      createdAt: new Date().toISOString(),
    });

    mockTransaction.mockImplementation(async (fn) =>
      fn({
        account: { deleteMany: mockAccountDeleteMany },
        evidenceArtifact: {
          deleteMany: mockArtifactDeleteMany,
          create: mockArtifactCreate,
        },
        user: { update: mockUserUpdate },
      })
    );

    const { POST, DELETE } = await import("@/app/api/integrations/github/route");
    const postRes = await POST(
      new Request("http://localhost/api/integrations/github", {
        method: "POST",
      })
    );
    const postText = await postRes.text();
    expect(postRes.status).toBe(200);
    expect(postText).toContain("samyak-dev");
    expect(postText).not.toContain("gho_secret_token_never_expose");
    expect(postText).not.toContain("access_token");

    const delRes = await DELETE();
    expect(delRes.status).toBe(200);
    expect(mockAccountDeleteMany).toHaveBeenCalledWith({
      where: { userId: "user_1", provider: "github" },
    });
    expect(mockArtifactDeleteMany).toHaveBeenCalledWith({
      where: { userId: "user_1", type: "github_repo" },
    });
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "user_1" },
        data: expect.objectContaining({
          githubUsername: null,
          githubConnectedAt: null,
        }),
      })
    );
  });
});
