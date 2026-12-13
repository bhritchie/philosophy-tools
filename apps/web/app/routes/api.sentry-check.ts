import { SENTRY_ENVIRONMENT } from "../lib/sentry";

/**
 * Throws on purpose so a preview can show that Worker errors reach Sentry
 * (docs/sentry.md). Production and local builds answer 404.
 */
export function loader() {
  if (SENTRY_ENVIRONMENT !== "preview") {
    throw new Response("Not found", { status: 404 });
  }
  throw new Error("Sentry check: deliberate Worker error on a preview");
}
