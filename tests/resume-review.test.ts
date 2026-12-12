import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";

const mockAuth = vi.fn();
const mockArtifactFindFirst = vi.fn();
const mockArtifactUpdate = vi.fn();
const mockArtifactDeleteMany = vi.fn();
const mockUserFindUnique = vi.fn();
const mockUserUpdate = vi.fn();
const mockTriggerSync = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    $transaction: async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        evidenceArtifact: {
          update: (...args: unknown[]) => mockArtifactUpdate(...args),
          deleteMany: (...args: unknown[]) => mockArtifactDeleteMany(...args),
        },
        user: {
          findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
          update: (...args: unknown[]) => mockUserUpdate(...args),
        },
      }),
    evidenceArtifact: {
      findFirst: (...args: unknown[]) => mockArtifactFindFirst(...args),
    },
  },
}));

vi.mock("@/lib/roadmap/engine", () => ({
  triggerContinuousProfileSync: (...args: unknown[]) => mockTriggerSync(...args),
}));

vi.mock("@/lib/security/request-origin", () => ({
  validateRequestOrigin: () => ({ valid: true }),
  invalidOriginResponse: () => NextResponse.json({ error: "Invalid origin" }, { status: 403 }),
}));

import { PATCH, DELETE } from "@/app/api/evidence/resume/route";

describe("/api/evidence/resume review PATCH and DELETE", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    mockTriggerSync.mockResolvedValue(undefined);
  });

  it("PATCH approves reviewed resume data and applies education/skills to user profile", async () => {
    mockArtifactFindFirst.mockResolvedValue({
      id: "art_resume_1",
      metadata: { extractedText: "MIT CS TypeScript" },
    });
    mockUserFindUnique.mockResolvedValue({
      selectedSkills: ["React"],
    });
    mockArtifactUpdate.mockResolvedValue({
      id: "art_resume_1",
      aiStatus: "approved",
      aiProvider: "gemini",
      aiModel: "gemini-3.5-flash",
      metadata: { reviewStatus: "approved" },
    });

    const req = new Request("http://localhost:3000/api/evidence/resume", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        artifactId: "art_resume_1",
        applyToProfile: true,
        structured: {
          candidateSummary: "Full-stack engineer",
          education: [
            { institution: "MIT", degree: "B.S. CS", graduationYear: "2024" },
          ],
          experience: [
            { role: "SWE", company: "Acme", period: "2024-2026", highlights: ["Built APIs"] },
          ],
          projects: [
            { title: "Telemetry", summary: "Tracing", techStack: ["Go", "TypeScript"] },
          ],
          skillClaims: [
            { name: "TypeScript", evidenceQuote: "Built APIs in TypeScript" },
          ],
        },
      }),
    });

    const res = await PATCH(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.approved).toBe(true);
    expect(mockUserUpdate).toHaveBeenCalledWith({
      where: { id: "user_1" },
      data: expect.objectContaining({
        educationInstitution: "MIT",
        educationDegree: "B.S. CS",
        graduationYear: "2024",
        selectedSkills: expect.arrayContaining(["React", "TypeScript"]),
      }),
    });
    expect(mockTriggerSync).toHaveBeenCalledTimes(1);
  });

  it("DELETE removes resume artifacts and clears user resume metadata", async () => {
    const req = new Request("http://localhost:3000/api/evidence/resume", {
      method: "DELETE",
    });
    const res = await DELETE(req);
    expect(res.status).toBe(200);
    expect(mockArtifactDeleteMany).toHaveBeenCalledWith({
      where: { userId: "user_1", type: "resume" },
    });
    expect(mockUserUpdate).toHaveBeenCalledWith({
      where: { id: "user_1" },
      data: { resumeFileName: null, resumeParsedAt: null },
    });
  });
});
