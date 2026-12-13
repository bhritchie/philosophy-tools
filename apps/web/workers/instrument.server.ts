/**
 * Sentry options for the Worker. sentryCloudflareVitePlugin (vite.config.ts)
 * wraps the Worker entry (workers/app.ts) with Sentry using this default export.
 */
import * as Sentry from "@sentry/cloudflare";

import { sharedOptions } from "../app/lib/sentry";

export default Sentry.defineCloudflareOptions(() => ({
  ...sharedOptions,
  // Worker console.warn and console.error calls also become Sentry logs.
  integrations: [Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })],
}));
