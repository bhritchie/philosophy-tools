# Sentry

Sentry org `brendan-ritchie` (US region), project `philosophy-tools`.

## What is sent

- **Errors** from the browser (React Router `onError`, uncaught errors) and
  from the Worker (loaders, actions, rendering, uncaught errors). Worker 4xx
  route error responses are skipped (`shouldReportServerError`): they are
  bad requests, such as scanners POSTing to `/wp-json/...`, not app bugs.
- **Traces**: page loads and navigations in the browser, continued into the
  Worker for same-origin requests; Worker spans for each request, loader and
  action, named by route. 100% sampled on previews, 20% in production.
- **Logs**: anything sent with `Sentry.logger`, plus Worker `console.warn` and
  `console.error`.

Not sent: Session Replay, the feedback widget, user info (IP, id), cookies,
request bodies, query strings, URL fragments and the `Referer` header. Share
links keep the user's work in the URL fragment, so the hooks in
`apps/web/app/lib/sentry.ts` strip queries and fragments from event URLs,
span names and attributes, log attributes and breadcrumbs. Unit tests in
`apps/web/test/sentry.test.ts`; `apps/web/e2e/sentry.spec.ts` checks a real
browser error against previews and production (the envelope is intercepted,
never sent).

The SDKs set no cookies. The browser SDK keeps the previous page's trace id
in `sessionStorage` (per tab, cleared when the tab closes) to link page loads.

## When it reports

`SENTRY_ENVIRONMENT` is read at build time (vite.config.ts):

| Build | Environment | Reports |
| --- | --- | --- |
| `pnpm dev`, CI's `ci` and `e2e` jobs | development | no |
| preview.yml | preview | yes |
| deploy.yml | production | yes |

The release is the commit SHA (the same value `/api/health` reports).

## Source maps and releases

`sentryReactRouter` (vite.config.ts) and `sentryOnBuildEnd`
(react-router.config.ts) inject debug IDs and, when `SENTRY_AUTH_TOKEN` is
set, create the release and upload the maps. Only GitHub Actions has the
token; without it the build still succeeds and uploads nothing. Browser maps
are deleted after the build so they are never served; Worker maps stay so
wrangler also uploads them to Cloudflare. deploy.yml then records a
production deploy for the release.

The token must be able to write releases (an organization auth token is
enough). It lives in GitHub Actions secrets as `SENTRY_AUTH_TOKEN`.

## Checking it works

On a PR preview, open `/api/sentry-check`: the Worker throws a deliberate
error that should appear in Sentry under environment `preview` within a
minute. The route answers 404 in production and locally.
