import { tools } from "./registry";

/**
 * Tools in progress, shown on the home page as "Coming soon" cards that don't
 * link anywhere and can't be starred. Plain data only, like the manifests.
 *
 * A tool goes live when its PR adds its manifest to registry.ts. Its entry here
 * is then hidden automatically, so a tool's PR never needs to touch this file;
 * delete stale entries whenever convenient.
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

/** The in-progress tools that aren't live yet, in the order above. */
export function comingSoonTools(
  entries: readonly ComingSoonTool[] = comingSoon,
  live: readonly { slug: string }[] = tools,
): ComingSoonTool[] {
  const liveSlugs = new Set(live.map((t) => t.slug));
  return entries.filter((t) => !liveSlugs.has(t.slug));
}
