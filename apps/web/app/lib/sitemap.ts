import { liveTools } from "../tools/coming-soon";
import { absoluteUrl } from "./site";

/** Site pages listed in the sitemap, besides launched tools. */
export const SITEMAP_PAGES = ["/", "/about", "/privacy", "/feedback"] as const;

/** Paths in the sitemap: the site pages, then every launched tool. Coming-soon tools stay out. */
export function sitemapPaths(): string[] {
  return [...SITEMAP_PAGES, ...liveTools().map((t) => `/${t.slug}`)];
}

export function sitemapXml(paths: readonly string[]): string {
  const urls = paths.map((p) => `  <url><loc>${absoluteUrl(p)}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
