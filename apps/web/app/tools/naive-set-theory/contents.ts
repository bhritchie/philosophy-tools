/**
 * The book's 25 chapters, by number and title, so the page can show the
 * whole table of contents. `drawn` marks the chapters illustrated so far.
 */
export interface ChapterEntry {
  n: number;
  title: string;
  drawn: boolean;
}

const TITLES = [
  "The Axiom of Extension",
  "The Axiom of Specification",
  "Unordered Pairs",
  "Unions and Intersections",
  "Complements and Powers",
  "Ordered Pairs",
  "Relations",
  "Functions",
  "Families",
  "Inverses and Composites",
  "Numbers",
  "The Peano Axioms",
  "Arithmetic",
  "Order",
  "The Axiom of Choice",
  "Zorn’s Lemma",
  "Well Ordering",
  "Transfinite Recursion",
  "Ordinal Numbers",
  "Sets of Ordinal Numbers",
  "Ordinal Arithmetic",
  "The Schröder–Bernstein Theorem",
  "Countable Sets",
  "Cardinal Arithmetic",
  "Cardinal Numbers",
];

const DRAWN = 6;

export const contents: readonly ChapterEntry[] = TITLES.map((title, i) => ({
  n: i + 1,
  title,
  drawn: i < DRAWN,
}));

export const chapterId = (n: number) => `chapter-${n}`;
