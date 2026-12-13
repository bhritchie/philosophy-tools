import { describe, expect, it, vi } from "vitest";
import {
  feedbackRef,
  hashIp,
  isBot,
  LIMIT_PER_DAY,
  LIMIT_PER_HOUR,
  MESSAGE_MAX,
  parseFeedback,
  turnstileKeys,
  TURNSTILE_SITE_KEY,
  TURNSTILE_TEST_SECRET_KEY,
  TURNSTILE_TEST_SITE_KEY,
  verifyTurnstile,
  withinRateLimit,
} from "../app/lib/feedback";

function form(fields: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

const slugs = ["turing-machine", "begriffsschrift"];
const good = { kind: "bug", tool: "turing-machine", message: "The step button does nothing.", email: "" };

describe("parseFeedback", () => {
  it("accepts a valid submission, trimming fields and dropping empty optional ones", () => {
    const r = parseFeedback(form({ ...good, message: "  The step button does nothing.  " }), slugs);
    expect(r).toEqual({
      ok: true,
      value: { kind: "bug", toolSlug: "turing-machine", message: "The step button does nothing.", email: null },
    });
  });

  it("treats an empty tool as the site in general", () => {
    const r = parseFeedback(form({ ...good, tool: "" }), slugs);
    expect(r.ok && r.value.toolSlug).toBe(null);
  });

  it("keeps a valid email", () => {
    const r = parseFeedback(form({ ...good, email: "reader@example.org" }), slugs);
    expect(r.ok && r.value.email).toBe("reader@example.org");
  });

  it("rejects an unknown kind, an unknown tool, a short message and a bad email", () => {
    const r = parseFeedback(form({ kind: "rant", tool: "api", message: "short", email: "not-an-email" }), slugs);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["email", "kind", "message", "tool"]);
  });

  it("rejects a message over the limit", () => {
    const r = parseFeedback(form({ ...good, message: "x".repeat(MESSAGE_MAX + 1) }), slugs);
    expect(r.ok).toBe(false);
  });

  it("rejects missing fields", () => {
    expect(parseFeedback(new FormData(), slugs).ok).toBe(false);
  });
});

describe("isBot", () => {
  it("flags a filled honeypot", () => {
    expect(isBot(form({ website: "http://spam.example" }))).toBe(true);
    expect(isBot(form({ website: "" }))).toBe(false);
    expect(isBot(new FormData())).toBe(false);
  });
});

describe("hashIp", () => {
  const day1 = new Date("2026-12-13T10:00:00Z");
  const day1Later = new Date("2026-12-13T23:59:00Z");
  const day2 = new Date("2026-12-14T00:01:00Z");

  it("is stable within a UTC day and changes the next day", async () => {
    const a = await hashIp("203.0.113.7", "secret", day1);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashIp("203.0.113.7", "secret", day1Later)).toBe(a);
    expect(await hashIp("203.0.113.7", "secret", day2)).not.toBe(a);
  });

  it("depends on the IP and the secret, and never contains the IP", async () => {
    const a = await hashIp("203.0.113.7", "secret", day1);
    expect(await hashIp("203.0.113.8", "secret", day1)).not.toBe(a);
    expect(await hashIp("203.0.113.7", "other", day1)).not.toBe(a);
    expect(a).not.toContain("203");
  });
});

describe("withinRateLimit", () => {
  it("allows up to the hourly and daily limits", () => {
    expect(withinRateLimit(0, 0)).toBe(true);
    expect(withinRateLimit(LIMIT_PER_HOUR - 1, LIMIT_PER_DAY - 1)).toBe(true);
    expect(withinRateLimit(LIMIT_PER_HOUR, 0)).toBe(false);
    expect(withinRateLimit(0, LIMIT_PER_DAY)).toBe(false);
  });
});

describe("turnstileKeys", () => {
  it("uses the real site key and the configured secret in production", () => {
    expect(turnstileKeys("production", "real")).toEqual({ siteKey: TURNSTILE_SITE_KEY, secret: "real" });
    expect(turnstileKeys("production", undefined).secret).toBeUndefined();
  });

  it("uses the dummy keys everywhere else, ignoring any configured secret", () => {
    for (const env of ["preview", "development"]) {
      expect(turnstileKeys(env, "real")).toEqual({ siteKey: TURNSTILE_TEST_SITE_KEY, secret: TURNSTILE_TEST_SECRET_KEY });
    }
  });
});

describe("verifyTurnstile", () => {
  const ok = (body: unknown) => vi.fn(async () => Response.json(body));

  it("posts the token, secret and IP to siteverify and accepts success", async () => {
    const f = ok({ success: true });
    expect(await verifyTurnstile("tok", "sec", "203.0.113.7", f)).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    const body = init.body as URLSearchParams;
    expect(body.get("secret")).toBe("sec");
    expect(body.get("response")).toBe("tok");
    expect(body.get("remoteip")).toBe("203.0.113.7");
  });

  it("rejects a failed check, an HTTP error, a network error and an empty token", async () => {
    expect(await verifyTurnstile("tok", "sec", null, ok({ success: false }))).toBe(false);
    expect(await verifyTurnstile("tok", "sec", null, vi.fn(async () => new Response("", { status: 500 })))).toBe(false);
    expect(await verifyTurnstile("tok", "sec", null, vi.fn(async () => { throw new Error("offline"); }))).toBe(false);
    const f = ok({ success: true });
    expect(await verifyTurnstile("", "sec", null, f)).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
});

describe("feedbackRef", () => {
  it("pads to four digits", () => {
    expect(feedbackRef(42)).toBe("F-0042");
    expect(feedbackRef(12345)).toBe("F-12345");
  });
});
