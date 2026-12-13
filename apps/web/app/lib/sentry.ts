/**
 * Sentry settings shared by the browser (app/entry.client.tsx) and the Worker
 * (workers/instrument.server.ts). See docs/sentry.md.
 *
 * Privacy: the site sets no cookies and keeps no user data. Sentry gets no
 * user info, cookies, request bodies or query strings, and URL fragments are
 * removed because share links carry the user's own work in them.
 */
import type { Breadcrumb, BrowserOptions, ErrorEvent } from "@sentry/react-router";
import { isRouteErrorResponse } from "react-router";

type SpanJSON = Parameters<NonNullable<BrowserOptions["beforeSendSpan"]>>[0];
type Log = Parameters<NonNullable<BrowserOptions["beforeSendLog"]>>[0];

/** Public by design: a DSN only lets a client send events to this project. */
export const SENTRY_DSN =
  "https://94ec9690d073ea8e673677032d281921@o4508705083424768.ingest.us.sentry.io/4512583783677952";

/** The commit SHA in CI, "dev" locally (vite.config.ts). */
export const SENTRY_RELEASE = __APP_VERSION__;

/** "production", "preview" or "development" (vite.config.ts). */
export const SENTRY_ENVIRONMENT = __SENTRY_ENVIRONMENT__;

/** Only deployed builds report; local dev and CI builds stay silent. */
export const SENTRY_ENABLED = SENTRY_ENVIRONMENT !== "development";

/** Every trace on previews; a fifth of them in production. */
export const TRACES_SAMPLE_RATE = SENTRY_ENVIRONMENT === "production" ? 0.2 : 1.0;

export const dataCollection: NonNullable<BrowserOptions["dataCollection"]> = {
  userInfo: false,
  cookies: false,
  urlQueryParams: false,
  httpBodies: [],
};

/** Drops the query string and fragment from a URL, keeping the path. */
export function stripUrl(url: string): string;
export function stripUrl(url: string | undefined): string | undefined;
export function stripUrl(url: string | undefined): string | undefined {
  if (url === undefined) return url;
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

const DROPPED_HEADERS = /^(cookie|authorization|referer)$/i;
// Attribute keys that can hold a full URL, and keys that hold only its query or fragment.
const URL_KEYS = /(^|\.)(url|full|href|from|to)$/;
const QUERY_KEYS = /(^|\.)(query|query_string|fragment)$/;

/** Removes queries and fragments from any URL-valued attribute, in place. */
export function scrubAttributes(attributes: Record<string, unknown> | undefined): void {
  if (!attributes) return;
  for (const [key, value] of Object.entries(attributes)) {
    if (QUERY_KEYS.test(key)) {
      delete attributes[key];
    } else if (URL_KEYS.test(key)) {
      if (typeof value === "string") {
        attributes[key] = stripUrl(value);
      } else if (value && typeof value === "object" && "value" in value && typeof value.value === "string") {
        attributes[key] = { ...value, value: stripUrl(value.value) };
      }
    }
  }
}

export function beforeSend(event: ErrorEvent): ErrorEvent {
  const request = event.request;
  if (request) {
    request.url = stripUrl(request.url);
    delete request.query_string;
    delete request.cookies;
    delete request.data;
    for (const name of Object.keys(request.headers ?? {})) {
      if (DROPPED_HEADERS.test(name)) delete request.headers![name];
    }
  }
  delete event.user;
  for (const crumb of event.breadcrumbs ?? []) beforeBreadcrumb(crumb);
  return event;
}

export function beforeSendSpan(span: SpanJSON): SpanJSON {
  span.name = stripUrl(span.name);
  scrubAttributes(span.attributes);
  return span;
}

export function beforeSendLog(log: Log): Log {
  scrubAttributes(log.attributes);
  return log;
}

/** Navigation and fetch breadcrumbs carry URLs; keep only their paths. */
export function beforeBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb {
  scrubAttributes(breadcrumb.data);
  return breadcrumb;
}

/**
 * Whether a server error is worth reporting. React Router turns requests it
 * can't serve (say, a bot POSTing to /wp-json/... where no route has an
 * action) into 4xx route error responses; those are the client's mistake,
 * not ours, so only 5xx responses and real exceptions are reported.
 */
export function shouldReportServerError(error: unknown): boolean {
  return !(isRouteErrorResponse(error) && error.status < 500);
}

/** Everything both SDKs share. */
export const sharedOptions: Pick<
  BrowserOptions,
  | "dsn"
  | "enabled"
  | "release"
  | "environment"
  | "tracesSampleRate"
  | "dataCollection"
  | "beforeSend"
  | "beforeSendSpan"
  | "beforeSendLog"
  | "beforeBreadcrumb"
> = {
  dsn: SENTRY_DSN,
  enabled: SENTRY_ENABLED,
  release: SENTRY_RELEASE,
  environment: SENTRY_ENVIRONMENT,
  tracesSampleRate: TRACES_SAMPLE_RATE,
  dataCollection,
  beforeSend,
  beforeSendSpan,
  beforeSendLog,
  beforeBreadcrumb,
};
