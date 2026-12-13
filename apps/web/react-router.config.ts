import type { Config } from "@react-router/dev/config";
import { sentryOnBuildEnd } from "@sentry/react-router/vite";

// Wrangler, loaded by the build, installs undici 8 as the global fetch
// dispatcher. The Sentry CLI's chunk upload builds its own dispatcher from that
// one's class and hands it to Node's built-in fetch, which can't use an undici 8
// dispatcher, so every source map upload failed with "Chunk upload failed:
// Network error". Hiding it for the Sentry step makes the CLI use Node's default
// dispatcher, as its other requests already do.
const UNDICI_DISPATCHER = Symbol.for("undici.globalDispatcher.2");

async function withoutUndiciDispatcher<T>(run: () => Promise<T>): Promise<T> {
  const globals = globalThis as Record<symbol, unknown>;
  const dispatcher = globals[UNDICI_DISPATCHER];
  if (dispatcher === undefined) return run();
  globals[UNDICI_DISPATCHER] = undefined;
  try {
    return await run();
  } finally {
    globals[UNDICI_DISPATCHER] = dispatcher;
  }
}

export default {
  // Server-side render by default, to enable SPA mode set this to `false`
  ssr: true,
  // Adds debug IDs to the build and, in GitHub Actions, uploads source maps
  // to Sentry for the release (see vite.config.ts).
  buildEnd: async ({ viteConfig, reactRouterConfig, buildManifest }) => {
    await withoutUndiciDispatcher(() => sentryOnBuildEnd({ viteConfig, reactRouterConfig, buildManifest }));
  },
} satisfies Config;
