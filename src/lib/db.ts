import "server-only";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Core Prisma model delegates required by active app routes (including Phase 11 DSA tables).
 * Used to detect stale cached globalThis / require.cache PrismaClient instances in long-running
 * dev servers when `prisma generate` updates `.prisma/client` without restarting `next dev`.
 */
export const REQUIRED_PRISMA_DELEGATES = [
  "user",
  "problem",
  "problemSource",
  "problemTopic",
  "userProblemProgress",
  "problemSubmission",
  "problemRecommendation",
  "problemSyncJob",
] as const;

export function getMissingPrismaDelegates(client: unknown): string[] {
  if (!client || typeof client !== "object") {
    return [...REQUIRED_PRISMA_DELEGATES];
  }
  const record = client as Record<string, unknown>;
  return REQUIRED_PRISMA_DELEGATES.filter((delegateKey) => {
    const delegate = record[delegateKey];
    return (
      delegate === null ||
      delegate === undefined ||
      typeof delegate !== "object" ||
      typeof (delegate as { count?: unknown }).count !== "function"
    );
  });
}

export function hasRequiredPrismaDelegates(client: unknown): boolean {
  return getMissingPrismaDelegates(client).length === 0;
}

export function isPrismaGeneratedCacheKey(modulePath: string): boolean {
  const normalized = modulePath.replace(/\\/g, "/");
  if (normalized.includes("/.prisma/client/")) {
    return true;
  }
  if (/\/@prisma\/client\/(index|default)\.js$/i.test(normalized)) {
    return true;
  }
  return false;
}

function purgeStalePrismaRequireCache(nodeRequire: NodeRequire): number {
  const cache = nodeRequire.cache;
  if (!cache) return 0;
  let cleared = 0;
  for (const key of Object.keys(cache)) {
    if (isPrismaGeneratedCacheKey(key)) {
      delete cache[key];
      cleared += 1;
    }
  }
  return cleared;
}

type NodeModuleBuiltin = {
  createRequire?: (filename: string) => NodeRequire;
};

function loadFreshPrismaClientConstructor(): typeof PrismaClient {
  if (typeof process === "undefined") {
    return PrismaClient;
  }
  const getBuiltin = (
    process as unknown as {
      getBuiltinModule?: (id: string) => NodeModuleBuiltin | undefined;
    }
  ).getBuiltinModule;
  const nodeModule = getBuiltin?.("node:module");
  if (!nodeModule?.createRequire) {
    return PrismaClient;
  }
  const nodeRequire = nodeModule.createRequire(`${process.cwd()}/package.json`);
  purgeStalePrismaRequireCache(nodeRequire);
  const reloaded = nodeRequire("@prisma/client") as {
    PrismaClient?: typeof PrismaClient;
  };
  return reloaded.PrismaClient ?? PrismaClient;
}

function instantiatePrismaClient(
  Ctor: typeof PrismaClient,
  isProd: boolean
): PrismaClient {
  return new Ctor({
    log: isProd ? ["error"] : ["error", "warn"],
  });
}

export function resolvePrismaClient(options?: {
  cached?: unknown;
  isProd?: boolean;
  defaultCtor?: typeof PrismaClient;
  reloadCtor?: () => typeof PrismaClient;
}): PrismaClient {
  const isProd = options?.isProd ?? process.env.NODE_ENV === "production";
  const cached = options?.cached;

  if (cached && hasRequiredPrismaDelegates(cached)) {
    return cached as PrismaClient;
  }

  if (
    cached &&
    typeof (cached as { $disconnect?: () => Promise<void> }).$disconnect ===
      "function"
  ) {
    void (cached as { $disconnect: () => Promise<void> })
      .$disconnect()
      .catch(() => {});
  }

  const DefaultCtor = options?.defaultCtor ?? PrismaClient;
  let client = instantiatePrismaClient(DefaultCtor, isProd);

  if (!hasRequiredPrismaDelegates(client)) {
    const FreshCtor = (options?.reloadCtor ?? loadFreshPrismaClientConstructor)();
    client = instantiatePrismaClient(FreshCtor, isProd);
  }

  const missingAfterReload = getMissingPrismaDelegates(client);
  if (missingAfterReload.length > 0) {
    throw new Error(
      `Prisma Client is out of sync with schema (missing delegates: ${missingAfterReload.join(", ")}). Run npx prisma generate and restart the server.`
    );
  }

  return client;
}

export const db = resolvePrismaClient({
  cached: globalForPrisma.prisma,
  isProd: process.env.NODE_ENV === "production",
});

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
