import { PrismaClient } from "@prisma/client";

/**
 * Global Prisma client singleton to prevent connection pool exhaustion in development.
 * Query logging is restricted to non-production environments to avoid leaking sensitive payloads.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
