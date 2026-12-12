import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockQueryRaw,
  mockAuth,
  mockUserFindUnique,
  mockRedisCtor,
  mockRatelimitCtor,
  mockSlidingWindow,
  mockLimit,
} = vi.hoisted(() => ({
  mockQueryRaw: vi.fn(),
  mockAuth: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockRedisCtor: vi.fn(),
  mockRatelimitCtor: vi.fn(),
  mockSlidingWindow: vi.fn((limit: number, window: string) => ({
    kind: "slidingWindow",
    limit,
    window,
  })),
  mockLimit: vi.fn(),
}));

vi.mock("@upstash/redis", () => ({
  Redis: class MockRedis {
    url: string;
    token: string;
    constructor(config: { url: string; token: string }) {
      this.url = config.url;
      this.token = config.token;
      mockRedisCtor(config);
    }
  },
}));

vi.mock("@upstash/ratelimit", () => {
  class MockRatelimit {
    static slidingWindow = mockSlidingWindow;
    config: unknown;
    constructor(config: unknown) {
      this.config = config;
      mockRatelimitCtor(config);
    }
    limit(key: string) {
      return mockLimit(key);
    }
  }
  return { Ratelimit: MockRatelimit };
});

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
import {
  getSharedUpstashRatelimiter,
  getUpstashRedisClient,
  resetUpstashInstancesForTests,
  resolveUpstashCredentials,
} from "@/lib/security/upstash";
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

describe("Distributed rate limiting with @upstash/redis & @upstash/ratelimit", () => {
  beforeEach(() => {
    for (const k of ENV_KEYS) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
    resetUpstashInstancesForTests();
    vi.clearAllMocks();
  });

  afterEach(() => {
    resetUpstashInstancesForTests();
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) {
        delete process.env[k];
      } else {
        (process.env as Record<string, string | undefined>)[k] = savedEnv[k];
      }
    }
  });

  it("preserves all 8 existing rate-limit policies and thresholds", () => {
    expect(RATE_LIMIT_POLICIES).toEqual({
      authRegister: { name: "auth-register", limit: 10, windowSec: 900 },
      forgotPassword: { name: "forgot-password", limit: 5, windowSec: 900 },
      resumeUpload: { name: "resume-upload", limit: 5, windowSec: 900 },
      arenaExec: { name: "arena-exec", limit: 20, windowSec: 300 },
      aiSynthesis: { name: "ai-synthesis", limit: 15, windowSec: 900 },
      interviewTurn: { name: "interview-turn", limit: 30, windowSec: 600 },
      judgeDemo: { name: "judge-demo", limit: 20, windowSec: 900 },
      demoReset: { name: "demo-reset", limit: 10, windowSec: 300 },
    });
  });

  it("selects between Upstash and PostgreSQL accurately and refuses misconfigured production", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    expect(resolveRateLimitBackend()).toBe("postgres");

    process.env.UPSTASH_REDIS_REST_URL = "https://redis.upstash.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "secret-token";
    expect(resolveRateLimitBackend()).toBe("upstash");

    // Explicit postgres override works even when Upstash vars exist
    process.env.RATE_LIMIT_BACKEND = "postgres";
    expect(resolveRateLimitBackend()).toBe("postgres");

    // Explicit upstash backend without credentials in production is misconfigured
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.RATE_LIMIT_BACKEND = "upstash";
    expect(resolveRateLimitBackend()).toBe("misconfigured");

    delete process.env.RATE_LIMIT_BACKEND;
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

  it("reuses singleton Redis & shared Ratelimit instances across requests and tracks allowed checks", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.upstash.test/";
    process.env.UPSTASH_REDIS_REST_TOKEN = "upstash-token-123";
    process.env.RATE_LIMIT_BACKEND = "upstash";

    const resetMs = Date.now() + 60_000;
    mockLimit.mockResolvedValue({
      success: true,
      limit: 20,
      remaining: 19,
      reset: resetMs,
      pending: Promise.resolve(),
    });

    const c1 = getUpstashRedisClient();
    const c2 = getUpstashRedisClient();
    expect(c1).toBe(c2);
    expect(mockRedisCtor).toHaveBeenCalledTimes(1);

    const l1 = getSharedUpstashRatelimiter(RATE_LIMIT_POLICIES.arenaExec);
    const l2 = getSharedUpstashRatelimiter(RATE_LIMIT_POLICIES.arenaExec);
    expect(l1).toBe(l2);
    expect(mockRatelimitCtor).toHaveBeenCalledTimes(1);
    expect(mockSlidingWindow).toHaveBeenCalledWith(20, "300 s");

    const check = await enforceRateLimit({
      req: new Request("http://localhost/api/arena/run"),
      policy: RATE_LIMIT_POLICIES.arenaExec,
      userId: "user-upstash-1",
    });

    expect(mockLimit).toHaveBeenCalledWith("rl:arena-exec:u:user-upstash-1");
    expect(check.backend).toBe("upstash");
    expect(check.allowed).toBe(true);
    expect(check.limit).toBe(20);
    expect(check.remaining).toBe(19);
    expect(check.retryAfterSeconds).toBe(0);
    expect(check.headers["X-RateLimit-Limit"]).toBe("20");
    expect(check.headers["X-RateLimit-Remaining"]).toBe("19");
    expect(check.headers["Retry-After"]).toBeUndefined();
  });

  it("enforces @upstash/ratelimit sliding window rejections with 429 headers", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.upstash.test/";
    process.env.UPSTASH_REDIS_REST_TOKEN = "upstash-token-123";
    process.env.RATE_LIMIT_BACKEND = "upstash";

    mockLimit.mockResolvedValueOnce({
      success: false,
      limit: 10,
      remaining: 0,
      reset: Date.now() + 42_000,
      pending: Promise.resolve(),
    });

    const check = await enforceRateLimit({
      req: new Request("http://localhost/api/auth/register", {
        headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
      }),
      policy: RATE_LIMIT_POLICIES.authRegister,
    });

    expect(mockLimit).toHaveBeenCalledWith("rl:auth-register:ip:203.0.113.10");
    expect(check.backend).toBe("upstash");
    expect(check.allowed).toBe(false);
    expect(check.remaining).toBe(0);
    expect(check.retryAfterSeconds).toBeGreaterThanOrEqual(41);
    expect(check.retryAfterSeconds).toBeLessThanOrEqual(43);

    const res = rateLimitResponse(check);
    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.code).toBe("RATE_LIMIT_EXCEEDED");
    expect(res.headers.get("X-RateLimit-Limit")).toBe("10");
    expect(res.headers.get("X-RateLimit-Remaining")).toBe("0");
    expect(res.headers.get("Retry-After")).toBe(String(check.retryAfterSeconds));
  });

  it("rejects missing or invalid Upstash credentials without leaking secrets", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    process.env.RATE_LIMIT_BACKEND = "upstash";

    expect(() => resolveUpstashCredentials()).toThrow(
      "Upstash Redis rate-limit configuration is incomplete"
    );

    await expect(
      enforceRateLimit({
        req: new Request("http://localhost/api/auth/register"),
        policy: RATE_LIMIT_POLICIES.authRegister,
      })
    ).rejects.toThrow("Upstash Redis rate-limit configuration is incomplete");

    process.env.UPSTASH_REDIS_REST_URL = "not-a-valid-url";
    process.env.UPSTASH_REDIS_REST_TOKEN = "secret-token-should-not-leak";
    expect(() => resolveUpstashCredentials()).toThrow("not a valid URL");
    try {
      resolveUpstashCredentials();
    } catch (err) {
      expect((err as Error).message).not.toContain("secret-token-should-not-leak");
    }

    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.UPSTASH_REDIS_REST_URL = "http://insecure.upstash.test";
    expect(() => resolveUpstashCredentials()).toThrow("must use HTTPS");
  });

  it("fails closed without leaking credentials when Upstash connection fails or times out", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.UPSTASH_REDIS_REST_URL = "https://redis.upstash.test";
    process.env.UPSTASH_REDIS_REST_TOKEN = "super_secret_token_value";
    process.env.RATE_LIMIT_BACKEND = "upstash";

    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    mockLimit.mockRejectedValueOnce(
      new Error(
        "FetchError: https://redis.upstash.test failed Bearer super_secret_token_value"
      )
    );

    await expect(
      enforceRateLimit({
        req: new Request("http://localhost/api/auth/forgot-password"),
        policy: RATE_LIMIT_POLICIES.forgotPassword,
      })
    ).rejects.toThrow("Rate-limiting backend is temporarily unavailable");

    expect(errSpy).toHaveBeenCalled();
    const logged = String(errSpy.mock.calls[0]?.[0] ?? "");
    expect(logged).not.toContain("super_secret_token_value");
    expect(logged).not.toContain("https://redis.upstash.test");

    mockLimit.mockResolvedValueOnce({
      success: true,
      limit: 0,
      remaining: 0,
      reset: 0,
      reason: "timeout",
      pending: Promise.resolve(),
    });

    await expect(
      enforceRateLimit({
        req: new Request("http://localhost/api/auth/forgot-password"),
        policy: RATE_LIMIT_POLICIES.forgotPassword,
      })
    ).rejects.toThrow("Rate-limiting backend timed out");

    errSpy.mockRestore();
  });

  it("uses atomic PostgreSQL UPSERT path and emits 429 on register, arena/run, and interview/start", async () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    process.env.RATE_LIMIT_BACKEND = "postgres";
    mockAuth.mockResolvedValue({ user: { id: "user-rl-1" } });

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
