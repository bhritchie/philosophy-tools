import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { getTool, tools } from "../app/tools/registry";

describe("tool registry", () => {
  it("has unique, URL-safe slugs", () => {
    const slugs = tools.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("has no slug that clashes with a site route, since tools live at /<slug>", () => {
    for (const { slug } of tools) expect(["api", "tools", "feedback", "about", "privacy", "sitemap.xml", "robots.txt"]).not.toContain(slug);
  });

  it("has a route module and an engine package for every tool", () => {
    for (const { slug } of tools) {
      const route = fileURLToPath(new URL(`../app/tools/${slug}/route.tsx`, import.meta.url));
      const engine = fileURLToPath(new URL(`../../../packages/engines/${slug}/package.json`, import.meta.url));
      expect(existsSync(route), route).toBe(true);
      expect(existsSync(engine), engine).toBe(true);
    }
  });

  it("has a title and a one-line description for every tool", () => {
    for (const t of tools) {
      expect(t.title.trim()).not.toBe("");
      expect(t.description).not.toMatch(/\n/);
    }
  });

  it("has a short one-line summary for every home-page card", () => {
    for (const t of tools) {
      expect(t.summary.trim(), t.slug).not.toBe("");
      expect(t.summary.length, t.slug).toBeLessThanOrEqual(70);
      expect(t.summary).not.toMatch(/\n/);
    }
  });

  it("finds tools by slug", () => {
    expect(getTool("turing-machine")?.title).toBe("Turing machine");
    expect(getTool("nope")).toBeUndefined();
  });
});
