import * as Sentry from "@sentry/react-router";
import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";

import { sharedOptions } from "./lib/sentry";

// Errors, tracing and logs (logs are on by default; send them with
// Sentry.logger). No Session Replay and no feedback widget: the site is
// cookieless and records nothing about its readers.
Sentry.init({
  ...sharedOptions,
  integrations: [Sentry.reactRouterTracingIntegration()],
  // Continue traces into the Worker for same-origin requests only.
  tracePropagationTargets: [/^\//],
});

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <HydratedRouter onError={Sentry.sentryOnError} />
    </StrictMode>,
  );
});
