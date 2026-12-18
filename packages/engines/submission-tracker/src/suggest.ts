import { journalPrestige } from "./journals";
import type { AreaId, Journal, Paper } from "./model";
import { type Highlight, searchJournals } from "./search";
import { type TopicMatch, findTopic, paperTopics } from "./topics";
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

/** Fit of a general journal. */
export const GENERAL_FIT = 0.7;

/**
 * Fit of other journals. An area journal in one of the paper's ticked areas
 * starts at AREA; one reached only through a topic in the paper's text
 * starts at TOPIC_AREA when the journal is tagged with that topic, or
 * PERIOD_AREA when the topic is a period or figure in the journal's area.
 * A specialist journal is suggested only for its own topics, starting at
 * SPECIALIST. Each further word in the text that matches one of its topics
 * adds PER_TOPIC, up to MAX_EXTRA. An area journal whose topics name periods
 * other than the paper's loses PERIOD_MISMATCH.
 */
export const FIT = {
  AREA: 1,
  TOPIC_AREA: 0.75,
  PERIOD_AREA: 0.65,
  SPECIALIST: 1.3,
  PERIOD_MISMATCH: 0.15,
  PER_TOPIC: 0.15,
  MAX_EXTRA: 0.3,
} as const;

/** Added to the score of short-paper journals when the paper is short. */
export const SHORT_BONUS = { focus: 0.25, notes: 0.1 } as const;

export interface Suggestion {
  journal: Journal;
  /** Areas of the paper this journal specialises in; empty for general journals. */
  matched: AreaId[];
  /** Topics in the paper's title or notes that this journal publishes on. */
  topics: TopicMatch[];
  prestige: number;
  fit: number;
  score: number;
  /** Taken out of the suggestions by the author; listed last. */
  removed: boolean;
}

/** Bonus for matches beyond the first, counting each word in the text once. */
function extra(topics: readonly TopicMatch[], first: boolean): number {
  const n = new Set(topics.map((t) => t.term)).size - (first ? 1 : 0);
  return Math.min(FIT.MAX_EXTRA, Math.max(0, n) * FIT.PER_TOPIC);
}

/** The journal is tagged with periods, the paper names periods in that area, and none are shared. */
function periodMismatch(journal: Journal, found: readonly TopicMatch[]): boolean {
  const own = (journal.topics ?? []).map(findTopic).filter((t) => t?.kind === "period");
  if (own.length === 0) return false;
  const areas = new Set(own.map((t) => t!.area));
  const theirs = found.filter((m) => m.topic.kind === "period" && areas.has(m.topic.area));
  return theirs.length > 0 && !theirs.some((m) => journal.topics!.includes(m.topic.id));
}

/** How well a non-general journal fits, or null when it shouldn't be suggested. */
function journalFit(
  journal: Journal,
  paperAreas: readonly AreaId[],
  found: readonly TopicMatch[],
): { fit: number; matched: AreaId[]; topics: TopicMatch[]; areas: AreaId[] } | null {
  const topics = found.filter((m) => journal.topics?.includes(m.topic.id));
  const matched = journal.areas.filter((a) => paperAreas.includes(a));
  if (journal.specialist) {
    if (topics.length === 0) return null;
    return { fit: FIT.SPECIALIST + extra(topics, true), matched, topics, areas: journal.areas };
  }
  const penalty = periodMismatch(journal, found) ? FIT.PERIOD_MISMATCH : 0;
  if (matched.length > 0) return { fit: FIT.AREA + extra(topics, false) - penalty, matched, topics, areas: matched };
  if (topics.length > 0) {
    return { fit: FIT.TOPIC_AREA + extra(topics, true), matched, topics, areas: journal.areas };
  }
  const via = found.filter((m) => m.topic.kind === "period" && m.topic.area && journal.areas.includes(m.topic.area));
  if (via.length > 0) {
    const areas = journal.areas.filter((a) => via.some((m) => m.topic.area === a));
    return { fit: FIT.PERIOD_AREA - penalty, matched, topics: [], areas };
  }
  return null;
}

/**
 * Journals that fit the paper and aren't already listed or tried, best first.
 *
 * Fit comes from the paper's ticked areas and from the topics its title and
 * notes signal (topics.ts): see FIT. Each journal is scored
 *
 *   w × prestige + (1 − w) × fit, plus a bonus for short-paper journals when the paper is short,
 *
 * where w comes from the weighting and prestige from the journal lists (see
 * journalPrestige). Ties go to the more prestigious, then by name (ignoring
 * a leading “The”). Removed journals are kept, but listed last.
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
  const found = paperTopics(paper);
  const out: Suggestion[] = [];
  for (const journal of journals) {
    if (excluded.has(journal.id)) continue;
    if (options.scope !== "both" && journal.scope !== options.scope) continue;
    if (options.shortOnly && !journal.short) continue;
    let fit = GENERAL_FIT;
    let matched: AreaId[] = [];
    let topics: TopicMatch[] = [];
    let prestige: number;
    if (journal.scope === "general") {
      prestige = journalPrestige(journal);
    } else {
      const f = journalFit(journal, paper.areas, found);
      if (!f) continue;
      ({ fit, matched, topics } = f);
      prestige = journalPrestige(journal, f.areas);
    }
    const bonus = short && journal.short ? SHORT_BONUS[journal.short] : 0;
    const score = w * prestige + (1 - w) * fit + bonus;
    out.push({ journal, matched, topics, prestige, fit, score, removed: removed.has(journal.id) });
  }
  return out.sort(
    (a, b) =>
      Number(a.removed) - Number(b.removed) ||
      b.score - a.score ||
      b.prestige - a.prestige ||
      sortName(a.journal.name).localeCompare(sortName(b.journal.name), "en"),
  );
}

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
