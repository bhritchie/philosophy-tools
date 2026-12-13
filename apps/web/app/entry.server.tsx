import * as Sentry from "@sentry/react-router/cloudflare";
import { renderToReadableStream } from "react-dom/server";
import {
  ServerRouter,
  type EntryContext,
  type HandleErrorFunction,
  type RouterContextProvider,
} from "react-router";

export const streamTimeout = 5_000;

// Sentry's handler renders with renderToReadableStream (Workers-safe), waits
// for all content for bots, and starts a span for each document request.
const sentryHandleRequest = Sentry.createSentryHandleRequest({
  ServerRouter,
  renderToReadableStream,
  streamTimeout: streamTimeout + 1_000,
});

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  loadContext: RouterContextProvider,
): Promise<unknown> {
  return sentryHandleRequest(request, responseStatusCode, responseHeaders, routerContext, loadContext);
}

// Sends loader, action and render errors to Sentry (aborted requests skipped).
export const handleError: HandleErrorFunction = Sentry.createSentryHandleError({
  logErrors: false,
});

// Spans for loaders, actions, middleware and request handlers, named by route.
export const instrumentations = [Sentry.createSentryServerInstrumentation()];
