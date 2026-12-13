import { describe, expect, it } from "vitest";
import type { Breadcrumb, ErrorEvent } from "@sentry/react-router";
import { createStaticHandler, data } from "react-router";

import {
  SENTRY_ENABLED,
  beforeBreadcrumb,
  beforeSend,
  beforeSendLog,
  beforeSendSpan,
  dataCollection,
  shouldReportServerError,
  stripUrl,
} from "../app/lib/sentry";

type Span = Parameters<typeof beforeSendSpan>[0];
type Log = Parameters<typeof beforeSendLog>[0];

const SHARE = "https://philosophy.tools/turing-machine?x=1#m=secret-machine";

describe("stripUrl", () => {
  it("drops the query string and fragment", () => {
    expect(stripUrl(SHARE)).toBe("https://philosophy.tools/turing-machine");
    expect(stripUrl("/begriffsschrift#p=5")).toBe("/begriffsschrift");
    expect(stripUrl("/a?b=c")).toBe("/a");
  });

  it("leaves a bare path alone", () => {
    expect(stripUrl("/turing-machine")).toBe("/turing-machine");
    expect(stripUrl(undefined)).toBeUndefined();
  });
});

describe("Sentry privacy settings", () => {
  it("is off outside deployed builds", () => {
    expect(SENTRY_ENABLED).toBe(false);
  });

  it("collects no user info, cookies, query strings or bodies", () => {
    expect(dataCollection).toEqual({
      userInfo: false,
      cookies: false,
      urlQueryParams: false,
      httpBodies: [],
    });
  });

  it("strips error events of user, cookies, query, fragment and referer", () => {
    const event = {
      type: undefined,
      user: { ip_address: "203.0.113.1" },
      request: {
        url: SHARE,
        query_string: "x=1",
        cookies: { a: "b" },
        data: "body",
        headers: { "User-Agent": "test", Referer: SHARE, Cookie: "a=b" },
      },
      breadcrumbs: [{ category: "navigation", data: { from: "/", to: "/turing-machine#m=secret" } }],
    } as unknown as ErrorEvent;
    const out = beforeSend(event);
    expect(out.user).toBeUndefined();
    expect(out.request).toEqual({
      url: "https://philosophy.tools/turing-machine",
      headers: { "User-Agent": "test" },
    });
    expect(JSON.stringify(out)).not.toContain("secret");
  });

  it("strips URLs in span names and attributes, plain or wrapped", () => {
    const span = {
      name: "/turing-machine#m=secret",
      attributes: {
        "url.full": SHARE,
        "http.url": { value: SHARE, type: "string" },
        "http.query": "?x=1",
        "http.fragment": "#m=secret",
        "sentry.op": "pageload",
      },
    } as unknown as Span;
    const out = beforeSendSpan(span);
    expect(out.name).toBe("/turing-machine");
    expect(out.attributes).toEqual({
      "url.full": "https://philosophy.tools/turing-machine",
      "http.url": { value: "https://philosophy.tools/turing-machine", type: "string" },
      "sentry.op": "pageload",
    });
  });

  it("strips URLs in log attributes and breadcrumbs", () => {
    const log = { level: "info", message: "m", attributes: { "url.full": SHARE } } as unknown as Log;
    expect(beforeSendLog(log).attributes).toEqual({ "url.full": "https://philosophy.tools/turing-machine" });
    const crumb: Breadcrumb = { category: "fetch", data: { url: "/api/health?x=1", method: "GET" } };
    expect(beforeBreadcrumb(crumb).data).toEqual({ url: "/api/health", method: "GET" });
  });
});

describe("shouldReportServerError", () => {
  // What React Router hands to handleError when a bot POSTs to a page with no
  // action (PHILOSOPHY-TOOLS-3: POST /wp-json/batch/v1 answered 405).
  async function routerError(method: string, loader: () => unknown): Promise<unknown> {
    const handler = createStaticHandler([{ id: "page", path: "*", loader }]);
    const context = await handler.query(new Request("https://philosophy.tools/wp-json/batch/v1", { method }));
    if (context instanceof Response) throw new Error("expected a static handler context");
    return context.errors?.page;
  }

  it("skips a 405 for a POST to a page with no action", async () => {
    const error = await routerError("POST", () => null);
    expect(shouldReportServerError(error)).toBe(false);
  });

  it("skips a thrown 404", async () => {
    const error = await routerError("GET", () => {
      throw data(null, { status: 404 });
    });
    expect(shouldReportServerError(error)).toBe(false);
  });

  it("keeps 5xx responses and real exceptions", async () => {
    const thrown500 = await routerError("GET", () => {
      throw data(null, { status: 500 });
    });
    expect(shouldReportServerError(thrown500)).toBe(true);
    expect(shouldReportServerError(new Error("boom"))).toBe(true);
  });
});
