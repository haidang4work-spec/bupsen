import { PrismaClient } from "@prisma/client";

// Nhận URL database theo các tên biến phổ biến của Vercel/Neon.
function databaseUrl(): string | undefined {
  const env = process.env;
  const names = ["DATABASE_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL"];
  for (const n of names) if (env[n]) return env[n];
  for (const n of names) {
    const k = Object.keys(env).find((key) => key.endsWith("_" + n) && env[key]);
    if (k) return env[k];
  }
  return undefined;
}

const g = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = g.prisma ?? new PrismaClient({ datasourceUrl: databaseUrl() });
if (process.env.NODE_ENV !== "production") g.prisma = prisma;
