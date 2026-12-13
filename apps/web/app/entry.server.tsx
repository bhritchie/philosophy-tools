import * as Sentry from "@sentry/react-router/cloudflare";
import { renderToReadableStream } from "react-dom/server";
import {
  ServerRouter,
  type EntryContext,
  type HandleErrorFunction,
  type RouterContextProvider,
} from "react-router";
import { shouldReportServerError } from "./lib/sentry";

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
// 4xx route error responses, such as bots POSTing to pages with no action,
// are not errors in the app and are left out.
const sentryHandleError = Sentry.createSentryHandleError({ logErrors: false });

export const handleError: HandleErrorFunction = (error, args) => {
  if (shouldReportServerError(error)) return sentryHandleError(error, args);
};

// Spans for loaders, actions, middleware and request handlers, named by route.
export const instrumentations = [Sentry.createSentryServerInstrumentation()];
