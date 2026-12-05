import { beforeEach, describe, expect, it, vi } from "vitest";
import { isProtectedPath } from "@/middleware";
import { registerSchema } from "@/lib/validation";

const mockFindUnique = vi.fn();
const mockTransaction = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
    $transaction: (...args: unknown[]) => mockTransaction(...args),
  },
}));

describe("middleware protected route matching", () => {
  it("protects workspace routes and /twin exact route", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/settings")).toBe(true);
    expect(isProtectedPath("/twin")).toBe(true);
    expect(isProtectedPath("/arena")).toBe(true);
    expect(isProtectedPath("/interview")).toBe(true);
    expect(isProtectedPath("/analytics")).toBe(true);
    expect(isProtectedPath("/roadmap")).toBe(true);
    expect(isProtectedPath("/onboarding")).toBe(true);
  });

  it("allows public landing, auth, and public Twin handle routes", () => {
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/auth")).toBe(false);
    expect(isProtectedPath("/twin/samyak")).toBe(false);
  });
});

describe("registerSchema validation", () => {
  it("normalizes email and rejects short passwords", () => {
    const valid = registerSchema.safeParse({
      name: "Samyak",
      email: "  SAMYAK@Example.com ",
      password: "Password123!",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("samyak@example.com");
    }

    const invalid = registerSchema.safeParse({
      name: "Samyak",
      email: "bad-email",
      password: "short",
    });
    expect(invalid.success).toBe(false);
  });
});

describe("POST /api/auth/register", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 409 when email already exists", async () => {
    mockFindUnique.mockResolvedValueOnce({ id: "user_1" });
    const { POST } = await import("@/app/api/auth/register/route");

    const req = new Request("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Samyak",
        email: "samyak@capabl.ai",
        password: "StrongPassword123!",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(409);
  });

  it("creates user + initial DigitalTwin without returning passwordHash", async () => {
    mockFindUnique.mockResolvedValueOnce(null);
    const createdTwin = vi.fn().mockResolvedValue({ id: "twin_1" });
    const createdUser = vi.fn().mockResolvedValue({
      id: "user_1",
      name: "Samyak",
      email: "samyak@capabl.ai",
      publicHandle: "samyak-123456",
      createdAt: new Date().toISOString(),
    });

    mockTransaction.mockImplementationOnce(async (fn) =>
      fn({
        user: { create: createdUser },
        digitalTwin: { create: createdTwin },
      })
    );

    const { POST } = await import("@/app/api/auth/register/route");
    const req = new Request("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Samyak",
        email: "samyak@capabl.ai",
        password: "StrongPassword123!",
      }),
    });

    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(201);
    expect(body.user.email).toBe("samyak@capabl.ai");
    expect(body.user.passwordHash).toBeUndefined();
    expect(createdTwin).toHaveBeenCalledTimes(1);
  });
});
