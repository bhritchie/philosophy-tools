import type { Journal, Paper, Tier } from "./model";
import { triedJournals } from "./tracker";

/** "The Journal of Philosophy" sorts under J. */
function sortName(name: string): string {
  return name.replace(/^The /, "");
}

export interface SuggestOptions {
  /** Leave out journals above this tier (1 keeps every tier, 3 keeps tier 3 only). */
  fromTier: Tier;
  /** Which kinds of journal to include. */
  scope: "both" | "general" | "area";
}

export const DEFAULT_SUGGEST: SuggestOptions = { fromTier: 1, scope: "both" };

export interface Suggestion {
  journal: Journal;
  /** Areas of the paper this journal specialises in; empty for general journals. */
  matched: string[];
}

/**
 * Journals that fit the paper and aren't already listed or tried.
 *
 * A general journal fits every paper; an area journal fits when it shares an
 * area with the paper. Order: tier (best first), then area journals that
 * match more of the paper’s areas, then general journals, then name
 * (ignoring a leading “The”). A paper
 * with no areas gets general journals only.
 */
export function suggestJournals(
  paper: Paper,
  journals: readonly Journal[],
  options: SuggestOptions = DEFAULT_SUGGEST,
): Suggestion[] {
  const excluded = new Set([...paper.queue, ...triedJournals(paper)]);
  const out: Suggestion[] = [];
  for (const journal of journals) {
    if (excluded.has(journal.id) || journal.tier < options.fromTier) continue;
    if (options.scope !== "both" && journal.scope !== options.scope) continue;
    if (journal.scope === "general") {
      out.push({ journal, matched: [] });
      continue;
    }
    const matched = journal.areas.filter((a) => paper.areas.includes(a));
    if (matched.length > 0) out.push({ journal, matched });
  }
  return out.sort(
    (a, b) =>
      a.journal.tier - b.journal.tier ||
      b.matched.length - a.matched.length ||
      sortName(a.journal.name).localeCompare(sortName(b.journal.name), "en"),
  );
}
