import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

import { validateEnvironment } from "@/lib/env";
import { scrubSecrets } from "@/lib/logger";
import { config, isProtectedPath } from "@/proxy";

describe("Proxy guard, env validation, secret scrubber & Prisma 6 retention (07-05)", () => {
  it("replaces deprecated middleware with Next.js 16 proxy.ts protecting workspace routes", () => {
    expect(
      fs.existsSync(path.join(process.cwd(), "src", "middleware.ts"))
    ).toBe(false);
    expect(fs.existsSync(path.join(process.cwd(), "src", "proxy.ts"))).toBe(
      true
    );

    expect(isProtectedPath("/twin")).toBe(true);
    expect(isProtectedPath("/assessments")).toBe(true);
    expect(isProtectedPath("/arena/lru-cache")).toBe(true);
    expect(isProtectedPath("/settings")).toBe(true);
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/auth")).toBe(false);
    expect(config.matcher).toContain("/assessments/:path*");
  });

  it("enforces complete production env validation and refuses ALLOW_LOCAL_SANDBOX=true", () => {
    const devReport = validateEnvironment({
      NODE_ENV: "development",
      DATABASE_URL: "postgresql://postgres:postgres@localhost:5432/capabl",
    });
    expect(devReport.valid).toBe(true);

    const brokenProd = validateEnvironment({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://prod",
      ALLOW_LOCAL_SANDBOX: "true",
    });
    expect(brokenProd.valid).toBe(false);
    expect(
      brokenProd.errors.some((e) => e.includes("ALLOW_LOCAL_SANDBOX"))
    ).toBe(true);
    expect(
      brokenProd.errors.some((e) => e.includes("SANDBOX_API_URL"))
    ).toBe(true);
    expect(
      brokenProd.errors.some((e) => e.includes("UPSTASH_REDIS_REST_URL"))
    ).toBe(true);

    const invalidUpstashProd = validateEnvironment({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://prod",
      RATE_LIMIT_BACKEND: "upstash",
    });
    expect(
      invalidUpstashProd.errors.some((e) =>
        e.includes("RATE_LIMIT_BACKEND=upstash requires")
      )
    ).toBe(true);

    const pooledWithoutDirect = validateEnvironment({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://user:pass@ep-cool-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require",
      AUTH_SECRET: "a".repeat(32),
      AUTH_URL: "https://app.capabl.ai",
      ENCRYPTION_KEY: "0".repeat(64),
      SANDBOX_API_URL: "https://sandbox.capabl.ai",
      SANDBOX_API_SECRET: "s".repeat(32),
      RESEND_API_KEY: "re_test_123",
      EMAIL_FROM: "CAPABL <no-reply@capabl.ai>",
      UPSTASH_REDIS_REST_URL: "https://redis.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "tok",
      CSP_ENFORCE: "true",
    });
    expect(pooledWithoutDirect.valid).toBe(false);
    expect(
      pooledWithoutDirect.errors.some((e) => e.includes("DIRECT_URL"))
    ).toBe(true);

    const healthyProd = validateEnvironment({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://prod",
      AUTH_SECRET: "a".repeat(32),
      AUTH_URL: "https://app.capabl.ai",
      ENCRYPTION_KEY: "0".repeat(64),
      SANDBOX_API_URL: "https://sandbox.capabl.ai",
      SANDBOX_API_SECRET: "s".repeat(32),
      RESEND_API_KEY: "re_test_123",
      EMAIL_FROM: "CAPABL <no-reply@capabl.ai>",
      UPSTASH_REDIS_REST_URL: "https://redis.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "tok",
      CSP_ENFORCE: "true",
    });
    expect(healthyProd.valid).toBe(true);
    expect(healthyProd.errors).toEqual([]);
    expect(healthyProd.warnings).toEqual([]);
  });

  it("scrubs secrets, Bearer tokens, cookies, and passwords recursively in logger", () => {
    const scrubbed = scrubSecrets({
      authorization: "Bearer top_secret_jwt_123",
      nested: {
        access_token: "gho_123",
        password: "plaintext-password",
        publicNote: "Bearer raw-inline-token-abc",
        safeField: "Senior Full-Stack Engineer",
      },
    }) as Record<string, unknown>;

    expect(scrubbed.authorization).toBe("[REDACTED]");
    const nested = scrubbed.nested as Record<string, unknown>;
    expect(nested.access_token).toBe("[REDACTED]");
    expect(nested.password).toBe("[REDACTED]");
    expect(nested.publicNote).toBe("Bearer [REDACTED]");
    expect(nested.safeField).toBe("Senior Full-Stack Engineer");
  });

  it("keeps Prisma 6 pinned cleanly and documents Prisma 7 migration note", () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")
    ) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(pkg.dependencies["@prisma/client"]).toMatch(/^\^?6\./);
    expect(
      pkg.dependencies["prisma"] ?? pkg.devDependencies["prisma"]
    ).toMatch(/^\^?6\./);
    expect(
      fs.existsSync(
        path.join(process.cwd(), ".planning", "PRISMA-V7-MIGRATION-NOTE.md")
      )
    ).toBe(true);
  });
});
