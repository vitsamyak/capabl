import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import {
  getMissingPrismaDelegates,
  hasRequiredPrismaDelegates,
  isPrismaGeneratedCacheKey,
  REQUIRED_PRISMA_DELEGATES,
  resolvePrismaClient,
} from "@/lib/db";

function makeDelegate() {
  return {
    count: vi.fn(),
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
  };
}

function makeCompleteClient() {
  const obj: Record<string, unknown> = {
    $disconnect: vi.fn().mockResolvedValue(undefined),
  };
  for (const key of REQUIRED_PRISMA_DELEGATES) {
    obj[key] = makeDelegate();
  }
  return obj;
}

describe("Prisma Client HMR & Stale Delegate Guard (Regression)", () => {
  it("detects stale cached PrismaClient missing Phase 11 delegates before db.problem.count crashes", () => {
    // Reproduces the exact pre-Phase-11 runtime state: db.user exists, db.problem is undefined
    const stalePrePhase11Client = {
      user: makeDelegate(),
      $disconnect: vi.fn().mockResolvedValue(undefined),
    };

    expect(hasRequiredPrismaDelegates(stalePrePhase11Client)).toBe(false);
    expect(getMissingPrismaDelegates(stalePrePhase11Client)).toEqual([
      "problem",
      "problemSource",
      "problemTopic",
      "userProblemProgress",
      "problemSubmission",
      "problemRecommendation",
      "problemSyncJob",
    ]);

    const freshClient = makeCompleteClient();
    const DefaultCtor = vi.fn(function FakeStaleCtor() {
      return stalePrePhase11Client;
    }) as unknown as typeof PrismaClient;
    const ReloadedCtor = vi.fn(function FakeFreshCtor() {
      return freshClient;
    }) as unknown as typeof PrismaClient;

    const resolved = resolvePrismaClient({
      cached: stalePrePhase11Client,
      isProd: false,
      defaultCtor: DefaultCtor,
      reloadCtor: () => ReloadedCtor,
    });

    expect(resolved).toBe(freshClient);
    expect(stalePrePhase11Client.$disconnect).toHaveBeenCalledTimes(1);
    expect(DefaultCtor).toHaveBeenCalledTimes(1);
    expect(ReloadedCtor).toHaveBeenCalledTimes(1);
    expect(hasRequiredPrismaDelegates(resolved)).toBe(true);
  });

  it("reuses globalThis cached PrismaClient cleanly when all required delegates exist", () => {
    const healthyCachedClient = makeCompleteClient();
    const DefaultCtor = vi.fn() as unknown as typeof PrismaClient;
    const ReloadedCtor = vi.fn() as unknown as typeof PrismaClient;

    const resolved = resolvePrismaClient({
      cached: healthyCachedClient,
      isProd: false,
      defaultCtor: DefaultCtor,
      reloadCtor: () => ReloadedCtor,
    });

    expect(resolved).toBe(healthyCachedClient);
    expect(DefaultCtor).not.toHaveBeenCalled();
    expect(ReloadedCtor).not.toHaveBeenCalled();
  });

  it("throws an explicit schema-sync error instead of returning broken partial client when reload still lacks delegates", () => {
    const brokenClient = { user: makeDelegate() };
    const BrokenCtor = vi.fn(function FakeBrokenCtor() {
      return brokenClient;
    }) as unknown as typeof PrismaClient;

    expect(() =>
      resolvePrismaClient({
        cached: undefined,
        isProd: true,
        defaultCtor: BrokenCtor,
        reloadCtor: () => BrokenCtor,
      })
    ).toThrow(/Prisma Client is out of sync with schema.*problem/i);
  });

  it("identifies only generated .prisma/client and @prisma/client entry cache keys while keeping runtime intact", () => {
    expect(
      isPrismaGeneratedCacheKey(
        "/repo/node_modules/.prisma/client/default.js"
      )
    ).toBe(true);
    expect(
      isPrismaGeneratedCacheKey(
        "/repo/node_modules/@prisma/client/index.js"
      )
    ).toBe(true);
    expect(
      isPrismaGeneratedCacheKey(
        "/repo/node_modules/@prisma/client/runtime/library.js"
      )
    ).toBe(false);
  });

  it("verifies the live generated PrismaClient exposes every required DSA delegate", async () => {
    const { db } = await import("@/lib/db");
    expect(hasRequiredPrismaDelegates(db)).toBe(true);
  });
});
