import { describe, expect, it } from "vitest";
import { pageMeta, toolMeta } from "../app/lib/site";
import { sitemapPaths, sitemapXml } from "../app/lib/sitemap";
import { tools } from "../app/tools/registry";

function find(meta: ReturnType<typeof pageMeta>, key: string): string | undefined {
  for (const m of meta) {
    if ("property" in m && m.property === key) return m.content;
    if ("name" in m && m.name === key) return m.content;
    if ("rel" in m && m.rel === key) return m.href;
  }
  return undefined;
}

describe("pageMeta", () => {
  it("gives the home page the bare site name and a canonical URL", () => {
    const meta = pageMeta({ path: "/" });
    expect(meta[0]).toEqual({ title: "Philosophy Tools" });
    expect(find(meta, "canonical")).toBe("https://philosophy.tools/");
    expect(find(meta, "og:image")).toBe("https://philosophy.tools/og.png");
    expect(find(meta, "twitter:card")).toBe("summary_large_image");
    expect(find(meta, "robots")).toBeUndefined();
  });

  it("appends the site name to other pages and points og:url at the page", () => {
    const meta = pageMeta({ title: "About", description: "D", path: "/about" });
    expect(meta[0]).toEqual({ title: "About · Philosophy Tools" });
    expect(find(meta, "og:title")).toBe("About");
    expect(find(meta, "og:description")).toBe("D");
    expect(find(meta, "og:url")).toBe("https://philosophy.tools/about");
  });

  it("keeps tools that haven't launched out of search results", () => {
    const base = { slug: "x", title: "X", description: "D" };
    expect(find(toolMeta({ ...base, status: "coming-soon" }), "robots")).toBe("noindex");
    expect(find(toolMeta({ ...base, status: "building" }), "robots")).toBeUndefined();
    expect(find(toolMeta({ ...base, status: "ready" }), "canonical")).toBe("https://philosophy.tools/x");
  });
});

describe("sitemap", () => {
  it("lists the site pages and launched tools only", () => {
    const paths = sitemapPaths();
    expect(paths).toEqual(expect.arrayContaining(["/", "/about", "/privacy", "/feedback"]));
    for (const t of tools) {
      if (t.status === "coming-soon") expect(paths).not.toContain(`/${t.slug}`);
      else expect(paths).toContain(`/${t.slug}`);
    }
  });

  it("writes absolute URLs in sitemap XML", () => {
    const xml = sitemapXml(["/", "/about"]);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain("<loc>https://philosophy.tools/</loc>");
    expect(xml).toContain("<loc>https://philosophy.tools/about</loc>");
  });
});
