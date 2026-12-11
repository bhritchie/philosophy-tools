import { defineConfig } from "vitest/config";

// Unit tests only; kept separate from vite.config.ts so the Cloudflare and
// React Router plugins don't load under Vitest.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["test/**/*.test.ts"],
  },
});
