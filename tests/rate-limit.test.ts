import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockQueryRaw, mockAuth, mockUserFindUnique } = vi.hoisted(() => ({
  mockQueryRaw: vi.fn(),
  mockAuth: vi.fn(),
  mockUserFindUnique: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    $queryRaw: mockQueryRaw,
    user: {
      findUnique: mockUserFindUnique,
      create: vi.fn(),
    },
    digitalTwinProfile: { create: vi.fn() },
    twinActivityEvent: { create: vi.fn() },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

vi.mock("@/lib/sandbox/runner", () => ({
  runArenaCode: vi.fn(),
}));

import {
  enforceRateLimit,
  RATE_LIMIT_POLICIES,
  rateLimitResponse,
  resolveRateLimitBackend,
} from "@/lib/security/rate-limit";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as arenaRunPost } from "@/app/api/arena/run/route";
import { POST as interviewStartPost } from "@/app/api/interview/start/route";

const ENV_KEYS = [
  "NODE_ENV",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "RATE_LIMIT_BACKEND",
] as const;

const savedEnv: Record<string, string | undefined> = {};

describe("Distributed rate limiting (07-02)", () => {
  beforeEach(() => {
    for (const k of ENV_KEYS) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
    vi.clearAllMocks();
  });

  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) {
        delete process.env[k];
      } else {
        (process.env as Record<string, string | undefined>)[k] = savedEnv[k];
      }
    }
    vi.unstubAllGlobals();
  });

  it("selects Upstash first, falls back to PostgreSQL in dev, and refuses misconfigured prod", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    expect(resolveRateLimitBackend()).toBe("postgres");

    process.env.UPSTASH_REDIS_REST_URL = "https://redis.upstash.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "secret-token";
    expect(resolveRateLimitBackend()).toBe("upstash");

    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    expect(resolveRateLimitBackend()).toBe("misconfigured");

    await expect(
      enforceRateLimit({
        req: new Request("http://localhost/api/test"),
        policy: RATE_LIMIT_POLICIES.authRegister,
      })
    ).rejects.toThrow("Rate-limit backend misconfigured for production");

    process.env.RATE_LIMIT_BACKEND = "postgres";
    expect(resolveRateLimitBackend()).toBe("postgres");
  });

  it("enforces Upstash Redis REST pipeline sliding limits with 429 headers", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.upstash.test/";
    process.env.UPSTASH_REDIS_REST_TOKEN = "upstash-token-123";

    const mockFetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify([{ result: 11 }, { result: 0 }, { result: 42000 }]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", mockFetch);

    const check = await enforceRateLimit({
      req: new Request("http://localhost/api/auth/register", {
        headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
      }),
      policy: RATE_LIMIT_POLICIES.authRegister,
    });

    expect(mockFetch).toHaveBeenCalledWith(
      "https://redis.upstash.test/pipeline",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer upstash-token-123",
        }),
      })
    );
    expect(check.backend).toBe("upstash");
    expect(check.allowed).toBe(false);
    expect(check.remaining).toBe(0);
    expect(check.retryAfterSeconds).toBe(42);
    expect(check.headers["Retry-After"]).toBe("42");

    const res = rateLimitResponse(check);
    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.code).toBe("RATE_LIMIT_EXCEEDED");
    expect(res.headers.get("X-RateLimit-Limit")).toBe("10");
  });

  it("uses atomic PostgreSQL UPSERT path and emits 429 on register, arena/run, and interview/start", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    mockAuth.mockResolvedValue({ user: { id: "user-rl-1" } });

    // 1. Register route exceeds authRegister (limit 10 -> count 11)
    mockQueryRaw.mockResolvedValueOnce([{ count: 11, ttlSeconds: 60 }]);
    const registerRes = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-real-ip": "198.51.100.7" },
        body: JSON.stringify({ email: "a@b.com", password: "Password123!" }),
      })
    );
    expect(registerRes.status).toBe(429);
    expect(registerRes.headers.get("Retry-After")).toBe("60");

    // 2. Arena run exceeds arenaExec (limit 20 -> count 21)
    mockQueryRaw.mockResolvedValueOnce([{ count: 21, ttlSeconds: 45 }]);
    const arenaRes = await arenaRunPost(
      new Request("http://localhost/api/arena/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(arenaRes.status).toBe(429);
    expect(arenaRes.headers.get("X-RateLimit-Remaining")).toBe("0");

    // 3. Interview start exceeds interviewTurn (limit 30 -> count 31)
    mockQueryRaw.mockResolvedValueOnce([{ count: 31, ttlSeconds: 120 }]);
    const interviewRes = await interviewStartPost(
      new Request("http://localhost/api/interview/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(interviewRes.status).toBe(429);
    const body = await interviewRes.json();
    expect(body.code).toBe("RATE_LIMIT_EXCEEDED");
  });
});
