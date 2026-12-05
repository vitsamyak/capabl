import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

// Re-instantiate if dev HMR regenerated PrismaClient with updated schema fields
const cachedPrisma =
  globalForPrisma.prisma instanceof PrismaClient
    ? globalForPrisma.prisma
    : undefined;

export const db = cachedPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
