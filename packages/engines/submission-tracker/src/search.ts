import type { Journal } from "./model";

/** Lower-case, strip accents and punctuation, so "Noûs" and "nous" compare equal. */
export function foldText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Acronyms and short forms philosophers actually use for these journals.
 * Searchable, never shown. Spelled-out short forms ("phil studies") need no
 * entry: the forgiving word match already finds them.
 */
export const JOURNAL_ACRONYMS: Readonly<Record<string, readonly string[]>> = {
  jphil: ["jphil", "jp"],
  ppr: ["ppr"],
  ajp: ["ajp"],
  pq: ["pq"],
  ppq: ["ppq"],
  apq: ["apq"],
  japa: ["japa"],
  cjp: ["cjp"],
  ejp: ["ejp", "ejop"],
  pas: ["pas"],
  sjp: ["sjp"],
  ppa: ["ppa", "p&pa"],
  jpp: ["jpp"],
  jesp: ["jesp"],
  jmp: ["jmp"],
  "j-modern-phil": ["jmp"],
  ppe: ["ppe"],
  japplphil: ["jap"],
  jme: ["jme"],
  etmp: ["etmp"],
  crisspp: ["crispp"],
  kiej: ["kiej"],
  bja: ["bja"],
  jaac: ["jaac"],
  "mind-lang": ["m&l"],
  "ling-phil": ["l&p"],
  rpp: ["rpp"],
  jcs: ["jcs"],
  jpl: ["jpl"],
  rsl: ["rsl"],
  jsl: ["jsl"],
  ndjfl: ["ndjfl"],
  hpl: ["hpl"],
  bjps: ["bjps"],
  shps: ["shps"],
  ejps: ["ejps"],
  ijpr: ["ijpr"],
  ejpr: ["ejpr"],
  acpq: ["acpq"],
  osap: ["osap"],
  agph: ["agph"],
  jhp: ["jhp"],
  bjhp: ["bjhp"],
  hpq: ["hpq"],
  jhap: ["jhap"],
  jbsp: ["jbsp"],
  jhi: ["jhi"],
  hei: ["hei"],
  jns: ["jns"],
};

/** Letters and digits only: "P&PA", "p & pa" and "ppa" differ, "M&L" and "m l" don't. */
function squash(text: string): string {
  return foldText(text).replace(/ /g, "");
}

/** Edit distance with adjacent swaps (optimal string alignment). */
function distance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) (d[0] as number[])[j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const row = d[i] as number[];
      const up = d[i - 1] as number[];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min((up[j] as number) + 1, (row[j - 1] as number) + 1, (up[j - 1] as number) + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j] as number, ((d[i - 2] as number[])[j - 2] as number) + 1);
      }
    }
  }
  return (d[a.length] as number[])[b.length] as number;
}

/** Typos allowed in a query word of this length. */
function allowed(length: number): number {
  return length >= 8 ? 2 : length >= 4 ? 1 : 0;
}

/** Does one query word match one name word: as a prefix, or nearly so? */
function wordMatches(q: string, word: string): boolean {
  if (word.startsWith(q)) return true;
  const k = allowed(q.length);
  if (k === 0) return false;
  // Compare against the word's own length too, so "philosphy" finds "philosophy".
  return distance(q, word.slice(0, q.length)) <= k || distance(q, word) <= k;
}

/**
 * Forgiving name search: an acronym in common use, or every word typed
 * matching the start of some word in the journal's name, allowing a typo or two in longer words. Accents,
 * case and punctuation are ignored.
 */
export function matchesJournal(query: string, journal: Pick<Journal, "id" | "name" | "custom">): boolean {
  const q = foldText(query);
  if (q === "") return true;
  const acronyms = journal.custom ? undefined : JOURNAL_ACRONYMS[journal.id];
  if (acronyms?.some((a) => squash(a) === squash(query))) return true;
  const name = foldText(journal.name);
  if (name.includes(q)) return true;
  const words = name.split(" ");
  return q.split(" ").every((w) => words.some((word) => wordMatches(w, word)));
}

// Searching the whole directory -------------------------------------------

/** Half-open [start, end) spans of the name to highlight. */
export type Highlight = [number, number][];

/**
 * Letters and digits of `text`, folded, with each one's index in the
 * original, so a match can be highlighted where it was typed.
 */
function foldedChars(text: string): { chars: string; at: number[] } {
  let chars = "";
  const at: number[] = [];
  Array.from(text).reduce((i, c) => {
    const f = c.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    for (const ch of f) {
      if (/[\p{L}\p{N}]/u.test(ch)) {
        chars += ch;
        at.push(i);
      }
    }
    return i + c.length;
  }, 0);
  return { chars, at };
}

/**
 * Do the query's letters appear in order in the name? If so, the best way
 * they do: runs of adjacent letters and letters at the start of a word count
 * most. Returns its score and the spans to highlight, or null.
 */
export function inOrderMatch(query: string, name: string): { score: number; highlight: Highlight } | null {
  const q = foldedChars(query).chars;
  if (!q) return { score: 0, highlight: [] };
  const { chars, at } = foldedChars(name);
  const wordStart = (k: number) => k === 0 || !/[\p{L}\p{N}]/u.test(name[(at[k] as number) - 1] ?? " ");
  // best[i][k]: best score with q[0..i] matched and q[i] at chars[k]; from[i][k]: where q[i-1] was.
  const n = chars.length;
  let prev: number[] = new Array<number>(n).fill(-Infinity);
  const from: number[][] = [];
  for (let i = 0; i < q.length; i++) {
    const cur = new Array<number>(n).fill(-Infinity);
    const back = new Array<number>(n).fill(-1);
    let bestBefore = -Infinity;
    let bestAt = -1;
    for (let k = 0; k < n; k++) {
      if (i > 0 && k > 0 && (prev[k - 1] as number) > bestBefore) {
        bestBefore = prev[k - 1] as number;
        bestAt = k - 1;
      }
      if (chars[k] !== q[i]) continue;
      const bonus = 1 + (wordStart(k) ? 2 : 0);
      if (i === 0) {
        cur[k] = bonus;
        continue;
      }
      const adjacent = k > 0 ? (prev[k - 1] as number) + bonus + 3 : -Infinity;
      const gap = bestBefore + bonus;
      if (adjacent >= gap && adjacent > -Infinity) {
        cur[k] = adjacent;
        back[k] = k - 1;
      } else if (gap > -Infinity) {
        cur[k] = gap;
        back[k] = bestAt;
      }
    }
    from.push(back);
    prev = cur;
  }
  let end = -1;
  for (let k = 0; k < n; k++) if ((prev[k] as number) > -Infinity && (end < 0 || (prev[k] as number) > (prev[end] as number))) end = k;
  if (end < 0) return null;
  const score = prev[end] as number;
  const picked: number[] = [];
  for (let i = q.length - 1, k = end; i >= 0; k = (from[i] as number[])[k] as number, i--) picked.unshift(k);
  const highlight: Highlight = [];
  for (const k of picked) {
    const start = at[k] as number;
    const stop = start + Array.from(name.slice(start))[0]!.length;
    const last = highlight.at(-1);
    if (last && last[1] === start) last[1] = stop;
    else highlight.push([start, stop]);
  }
  // Shorter names with the same letters rank first.
  return { score: score - n / 1000, highlight };
}

export interface SearchHit {
  journal: Journal;
  highlight: Highlight;
  score: number;
}

/**
 * Search journals by name: an acronym in use, the letters typed appearing
 * in order, or (failing both) the words typed with a typo or two. Best
 * matches first; ties keep the order of `journals`.
 */
export function searchJournals(query: string, journals: readonly Journal[]): SearchHit[] {
  if (foldedChars(query).chars === "") return journals.map((journal) => ({ journal, highlight: [], score: 0 }));
  const hits: SearchHit[] = [];
  for (const journal of journals) {
    const acronyms = journal.custom ? undefined : JOURNAL_ACRONYMS[journal.id];
    if (acronyms?.some((a) => squash(a) === squash(query))) {
      hits.push({ journal, highlight: [], score: 1000 });
      continue;
    }
    const m = inOrderMatch(query, journal.name);
    if (m) hits.push({ journal, highlight: m.highlight, score: m.score });
    else if (matchesJournal(query, journal)) hits.push({ journal, highlight: [], score: -1 });
  }
  return hits
    .map((h, i) => ({ h, i }))
    .sort((a, b) => b.h.score - a.h.score || a.i - b.i)
    .map(({ h }) => h);
}
