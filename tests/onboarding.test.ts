import { beforeEach, describe, expect, it, vi } from "vitest";
import { evidenceCreateSchema, onboardingPatchSchema } from "@/lib/validation";

const mockAuth = vi.fn();
const mockUserFindUnique = vi.fn();
const mockUserUpdate = vi.fn();
const mockTwinUpdateMany = vi.fn();
const mockArtifactFindMany = vi.fn();
const mockArtifactFindFirst = vi.fn();
const mockArtifactCreate = vi.fn();
const mockArtifactDelete = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: (...args: unknown[]) => mockUserFindUnique(...args),
      update: (...args: unknown[]) => mockUserUpdate(...args),
    },
    digitalTwin: {
      updateMany: (...args: unknown[]) => mockTwinUpdateMany(...args),
    },
    evidenceArtifact: {
      findMany: (...args: unknown[]) => mockArtifactFindMany(...args),
      findFirst: (...args: unknown[]) => mockArtifactFindFirst(...args),
      create: (...args: unknown[]) => mockArtifactCreate(...args),
      delete: (...args: unknown[]) => mockArtifactDelete(...args),
    },
  },
}));

describe("onboarding and evidence validation schemas", () => {
  it("validates onboarding step range and safe http/https evidence URLs", () => {
    expect(
      onboardingPatchSchema.safeParse({ onboardingStep: 9 }).success
    ).toBe(false);
    expect(
      onboardingPatchSchema.safeParse({
        onboardingStep: 4,
        selectedSkills: ["TypeScript", "PostgreSQL"],
      }).success
    ).toBe(true);

    expect(
      evidenceCreateSchema.safeParse({
        type: "project",
        title: "Distributed Cache",
        sourceUrl: "javascript:alert(1)",
      }).success
    ).toBe(false);

    expect(
      evidenceCreateSchema.safeParse({
        type: "certificate",
        title: "AWS Solutions Architect",
        sourceUrl: "https://aws.amazon.com/certification",
      }).success
    ).toBe(true);
  });
});

describe("/api/onboarding route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 for unauthenticated GET and PATCH", async () => {
    mockAuth.mockResolvedValue(null);
    const { GET, PATCH } = await import("@/app/api/onboarding/route");

    const getRes = await GET();
    expect(getRes.status).toBe(401);

    const patchReq = new Request("http://localhost:3000/api/onboarding", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ onboardingStep: 3 }),
    });
    const patchRes = await PATCH(patchReq);
    expect(patchRes.status).toBe(401);
  });

  it("persists onboarding step and fields for authenticated user", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    mockUserUpdate.mockResolvedValueOnce({
      id: "user_1",
      onboardingStep: 4,
      targetRole: "AI / ML Systems Engineer",
      selectedSkills: ["TypeScript", "Python"],
    });
    mockTwinUpdateMany.mockResolvedValueOnce({ count: 1 });

    const { PATCH } = await import("@/app/api/onboarding/route");
    const req = new Request("http://localhost:3000/api/onboarding", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        onboardingStep: 4,
        targetRole: "AI / ML Systems Engineer",
        selectedSkills: ["TypeScript", "Python"],
      }),
    });

    const res = await PATCH(req);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.user.onboardingStep).toBe(4);
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "user_1" },
      })
    );
    expect(mockTwinUpdateMany).toHaveBeenCalledTimes(1);
  });
});

describe("/api/evidence route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 for unauthenticated POST and DELETE", async () => {
    mockAuth.mockResolvedValue(null);
    const { POST, DELETE } = await import("@/app/api/evidence/route");

    const postRes = await POST(
      new Request("http://localhost:3000/api/evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "project", title: "Demo" }),
      })
    );
    expect(postRes.status).toBe(401);

    const delRes = await DELETE(
      new Request("http://localhost:3000/api/evidence?id=art_1", {
        method: "DELETE",
      })
    );
    expect(delRes.status).toBe(401);
  });

  it("creates project artifact and enforces userId ownership on delete", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    mockArtifactCreate.mockResolvedValueOnce({
      id: "art_1",
      type: "project",
      title: "Realtime Engine",
      subtitle: "Rust + WebSockets",
      sourceUrl: "https://github.com/samyak/realtime",
      metadata: { techStack: ["Rust", "WebSockets"] },
      verified: false,
    });

    const { POST, DELETE } = await import("@/app/api/evidence/route");
    const postRes = await POST(
      new Request("http://localhost:3000/api/evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "project",
          title: "Realtime Engine",
          subtitle: "Rust + WebSockets",
          sourceUrl: "https://github.com/samyak/realtime",
          metadata: { techStack: ["Rust", "WebSockets"] },
        }),
      })
    );

    expect(postRes.status).toBe(201);
    expect(mockArtifactCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: "user_1", type: "project" }),
      })
    );

    mockArtifactFindFirst.mockResolvedValueOnce(null);
    const missingDel = await DELETE(
      new Request("http://localhost:3000/api/evidence?id=other_user_art", {
        method: "DELETE",
      })
    );
    expect(missingDel.status).toBe(404);
    expect(mockArtifactDelete).not.toHaveBeenCalled();

    mockArtifactFindFirst.mockResolvedValueOnce({ id: "art_1" });
    mockArtifactDelete.mockResolvedValueOnce({ id: "art_1" });
    const okDel = await DELETE(
      new Request("http://localhost:3000/api/evidence?id=art_1", {
        method: "DELETE",
      })
    );
    expect(okDel.status).toBe(200);
    expect(mockArtifactDelete).toHaveBeenCalledWith({ where: { id: "art_1" } });
  });
});
