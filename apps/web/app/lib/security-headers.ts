/**
 * Security headers for every response. The Worker adds them to the pages it
 * renders (workers/app.ts); static assets get the same ones from
 * public/_headers, which a unit test keeps in step with this file.
 *
 * The Content-Security-Policy is report-only for now: browsers log what it
 * would block (the e2e suite fails on any such report) but block nothing.
 * Reports are not sent to Sentry, because CSP reports carry full URLs and
 * share links put the user's work in them. Enforce it by renaming the header
 * to Content-Security-Policy once it has run clean for a while.
 */

/** Origins the pages load from or talk to, besides their own. */
const SENTRY_INGEST = "https://o4508705083424768.ingest.us.sentry.io";
const TURNSTILE = "https://challenges.cloudflare.com";
const CF_ANALYTICS_SCRIPT = "https://static.cloudflareinsights.com";
const CF_ANALYTICS_BEACON = "https://cloudflareinsights.com";

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // React Router's hydration data is an inline script.
  `script-src 'self' 'unsafe-inline' ${TURNSTILE} ${CF_ANALYTICS_SCRIPT}`,
  // React style attributes and SVG diagrams use inline styles.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${SENTRY_INGEST} ${CF_ANALYTICS_BEACON}`,
  `frame-src ${TURNSTILE}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** Headers set on every response, pages and static assets alike. */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

/** Headers set only on the pages the Worker renders. */
export const PAGE_HEADERS: Readonly<Record<string, string>> = {
  ...SECURITY_HEADERS,
  "Content-Security-Policy-Report-Only": CONTENT_SECURITY_POLICY,
};

/** A copy of the response with the page headers added (any the app set itself win). */
export function withSecurityHeaders(response: Response): Response {
  const secured = new Response(response.body, response);
  for (const [name, value] of Object.entries(PAGE_HEADERS)) {
    if (!secured.headers.has(name)) secured.headers.set(name, value);
  }
  return secured;
}
