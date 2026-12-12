import "server-only";
import crypto from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export interface UpstashCredentials {
  url: string;
  token: string;
  fingerprint: string;
}

export interface UpstashRateLimitPolicyShape {
  name: string;
  limit: number;
  windowSec: number;
}

interface UpstashClientCache {
  redisMap: Map<string, Redis>;
  limiterMap: Map<string, Ratelimit>;
}

const globalForUpstash = globalThis as unknown as {
  __capablUpstashCache?: UpstashClientCache;
};

function getCache(): UpstashClientCache {
  if (!globalForUpstash.__capablUpstashCache) {
    globalForUpstash.__capablUpstashCache = {
      redisMap: new Map<string, Redis>(),
      limiterMap: new Map<string, Ratelimit>(),
    };
  }
  return globalForUpstash.__capablUpstashCache;
}

/**
 * Validates Upstash REST configuration without ever echoing secret values
 * or full credentials into error messages.
 */
export function resolveUpstashCredentials(
  env: Record<string, string | undefined> = process.env
): UpstashCredentials {
  const rawUrl = env.UPSTASH_REDIS_REST_URL?.trim();
  const rawToken = env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!rawUrl || !rawToken) {
    throw new Error(
      "Upstash Redis rate-limit configuration is incomplete: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN."
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(
      "Upstash Redis configuration error: UPSTASH_REDIS_REST_URL is not a valid URL."
    );
  }

  const isProd = env.NODE_ENV === "production";
  const allowedProtocol = isProd
    ? parsed.protocol === "https:"
    : parsed.protocol === "https:" || parsed.protocol === "http:";

  if (!allowedProtocol || !parsed.hostname) {
    throw new Error(
      isProd
        ? "Upstash Redis configuration error: UPSTASH_REDIS_REST_URL must use HTTPS in production."
        : "Upstash Redis configuration error: UPSTASH_REDIS_REST_URL must use HTTP or HTTPS."
    );
  }

  const normalizedUrl = parsed.toString().replace(/\/+$/, "");
  const fingerprint = crypto
    .createHash("sha256")
    .update(`${normalizedUrl}\0${rawToken}`, "utf8")
    .digest("hex")
    .slice(0, 16);

  return {
    url: normalizedUrl,
    token: rawToken,
    fingerprint,
  };
}

/**
 * Reuses a singleton Upstash Redis REST client per credential fingerprint
 * across warm serverless function invocations.
 */
export function getUpstashRedisClient(
  env: Record<string, string | undefined> = process.env
): Redis {
  const creds = resolveUpstashCredentials(env);
  const cache = getCache();

  const existing = cache.redisMap.get(creds.fingerprint);
  if (existing) {
    return existing;
  }

  const client = new Redis({
    url: creds.url,
    token: creds.token,
  });
  cache.redisMap.set(creds.fingerprint, client);
  return client;
}

/**
 * Returns a shared `@upstash/ratelimit` sliding-window instance per policy
 * and credential set so ephemeral caches and Redis clients persist cleanly.
 */
export function getSharedUpstashRatelimiter(
  policy: UpstashRateLimitPolicyShape,
  env: Record<string, string | undefined> = process.env
): Ratelimit {
  const creds = resolveUpstashCredentials(env);
  const cache = getCache();
  const cacheKey = `${creds.fingerprint}:${policy.name}:${policy.limit}:${policy.windowSec}`;

  const existing = cache.limiterMap.get(cacheKey);
  if (existing) {
    return existing;
  }

  const redis = getUpstashRedisClient(env);
  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(policy.limit, `${policy.windowSec} s`),
    prefix: `capabl:rl:${policy.name}`,
    analytics: false,
    ephemeralCache: new Map<string, number>(),
  });

  cache.limiterMap.set(cacheKey, limiter);
  return limiter;
}

/**
 * Clears cached Upstash clients and ratelimiters (intended exclusively for isolated unit tests).
 */
export function resetUpstashInstancesForTests(): void {
  const cache = getCache();
  cache.limiterMap.clear();
  cache.redisMap.clear();
}
