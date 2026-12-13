/**
 * The combinatorics of the Art, computed rather than copied: the pairs of the
 * first and third figures, the settings of the fourth figure's wheels, and the
 * columns and chambers of the table.
 *
 * Every function takes the alphabet as a list of letters, so the same code
 * serves Llull's nine letters and any other alphabet.
 */

/** The marker in the table: letters before it take their first meaning, letters after it their second. */
export const T = "T";

/** All k-element subsets of `items`, each in the items' order, listed in lexicographic order. */
export function choose<A>(items: readonly A[], k: number): A[][] {
  if (k < 0 || k > items.length) return [];
  const out: A[][] = [];
  const pick = (start: number, acc: A[]) => {
    if (acc.length === k) {
      out.push([...acc]);
      return;
    }
    for (let i = start; i <= items.length - (k - acc.length); i++) {
      acc.push(items[i] as A);
      pick(i + 1, acc);
      acc.pop();
    }
  };
  pick(0, []);
  return out;
}

/** n choose k. */
export function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

/**
 * The pairs of two different letters: the chords of the first figure and the
 * compartments of the third (36 for nine letters).
 */
export function pairs<L>(letters: readonly L[]): [L, L][] {
  return choose(letters, 2) as [L, L][];
}

/**
 * The third figure as Llull lays it out: a half-square whose first column holds
 * the pairs beginning with the first letter (BC … BK), the next those beginning
 * with the second (CD … CK), and so on.
 */
export function halfSquare<L>(letters: readonly L[]): [L, L][][] {
  return letters.slice(0, -1).map((a, i) => letters.slice(i + 1).map((b) => [a, b] as [L, L]));
}

/** A setting of the fourth figure: how far the middle and inner rings are turned, in steps of one letter. */
export interface WheelSetting {
  middle: number;
  inner: number;
}

function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

/** Normalise a setting so each offset lies in 0 … n−1. */
export function normalise(setting: WheelSetting, n: number): WheelSetting {
  return { middle: mod(setting.middle, n), inner: mod(setting.inner, n) };
}

/**
 * The letters lined up at each position of the fourth figure, reading outward
 * to inward. The outer ring is fixed; turning a ring by one step brings the
 * next letter of that ring under each letter of the outer one.
 */
export function wheelTriples<L>(letters: readonly L[], setting: WheelSetting): [L, L, L][] {
  const n = letters.length;
  return letters.map(
    (outer, i) =>
      [outer, letters[mod(i + setting.middle, n)] as L, letters[mod(i + setting.inner, n)] as L] as [L, L, L],
  );
}

/** The three different letters of a triple, in alphabet order, or undefined if a letter repeats. */
export function columnOf<L>(letters: readonly L[], triple: readonly [L, L, L]): [L, L, L] | undefined {
  if (new Set(triple).size < 3) return undefined;
  return [...triple].sort((a, b) => letters.indexOf(a) - letters.indexOf(b)) as [L, L, L];
}

/** The columns of the table: every set of three different letters (84 for nine letters). */
export function columns<L>(letters: readonly L[]): [L, L, L][] {
  return choose(letters, 3) as [L, L, L][];
}

/** One chamber of a column: letters before T and letters after it. */
export interface Chamber<L> {
  before: L[];
  after: L[];
}

/**
 * The chambers of one column. A chamber splits the column's three letters into
 * k letters taken before T and 3 − k after it, for k = 3, 2, 1, 0: 1 + 9 + 9 + 1
 * = 20 chambers. They are listed in Llull's order, which is alphabetical with T
 * after every letter: BCD, BCTB, BCTC, BCTD, BDTB, … TBCD.
 */
export function chambers<L extends string>(letters: readonly L[], column: readonly [L, L, L]): Chamber<L>[] {
  const ordered = [...column].sort((a, b) => letters.indexOf(a) - letters.indexOf(b));
  const out: Chamber<L>[] = [];
  for (let k = 3; k >= 0; k--) {
    for (const before of choose(ordered, k)) {
      for (const after of choose(ordered, 3 - k)) out.push({ before, after });
    }
  }
  const rank = (c: Chamber<L>) => [...c.before, ...(c.after.length > 0 || c.before.length === 0 ? [T] : []), ...c.after];
  const key = (c: Chamber<L>) => rank(c).map((x) => (x === T ? letters.length : letters.indexOf(x as L)));
  return out.sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    for (let i = 0; i < Math.min(ka.length, kb.length); i++) {
      if (ka[i] !== kb[i]) return (ka[i] as number) - (kb[i] as number);
    }
    return ka.length - kb.length;
  });
}

/** A chamber written as Llull writes it: "BCD", "BCTD", "TBCD". */
export function chamberName<L extends string>(chamber: Chamber<L>): string {
  if (chamber.after.length === 0) return chamber.before.join("");
  return `${chamber.before.join("")}${T}${chamber.after.join("")}`;
}

/** Parse "BCTD" back into a chamber, or undefined if it is not one of the column's chambers. */
export function parseChamber<L extends string>(
  letters: readonly L[],
  column: readonly [L, L, L],
  name: string,
): Chamber<L> | undefined {
  return chambers(letters, column).find((c) => chamberName(c) === name);
}
