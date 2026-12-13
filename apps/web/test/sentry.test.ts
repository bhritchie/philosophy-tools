import { describe, expect, it } from "vitest";
import type { Breadcrumb, ErrorEvent } from "@sentry/react-router";

import {
  SENTRY_ENABLED,
  beforeBreadcrumb,
  beforeSend,
  beforeSendLog,
  beforeSendSpan,
  dataCollection,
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
