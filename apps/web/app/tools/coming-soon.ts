import { tools } from "./registry";
import type { ToolManifest } from "./types";

/**
 * Tools in progress, shown on the home page as "Coming soon" cards that don't
 * link anywhere and can't be starred. Plain data only, like the manifests.
 *
 * Two sources: the list below, for tools whose PRs haven't merged, and any
 * registered tool whose manifest says status "coming-soon" (merged, reachable
 * at its URL for testing, but not linked). An entry below is hidden once a tool
 * with its slug is registered, so a tool's PR never needs to touch this file;
 * delete stale entries whenever convenient. To launch a merged tool, change its
 * manifest status to "building", "beta" or "ready".
 */
export interface ComingSoonTool {
  /** The slug the tool will have once live (its folder name and URL). */
  slug: string;
  title: string;
  /** One short line, like a manifest summary (at most 70 characters). */
  summary: string;
}

export const comingSoon: readonly ComingSoonTool[] = [
  { slug: "syllogistic", title: "Syllogistic", summary: "A checker for Aristotelian logic" },
  { slug: "naive-set-theory", title: "Naive Set Theory", summary: "Illustrations to accompany Halmos" },
  {
    slug: "neural-networks",
    title: "Neural networks",
    summary: "The history of neural networks, in models you can run",
  },
  { slug: "submission-tracker", title: "Submission tracker", summary: "Keep your papers moving through the journals" },
  { slug: "llull", title: "Llull’s Art", summary: "Turn the wheels of Ramon Llull’s medieval art of combination" },
  { slug: "bayes", title: "Bayes’ theorem", summary: "How evidence should change a belief, drawn as areas of a square" },
  { slug: "godel", title: "Gödel numbering", summary: "How a formula becomes a number, and a sentence talks about itself" },
];

/** Registered tools that are launched, i.e. linked from the home page. */
export function liveTools(registered: readonly ToolManifest[] = tools): ToolManifest[] {
  return registered.filter((t) => t.status !== "coming-soon");
}

/**
 * The home page's "Coming soon" cards: merged tools marked coming-soon, then
 * the unmerged entries above that have no registered tool yet.
 */
export function comingSoonTools(
  entries: readonly ComingSoonTool[] = comingSoon,
  registered: readonly Pick<ToolManifest, "slug" | "title" | "summary" | "status">[] = tools,
): ComingSoonTool[] {
  const registeredSlugs = new Set(registered.map((t) => t.slug));
  return [
    ...registered.filter((t) => t.status === "coming-soon").map(({ slug, title, summary }) => ({ slug, title, summary })),
    ...entries.filter((t) => !registeredSlugs.has(t.slug)),
  ];
}
