import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Prisma 7 requires an explicit driver adapter at the PrismaClient
// constructor (schema.prisma can no longer carry a `url`). DATABASE_URL must
// be a Postgres connection string in every environment — see .env.example.
function buildAdapter() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set — see .env.example");
  return new PrismaPg({ connectionString: url });
}

// Standard Next.js dev-mode singleton so hot reload doesn't spawn a new
// PrismaClient (and a new SQLite connection) on every module reload.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: buildAdapter(),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
