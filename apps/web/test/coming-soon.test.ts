import { describe, expect, it } from "vitest";
import { comingSoon, comingSoonTools, liveTools } from "../app/tools/coming-soon";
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

  it("hide an entry once a tool with its slug is registered", () => {
    const entries = [
      { slug: "a", title: "A", summary: "a" },
      { slug: "b", title: "B", summary: "b" },
    ];
    expect(comingSoonTools(entries, []).map((t) => t.slug)).toEqual(["a", "b"]);
    expect(comingSoonTools(entries, [{ slug: "a", title: "A", summary: "a", status: "building" }]).map((t) => t.slug)).toEqual(["b"]);
  });

  it("include merged tools marked coming-soon, first, and keep them off the live list", () => {
    const entries = [{ slug: "b", title: "B", summary: "b" }];
    const registered = [
      { ...tools[0]!, slug: "live", status: "building" as const },
      { ...tools[0]!, slug: "merged", title: "Merged", summary: "m", status: "coming-soon" as const },
    ];
    expect(comingSoonTools(entries, registered)).toEqual([
      { slug: "merged", title: "Merged", summary: "m" },
      { slug: "b", title: "B", summary: "b" },
    ]);
    expect(liveTools(registered).map((t) => t.slug)).toEqual(["live"]);
  });

  it("treat a beta tool as launched", () => {
    const registered = [{ ...tools[0]!, slug: "trial", status: "beta" as const }];
    expect(liveTools(registered).map((t) => t.slug)).toEqual(["trial"]);
    expect(comingSoonTools([{ slug: "trial", title: "T", summary: "t" }], registered)).toEqual([]);
  });

  it("never list a launched tool as coming soon", () => {
    const live = new Set(liveTools().map((t) => t.slug));
    for (const t of comingSoonTools()) expect(live.has(t.slug), t.slug).toBe(false);
  });
});
