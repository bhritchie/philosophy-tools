import { defineConfig } from "vitest/config";

// Unit tests only; kept separate from vite.config.ts so the Cloudflare and
// React Router plugins don't load under Vitest.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  // The build-time constants vite.config.ts defines.
  define: {
    __APP_VERSION__: JSON.stringify("test"),
    __SENTRY_ENVIRONMENT__: JSON.stringify("development"),
  },
  test: {
    include: ["test/**/*.test.ts"],
  },
});
