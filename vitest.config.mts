import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src", import.meta.url));
// Absolute path on purpose: the package's "exports" field doesn't list empty.js,
// so "server-only/empty.js" is refused, but a direct file path is allowed.
const serverOnlyNoop = fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url));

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
    include: ["src/**/*.test.ts"],
  },
});
