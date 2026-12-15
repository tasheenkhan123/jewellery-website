import { execSync } from "node:child_process";
import type { TestProject } from "vitest/node";

/**
 * Runs once before the integration tests (the "int" project in vitest.config.mts).
 * 1. Refuses to run without a separate test database (the config explains why in
 *    TEST_DATABASE_PROBLEM).
 * 2. Makes the test database's tables and enums match prisma/schema.prisma (e.g. a new
 *    enum value), so tests never fail just because the test branch is behind.
 *    Safe only because it's a test database.
 */
export default function setup(project: TestProject) {
  const { DATABASE_URL: url, TEST_DATABASE_PROBLEM: problem } = project.config.env;
  if (problem || !url) throw new Error(problem || "No test database URL.");

  execSync("npx prisma db push", {
    // prisma.config.ts loads .env with dotenv, which never overrides a variable
    // that is already set, so this DATABASE_URL (the test branch) wins.
    env: { ...process.env, DATABASE_URL: url },
    stdio: "inherit",
  });
}
