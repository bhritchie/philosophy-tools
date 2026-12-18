import { journalPrestige } from "./journals";
import type { AreaId, Journal, Paper } from "./model";
import { type Highlight, searchJournals } from "./search";
import { triedJournals } from "./tracker";

/** Papers of this many words or fewer count as short. */
export const SHORT_PAPER_WORDS = 5000;

export function isShortPaper(p: Pick<Paper, "words">): boolean {
  return p.words !== undefined && p.words <= SHORT_PAPER_WORDS;
}

/** How much prestige counts against fit with the paper's fields. */
export const WEIGHTINGS = {
  prestige: { label: "Mostly prestige", prestige: 0.8 },
  balanced: { label: "Balanced", prestige: 0.5 },
  field: { label: "Mostly fit to the field", prestige: 0.2 },
} as const;

export type Weighting = keyof typeof WEIGHTINGS;

export interface SuggestOptions {
  weighting: Weighting;
  /** Which kinds of journal to include. */
  scope: "both" | "general" | "area";
  /** Only journals known to take short papers. */
  shortOnly: boolean;
}

export const DEFAULT_SUGGEST: SuggestOptions = { weighting: "balanced", scope: "both", shortOnly: false };

/** Fit of a general journal; a specialist journal in one of the paper's fields scores 1. */
export const GENERAL_FIT = 0.7;

/** Added to the score of short-paper journals when the paper is short. */
export const SHORT_BONUS = { focus: 0.25, notes: 0.1 } as const;

export interface Suggestion {
  journal: Journal;
  /** Areas of the paper this journal specialises in; empty for general journals. */
  matched: AreaId[];
  prestige: number;
  fit: number;
  score: number;
  /** Taken out of the suggestions by the author; listed last. */
  removed: boolean;
}

/**
 * Journals that fit the paper and aren't already listed or tried, best first.
 *
 * A general journal fits every paper; a specialist journal fits when it
 * shares a field with the paper. Each is scored
 *
 *   w × prestige + (1 − w) × fit, plus a bonus for short-paper journals when the paper is short,
 *
 * where w comes from the weighting, prestige from the journal lists (see
 * journalPrestige), and fit is 1 for a specialist journal in the paper's field
 * and GENERAL_FIT for a general journal. Ties go to the more prestigious, then
 * by name (ignoring a leading “The”). A paper with no areas gets general
 * journals only.
 */
export function suggestJournals(
  paper: Paper,
  journals: readonly Journal[],
  options: SuggestOptions = DEFAULT_SUGGEST,
): Suggestion[] {
  const excluded = new Set([...paper.queue, ...triedJournals(paper)]);
  const w: number = WEIGHTINGS[options.weighting].prestige;
  const short = isShortPaper(paper);
  const removed = new Set(paper.removed);
  const out: Suggestion[] = [];
  for (const journal of journals) {
    if (excluded.has(journal.id)) continue;
    if (options.scope !== "both" && journal.scope !== options.scope) continue;
    if (options.shortOnly && !journal.short) continue;
    const matched = journal.scope === "general" ? [] : journal.areas.filter((a) => paper.areas.includes(a));
    if (journal.scope === "area" && matched.length === 0) continue;
    const prestige = journalPrestige(journal, matched.length > 0 ? matched : undefined);
    const fit = journal.scope === "general" ? GENERAL_FIT : 1;
    const bonus = short && journal.short ? SHORT_BONUS[journal.short] : 0;
    const score = w * prestige + (1 - w) * fit + bonus;
    out.push({ journal, matched, prestige, fit, score, removed: removed.has(journal.id) });
  }
  return out.sort(
    (a, b) =>
      Number(a.removed) - Number(b.removed) ||
      b.score - a.score ||
      b.prestige - a.prestige ||
      sortName(a.journal.name).localeCompare(sortName(b.journal.name), "en"),
  );
}

/** "The Journal of Philosophy" sorts under J. */
function sortName(name: string): string {
  return name.replace(/^The /, "");
}

export interface SearchResult {
  journal: Journal;
  highlight: Highlight;
  removed: boolean;
}

/**
 * Search the whole directory for a paper, ignoring the area and kind
 * filters: every journal not already on its list or tried. Among equally
 * good matches, the paper's suggestions come first, in their order.
 */
export function searchForPaper(
  paper: Paper,
  journals: readonly Journal[],
  query: string,
  weighting: Weighting = DEFAULT_SUGGEST.weighting,
): SearchResult[] {
  const suggested = suggestJournals(paper, journals, { weighting, scope: "both", shortOnly: false });
  const seen = new Set(suggested.map((s) => s.journal.id));
  const skip = new Set([...paper.queue, ...triedJournals(paper)]);
  const rest = journals
    .filter((j) => !seen.has(j.id) && !skip.has(j.id))
    .sort((a, b) => sortName(a.name).localeCompare(sortName(b.name), "en"));
  const removed = new Set(paper.removed);
  return searchJournals(query, [...suggested.map((s) => s.journal), ...rest]).map(({ journal, highlight }) => ({
    journal,
    highlight,
    removed: removed.has(journal.id),
  }));
}
