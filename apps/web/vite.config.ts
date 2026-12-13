import { reactRouter } from "@react-router/dev/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { sentryCloudflareVitePlugin } from "@sentry/cloudflare/vite";
import { sentryReactRouter, type SentryReactRouterBuildOptions } from "@sentry/react-router/vite";
import tailwindcss from "@tailwindcss/vite";
import * as path from "node:path";
import { defineConfig } from "vite";

// Release identifier: APP_VERSION or the commit SHA in CI, "dev" locally.
const version = process.env.APP_VERSION ?? process.env.GITHUB_SHA ?? "dev";
// Set by the preview and deploy workflows; anything else is "development",
// which keeps Sentry switched off (app/lib/sentry.ts).
const environment = process.env.SENTRY_ENVIRONMENT ?? "development";
// The Sentry CLI that uploads source maps reports usage to Sentry unless told not to.
process.env.SENTRY_CLI_NO_TELEMETRY ??= "1";
// Only GitHub Actions has the token. Without it nothing is uploaded.
const authToken = process.env.SENTRY_AUTH_TOKEN || undefined;

const sentryBuildOptions: SentryReactRouterBuildOptions = {
  org: "brendan-ritchie",
  project: "philosophy-tools",
  authToken,
  telemetry: false,
  release: { name: version, create: !!authToken },
  // Sentry turns on hidden source maps for the browser build and deletes them
  // after the upload (or straight away without a token), so they are never
  // served. The Worker's maps are turned on below and kept, so wrangler also
  // uploads them to Cloudflare (upload_source_maps in wrangler.jsonc).
  sourcemaps: {
    upload: !!authToken,
    // Left to itself, the upload step deletes every .map in build/, and
    // wrangler deploy then fails because build/server/index.js points at a
    // missing map. Only the browser maps must go.
    filesToDeleteAfterUpload: [`${import.meta.dirname.split(path.sep).join("/")}/build/client/**/*.map`],
  },
};

export default defineConfig((config) => ({
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tailwindcss(),
    reactRouter(),
    sentryCloudflareVitePlugin(),
    sentryReactRouter(sentryBuildOptions, config),
  ],
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __SENTRY_ENVIRONMENT__: JSON.stringify(environment),
  },
  environments: {
    ssr: { build: { sourcemap: true } },
  },
  resolve: {
    tsconfigPaths: true,
  },
}));
