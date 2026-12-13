/**
 * Site-wide facts and the head tags every page shares: title, description,
 * canonical URL, and Open Graph / Twitter card tags for share previews.
 * Plain data only: the sitemap and tests import this too.
 */
export const SITE_URL = "https://philosophy.tools";
export const SITE_NAME = "Philosophy Tools";
export const SITE_DESCRIPTION = "Web tools for philosophers and philosophy students.";
export const REPO_URL = "https://github.com/bhritchie/philosophy-tools";
/** The default share-preview image, 1200×630, in apps/web/public. */
export const OG_IMAGE = { path: "/og.png", width: 1200, height: 630, alt: "philosophy.tools" };

/** Absolute URL for a site path. */
export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

export interface PageMetaInput {
  /** The page's own title; the site name is appended unless this is the home page. */
  title?: string;
  description?: string;
  /** Path of the page, e.g. "/about". Query strings and fragments are never included. */
  path: string;
  /** Keep the page out of search results (e.g. tools that haven't launched). */
  noindex?: boolean;
}

type MetaDescriptor =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string }
  | { tagName: "link"; rel: string; href: string };

/** Head tags for a page, for a route's `meta` export. */
export function pageMeta({ title, description = SITE_DESCRIPTION, path, noindex }: PageMetaInput): MetaDescriptor[] {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
  const url = absoluteUrl(path);
  const image = absoluteUrl(OG_IMAGE.path);
  return [
    { title: fullTitle },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    ...(noindex ? [{ name: "robots", content: "noindex" }] : []),
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:type", content: "website" },
    { property: "og:title", content: title ?? SITE_NAME },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: image },
    { property: "og:image:width", content: String(OG_IMAGE.width) },
    { property: "og:image:height", content: String(OG_IMAGE.height) },
    { property: "og:image:alt", content: OG_IMAGE.alt },
    { property: "og:locale", content: "en_CA" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}

/** Head tags for a tool page. Tools that haven't launched are kept out of search results. */
export function toolMeta(tool: { slug: string; title: string; description: string; status: string }): MetaDescriptor[] {
  return pageMeta({
    title: tool.title,
    description: tool.description,
    path: `/${tool.slug}`,
    noindex: tool.status === "coming-soon",
  });
}
