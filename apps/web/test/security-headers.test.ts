import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CONTENT_SECURITY_POLICY, SECURITY_HEADERS, withSecurityHeaders } from "../app/lib/security-headers";

describe("security headers", () => {
  it("adds every header to a page response, CSP in report-only mode", () => {
    const res = withSecurityHeaders(new Response("<p>hi</p>", { status: 404, headers: { "Content-Type": "text/html" } }));
    expect(res.status).toBe(404);
    expect(res.headers.get("Content-Type")).toBe("text/html");
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) expect(res.headers.get(name)).toBe(value);
    expect(res.headers.get("Content-Security-Policy-Report-Only")).toBe(CONTENT_SECURITY_POLICY);
    expect(res.headers.get("Content-Security-Policy")).toBeNull();
  });

  it("leaves a header the app set itself alone", () => {
    const res = withSecurityHeaders(new Response(null, { headers: { "Referrer-Policy": "no-referrer" } }));
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
  });

  it("works on redirects, whose headers are immutable", async () => {
    const res = withSecurityHeaders(Response.redirect("https://philosophy.tools/", 301));
    expect(res.status).toBe(301);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("forbids framing and plugins, and sends no reports anywhere", () => {
    expect(CONTENT_SECURITY_POLICY).toContain("frame-ancestors 'none'");
    expect(CONTENT_SECURITY_POLICY).toContain("object-src 'none'");
    // CSP reports carry full URLs, and share links hold the user's work.
    expect(CONTENT_SECURITY_POLICY).not.toMatch(/report-(uri|to)/);
  });

  it("matches public/_headers, which covers static assets", () => {
    const file = readFileSync(fileURLToPath(new URL("../public/_headers", import.meta.url)), "utf8");
    const lines = file
      .split("\n")
      .filter((l) => /^\s+\S/.test(l))
      .map((l) => l.trim());
    const parsed = Object.fromEntries(lines.map((l) => [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1).trim()]));
    expect(parsed).toEqual(SECURITY_HEADERS);
  });
});
