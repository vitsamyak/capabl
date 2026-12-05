import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAuth = vi.fn();
const mockFindUnique = vi.fn();
const mockFindFirst = vi.fn();
const mockUpdate = vi.fn();

vi.mock("@/lib/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
  },
}));

describe("/api/settings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated for GET and PATCH", async () => {
    mockAuth.mockResolvedValue(null);
    const { GET, PATCH } = await import("@/app/api/settings/route");

    const getRes = await GET();
    expect(getRes.status).toBe(401);

    const patchRes = await PATCH(
      new Request("http://localhost:3000/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Updated" }),
      })
    );
    expect(patchRes.status).toBe(401);
  });

  it("rejects invalid publicHandle format with 400", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    const { PATCH } = await import("@/app/api/settings/route");

    const res = await PATCH(
      new Request("http://localhost:3000/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicHandle: "Bad Handle!" }),
      })
    );
    expect(res.status).toBe(400);
  });

  it("updates profile & privacy settings for authenticated user", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user_1" } });
    mockFindFirst.mockResolvedValueOnce(null);
    mockUpdate.mockResolvedValueOnce({
      id: "user_1",
      name: "Samyak G",
      email: "samyak@capabl.ai",
      targetRole: "Staff Engineer",
      isPublic: true,
      publicHandle: "samyak-dev",
    });

    const { PATCH } = await import("@/app/api/settings/route");
    const res = await PATCH(
      new Request("http://localhost:3000/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Samyak G",
          targetRole: "Staff Engineer",
          isPublic: true,
          publicHandle: "samyak-dev",
        }),
      })
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.user.publicHandle).toBe("samyak-dev");
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "user_1" },
      })
    );
  });
});
