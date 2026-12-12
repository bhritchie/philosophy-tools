import { describe, expect, it } from "vitest";
import { comingSoon, comingSoonTools } from "../app/tools/coming-soon";
import { tools } from "../app/tools/registry";

describe("coming-soon tools", () => {
  it("have unique, URL-safe slugs that don't clash with site routes", () => {
    const slugs = comingSoon.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(["api", "tools"]).not.toContain(slug);
    }
  });

  it("have a title and a short one-line summary", () => {
    for (const t of comingSoon) {
      expect(t.title.trim(), t.slug).not.toBe("");
      expect(t.summary.trim(), t.slug).not.toBe("");
      expect(t.summary.length, t.slug).toBeLessThanOrEqual(70);
      expect(t.summary).not.toMatch(/\n/);
    }
  });

  it("hide an entry once a tool with its slug is live", () => {
    const entries = [
      { slug: "a", title: "A", summary: "a" },
      { slug: "b", title: "B", summary: "b" },
    ];
    expect(comingSoonTools(entries, []).map((t) => t.slug)).toEqual(["a", "b"]);
    expect(comingSoonTools(entries, [{ slug: "a" }]).map((t) => t.slug)).toEqual(["b"]);
  });

  it("never list a tool that is already in the registry", () => {
    const live = new Set(tools.map((t) => t.slug));
    for (const t of comingSoonTools()) expect(live.has(t.slug), t.slug).toBe(false);
  });
});
