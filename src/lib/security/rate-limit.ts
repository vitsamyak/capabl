import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export interface RateLimitPolicy {
  name: string;
  limit: number;
  windowSec: number;
}

export const RATE_LIMIT_POLICIES = {
  authRegister: { name: "auth-register", limit: 10, windowSec: 900 },
  forgotPassword: { name: "forgot-password", limit: 5, windowSec: 900 },
  resumeUpload: { name: "resume-upload", limit: 5, windowSec: 900 },
  arenaExec: { name: "arena-exec", limit: 20, windowSec: 300 },
  aiSynthesis: { name: "ai-synthesis", limit: 15, windowSec: 900 },
  interviewTurn: { name: "interview-turn", limit: 30, windowSec: 600 },
  judgeDemo: { name: "judge-demo", limit: 20, windowSec: 900 },
  demoReset: { name: "demo-reset", limit: 10, windowSec: 300 },
} as const satisfies Record<string, RateLimitPolicy>;

export type RateLimitBackend = "upstash" | "postgres" | "misconfigured";

export function resolveRateLimitBackend(): RateLimitBackend {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (upstashUrl && upstashToken) {
    return "upstash";
  }

  const explicit = process.env.RATE_LIMIT_BACKEND?.trim().toLowerCase();
  if (explicit === "postgres") {
    return "postgres";
  }

  if (process.env.NODE_ENV !== "production") {
    return "postgres";
  }

  return "misconfigured";
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

export interface RateLimitCheckResult {
  allowed: boolean;
  backend: RateLimitBackend | "test-bypass";
  limit: number;
  remaining: number;
  resetAtMs: number;
  retryAfterSeconds: number;
  headers: Record<string, string>;
}

function buildRateLimitHeaders(params: {
  limit: number;
  remaining: number;
  resetAtMs: number;
  retryAfterSeconds: number;
}): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(params.limit),
    "X-RateLimit-Remaining": String(Math.max(0, params.remaining)),
    "X-RateLimit-Reset": String(Math.ceil(params.resetAtMs / 1000)),
    ...(params.retryAfterSeconds > 0
      ? { "Retry-After": String(params.retryAfterSeconds) }
      : {}),
  };
}

async function checkUpstashRateLimit(params: {
  key: string;
  policy: RateLimitPolicy;
  nowMs: number;
}): Promise<RateLimitCheckResult> {
  const url = process.env.UPSTASH_REDIS_REST_URL!.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN!.trim();
  const windowMs = params.policy.windowSec * 1000;

  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", params.key],
      ["PEXPIRE", params.key, windowMs, "NX"],
      ["PTTL", params.key],
    ]),
  });

  if (!res.ok) {
    throw new Error(`Upstash Redis HTTP ${res.status}`);
  }

  const pipelineResults = (await res.json()) as Array<{ result?: number }>;
  const count = Number(pipelineResults[0]?.result ?? 1);
  const pttl = Number(pipelineResults[2]?.result ?? windowMs);
  const ttlMs = pttl > 0 ? pttl : windowMs;
  const resetAtMs = params.nowMs + ttlMs;
  const allowed = count <= params.policy.limit;
  const remaining = Math.max(0, params.policy.limit - count);
  const retryAfterSeconds = allowed ? 0 : Math.max(1, Math.ceil(ttlMs / 1000));

  return {
    allowed,
    backend: "upstash",
    limit: params.policy.limit,
    remaining,
    resetAtMs,
    retryAfterSeconds,
    headers: buildRateLimitHeaders({
      limit: params.policy.limit,
      remaining,
      resetAtMs,
      retryAfterSeconds,
    }),
  };
}

async function checkPostgresAtomicRateLimit(params: {
  key: string;
  policy: RateLimitPolicy;
  nowMs: number;
}): Promise<RateLimitCheckResult> {
  if (typeof db.$queryRaw !== "function") {
    const resetAtMs = params.nowMs + params.policy.windowSec * 1000;
    return {
      allowed: true,
      backend: "test-bypass",
      limit: params.policy.limit,
      remaining: params.policy.limit - 1,
      resetAtMs,
      retryAfterSeconds: 0,
      headers: buildRateLimitHeaders({
        limit: params.policy.limit,
        remaining: params.policy.limit - 1,
        resetAtMs,
        retryAfterSeconds: 0,
      }),
    };
  }

  // Single atomic concurrency-safe UPSERT using PostgreSQL's own NOW() clock to avoid timezone skew
  const rows = await db.$queryRaw<
    Array<{ count: number; ttlSeconds: number }>
  >`
    INSERT INTO "RateLimitBucket" ("key", "count", "resetAt", "updatedAt")
    VALUES (
      ${params.key},
      1,
      NOW() + (${params.policy.windowSec} * INTERVAL '1 second'),
      NOW()
    )
    ON CONFLICT ("key") DO UPDATE
    SET
      "count" = CASE
        WHEN "RateLimitBucket"."resetAt" <= NOW() THEN 1
        ELSE "RateLimitBucket"."count" + 1
      END,
      "resetAt" = CASE
        WHEN "RateLimitBucket"."resetAt" <= NOW() THEN NOW() + (${params.policy.windowSec} * INTERVAL '1 second')
        ELSE "RateLimitBucket"."resetAt"
      END,
      "updatedAt" = NOW()
    RETURNING
      "count",
      GREATEST(1, CEIL(EXTRACT(EPOCH FROM ("resetAt" - NOW()))))::int AS "ttlSeconds"
  `;

  const row = rows[0];
  const count = Number(row?.count ?? 1);
  const ttlSeconds = Math.max(
    1,
    Number(row?.ttlSeconds ?? params.policy.windowSec)
  );
  const ttlMs = ttlSeconds * 1000;
  const resetAtMs = params.nowMs + ttlMs;
  const allowed = count <= params.policy.limit;
  const remaining = Math.max(0, params.policy.limit - count);
  const retryAfterSeconds = allowed ? 0 : ttlSeconds;

  return {
    allowed,
    backend: "postgres",
    limit: params.policy.limit,
    remaining,
    resetAtMs,
    retryAfterSeconds,
    headers: buildRateLimitHeaders({
      limit: params.policy.limit,
      remaining,
      resetAtMs,
      retryAfterSeconds,
    }),
  };
}

export async function enforceRateLimit(params: {
  req: Request;
  policy: RateLimitPolicy;
  userId?: string | null;
}): Promise<RateLimitCheckResult> {
  const nowMs = Date.now();
  const backend = resolveRateLimitBackend();

  if (backend === "misconfigured") {
    throw new Error(
      "Rate-limit backend misconfigured for production: set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN or RATE_LIMIT_BACKEND=postgres."
    );
  }

  const ip = getClientIp(params.req);
  const scopeKey = params.userId
    ? `rl:${params.policy.name}:u:${params.userId}`
    : `rl:${params.policy.name}:ip:${ip}`;

  if (backend === "upstash") {
    return checkUpstashRateLimit({
      key: scopeKey,
      policy: params.policy,
      nowMs,
    });
  }

  return checkPostgresAtomicRateLimit({
    key: scopeKey,
    policy: params.policy,
    nowMs,
  });
}

export function rateLimitResponse(check: RateLimitCheckResult) {
  return NextResponse.json(
    {
      error: `Too many requests (${check.retryAfterSeconds}s cooldown). Please wait before retrying.`,
      code: "RATE_LIMIT_EXCEEDED",
      retryAfterSeconds: check.retryAfterSeconds,
    },
    {
      status: 429,
      headers: check.headers,
    }
  );
}
