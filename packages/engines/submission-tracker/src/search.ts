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
 * Forgiving name search: every word typed must match the start of some word
 * in the journal's name, allowing a typo or two in longer words. Accents,
 * case and punctuation are ignored.
 */
export function matchesJournal(query: string, journal: Pick<Journal, "name">): boolean {
  const q = foldText(query);
  if (q === "") return true;
  const name = foldText(journal.name);
  if (name.includes(q)) return true;
  const words = name.split(" ");
  return q.split(" ").every((w) => words.some((word) => wordMatches(w, word)));
}
