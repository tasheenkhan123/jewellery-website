import { fileURLToPath } from "node:url";
import { config as loadDotenv } from "dotenv";
import { defineConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src", import.meta.url));
// Absolute path on purpose: the package's "exports" field doesn't list empty.js,
// so "server-only/empty.js" is refused, but a direct file path is allowed.
const serverOnlyNoop = fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url));

// Integration tests need TEST_DATABASE_URL (a Neon test branch). .env is parsed into a
// separate object so DATABASE_URL doesn't leak into the unit tests, which must stay offline.
// Problems are not thrown here (that would break `npm test` too); they're passed to the
// integration global setup, which refuses to run. Integration tests write and delete rows,
// so pointing them at the dev database must be impossible by accident.
const dotenvFile: Record<string, string> = {};
loadDotenv({ path: ".env", processEnv: dotenvFile, quiet: true });
const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? dotenvFile.TEST_DATABASE_URL ?? "";
const devDatabaseUrl = process.env.DATABASE_URL ?? dotenvFile.DATABASE_URL ?? "";
let testDatabaseProblem = "";
if (!testDatabaseUrl) {
  testDatabaseProblem =
    "TEST_DATABASE_URL is not set. Create a Neon branch for tests and add its connection string to .env (see .env.example).";
} else if (devDatabaseUrl && new URL(testDatabaseUrl).host === new URL(devDatabaseUrl).host) {
  // Each Neon branch has its own host (ep-...), so a matching host means "same database".
  testDatabaseProblem = "TEST_DATABASE_URL points at the same database host as DATABASE_URL. Refusing to run.";
}

export default defineConfig({
  resolve: {
    alias: [
      // Same "@/..." shortcut as tsconfig.json's "paths".
      { find: /^@\//, replacement: `${src}/` },
      // `server-only` throws on import unless the bundler sets the "react-server"
      // condition, which only Next.js does. Point tests at its no-op file instead.
      { find: /^server-only$/, replacement: serverOnlyNoop },
    ],
  },
  test: {
    // We only test server-side logic (no React components), so plain Node is enough: no jsdom.
    environment: "node",
    // Two projects: `npm test` runs only "unit" (fast, offline, Prisma faked);
    // `npm run test:int` runs only "int" (real Postgres on a Neon test branch).
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.int.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "int",
          include: ["src/**/*.int.test.ts"],
          globalSetup: ["./src/test/int-global-setup.ts"],
          // src/lib/prisma.ts reads DATABASE_URL, so point it at the test branch.
          env: { DATABASE_URL: testDatabaseProblem ? "" : testDatabaseUrl, TEST_DATABASE_PROBLEM: testDatabaseProblem },
          // Real network round trips to Neon are slower than in-memory fakes.
          testTimeout: 30_000,
          hookTimeout: 30_000,
        },
      },
    ],
  },
});
