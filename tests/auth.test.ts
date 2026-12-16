import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { encode } from "next-auth/jwt";
import { isProtectedPath, proxy } from "@/proxy";
import { buildContentSecurityPolicy } from "@/lib/security/headers";
import { registerSchema } from "@/lib/validation";

const mockFindUnique = vi.fn();
const mockUpdate = vi.fn();
const mockTwinCreate = vi.fn();
const mockTransaction = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    user: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
    digitalTwin: {
      create: (...args: unknown[]) => mockTwinCreate(...args),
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

  it("decodes __Secure-authjs.session-token even when request nextUrl protocol is http behind proxy", async () => {
    const secret = "test-proxy-secret-value-at-least-32-chars";
    const prevSecret = process.env.AUTH_SECRET;
    process.env.AUTH_SECRET = secret;
    try {
      const jwt = await encode({
        secret,
        salt: "__Secure-authjs.session-token",
        token: { sub: "user_proxy_1", email: "proxy@capabl.ai" },
      });
      const req = new NextRequest("http://internal-host/dashboard", {
        headers: {
          cookie: `__Secure-authjs.session-token=${jwt}`,
        },
      });
      const res = await proxy(req);
      expect(res.status).toBe(200);
      expect(res.headers.get("location")).toBeNull();
    } finally {
      if (prevSecret === undefined) delete process.env.AUTH_SECRET;
      else process.env.AUTH_SECRET = prevSecret;
    }
  });

  it("preserves query string in callbackUrl when redirecting unauthenticated users", async () => {
    const req = new NextRequest("https://capabl.test/onboarding?step=6&github=connected");
    const res = await proxy(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://capabl.test/auth?callbackUrl=%2Fonboarding%3Fstep%3D6%26github%3Dconnected"
    );
  });

  it("allows OAuth redirects to Google and GitHub in CSP form-action", () => {
    const csp = buildContentSecurityPolicy();
    expect(csp).toContain("form-action 'self' https://accounts.google.com https://github.com");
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

describe("ensureUserProvisioned", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("provisions publicHandle and initial DigitalTwin for OAuth-created users", async () => {
    mockFindUnique.mockResolvedValueOnce({
      id: "oauth_user_1",
      name: "Ada Lovelace",
      email: "ada@example.com",
      isDemo: false,
      publicHandle: null,
      targetRole: "Senior Full-Stack Engineer",
      digitalTwins: [],
    });
    mockUpdate.mockResolvedValueOnce({ id: "oauth_user_1" });
    mockTwinCreate.mockResolvedValueOnce({ id: "twin_oauth_1" });

    const { ensureUserProvisioned } = await import(
      "@/lib/security/user-provisioning"
    );
    await ensureUserProvisioned("oauth_user_1");

    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "oauth_user_1" },
        data: expect.objectContaining({
          publicHandle: expect.stringMatching(/^ada-lovelace-[a-f0-9]{6}$/),
        }),
      })
    );
    expect(mockTwinCreate).toHaveBeenCalledTimes(1);
    expect(mockTwinCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "oauth_user_1",
          version: "v1.0",
          status: "draft",
        }),
      })
    );
  });

  it("skips provisioning for demo users", async () => {
    mockFindUnique.mockResolvedValueOnce({
      id: "demo_1",
      name: null,
      email: "judge@sandbox.capabl.invalid",
      isDemo: true,
      publicHandle: "judge-123",
      targetRole: "Senior Full-Stack Engineer",
      digitalTwins: [],
    });

    const { ensureUserProvisioned } = await import(
      "@/lib/security/user-provisioning"
    );
    await ensureUserProvisioned("demo_1");

    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockTwinCreate).not.toHaveBeenCalled();
  });
});
