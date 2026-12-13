/**
 * From a truth function back to formulas: the canonical disjunctive and
 * conjunctive normal forms, a shortest disjunctive normal form, and the names
 * of the sixteen two-place truth functions.
 *
 * A truth function over n letters is given as its output column: 2^n values
 * in the table's row order (true-first by default).
 */
import { type Formula, formula } from "./syntax";
import { type RowOrder, rowValues } from "./semantics";

/** Find a formula takes up to this many letters. */
export const MAX_FUNCTION_LETTERS = 4;

function literal(name: string, positive: boolean): Formula {
  const atom: Formula = { kind: "atom", name };
  return positive ? atom : { kind: "not", operand: atom };
}

function chain(kind: "and" | "or", parts: Formula[], empty: boolean): Formula {
  if (parts.length === 0) return { kind: "const", value: empty };
  return parts.reduce((acc, p) => ({ kind, left: acc, right: p }));
}

function check(letters: readonly string[], outputs: readonly boolean[]) {
  if (outputs.length !== 2 ** letters.length) {
    throw new Error(`Expected ${2 ** letters.length} outputs for ${letters.length} letters`);
  }
}

/** One conjunction of literals per true row, joined by ∨ (⊥ if no row is true). */
export function canonicalDNF(letters: readonly string[], outputs: readonly boolean[], order: RowOrder = "true-first"): Formula {
  check(letters, outputs);
  const terms: Formula[] = [];
  outputs.forEach((out, r) => {
    if (!out) return;
    const values = rowValues(r, letters.length, order);
    terms.push(chain("and", letters.map((l, j) => literal(l, values[j] as boolean)), true));
  });
  return chain("or", terms, false);
}

/** One disjunction of literals per false row, ruling that row out, joined by ∧ (⊤ if no row is false). */
export function canonicalCNF(letters: readonly string[], outputs: readonly boolean[], order: RowOrder = "true-first"): Formula {
  check(letters, outputs);
  const clauses: Formula[] = [];
  outputs.forEach((out, r) => {
    if (out) return;
    const values = rowValues(r, letters.length, order);
    clauses.push(chain("or", letters.map((l, j) => literal(l, !(values[j] as boolean))), false));
  });
  return chain("and", clauses, true);
}

/** An implicant: the letters it fixes (bit j set) and their values. */
interface Implicant {
  mask: number;
  bits: number;
}

function covers(imp: Implicant, minterm: number): boolean {
  return (minterm & imp.mask) === imp.bits;
}

function popcount(x: number): number {
  let c = 0;
  for (let y = x; y; y &= y - 1) c++;
  return c;
}

/** Quine–McCluskey: every prime implicant of the function. */
function primeImplicants(n: number, minterms: number[]): Implicant[] {
  const full = 2 ** n - 1;
  let current = new Map<string, Implicant>(minterms.map((m) => [`${full}:${m}`, { mask: full, bits: m }]));
  const primes: Implicant[] = [];
  while (current.size > 0) {
    const list = [...current.values()];
    const used = new Set<Implicant>();
    const next = new Map<string, Implicant>();
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i] as Implicant;
        const b = list[j] as Implicant;
        if (a.mask !== b.mask) continue;
        const diff = a.bits ^ b.bits;
        if (popcount(diff) !== 1) continue;
        const merged = { mask: a.mask & ~diff, bits: a.bits & ~diff };
        next.set(`${merged.mask}:${merged.bits}`, merged);
        used.add(a);
        used.add(b);
      }
    }
    for (const imp of list) if (!used.has(imp)) primes.push(imp);
    current = next;
  }
  return primes;
}

/** The smallest set of prime implicants covering every minterm: fewest terms, then fewest literals. */
function smallestCover(primes: Implicant[], minterms: number[]): Implicant[] {
  let best: Implicant[] | undefined;
  const cost = (set: Implicant[]) => [set.length, set.reduce((s, p) => s + popcount(p.mask), 0)] as const;
  const better = (a: Implicant[], b: Implicant[] | undefined) => {
    if (!b) return true;
    const [x1, y1] = cost(a);
    const [x2, y2] = cost(b);
    return x1 < x2 || (x1 === x2 && y1 < y2);
  };
  const search = (chosen: Implicant[], uncovered: number[]) => {
    if (best && chosen.length > best.length) return;
    if (uncovered.length === 0) {
      if (better(chosen, best)) best = [...chosen];
      return;
    }
    // Branch on the uncovered minterm with the fewest implicants covering it.
    let pick = uncovered[0] as number;
    let options = primes.filter((p) => covers(p, pick));
    for (const m of uncovered) {
      const o = primes.filter((p) => covers(p, m));
      if (o.length < options.length) {
        pick = m;
        options = o;
      }
    }
    for (const p of options) {
      search(
        [...chosen, p],
        uncovered.filter((m) => !covers(p, m)),
      );
    }
  };
  search([], minterms);
  return best ?? [];
}

/** A shortest disjunctive normal form: fewest disjuncts, then fewest literals. */
export function shortestDNF(letters: readonly string[], outputs: readonly boolean[], order: RowOrder = "true-first"): Formula {
  check(letters, outputs);
  const n = letters.length;
  if (n > 8) throw new Error("Too many letters for a shortest form");
  // Bit j of a minterm (counting from the most significant) is letter j's value.
  const minterms: number[] = [];
  outputs.forEach((out, r) => {
    if (!out) return;
    const values = rowValues(r, n, order);
    minterms.push(values.reduce((acc, v) => acc * 2 + (v ? 1 : 0), 0));
  });
  if (minterms.length === 0) return { kind: "const", value: false };
  if (minterms.length === 2 ** n) return { kind: "const", value: true };
  const cover = smallestCover(primeImplicants(n, minterms), minterms);
  const terms = cover
    .map((imp) => {
      const lits: Formula[] = [];
      letters.forEach((l, j) => {
        const bit = 2 ** (n - 1 - j);
        if (imp.mask & bit) lits.push(literal(l, (imp.bits & bit) !== 0));
      });
      // Order terms as a table reads: by the first letter they fix, true before false.
      const key = letters.map((_, j) => {
        const bit = 2 ** (n - 1 - j);
        return imp.mask & bit ? (imp.bits & bit ? 0 : 1) : 2;
      });
      return { lits, key };
    })
    .sort((a, b) => {
      for (let j = 0; j < n; j++) {
        const d = (a.key[j] as number) - (b.key[j] as number);
        if (d !== 0) return d;
      }
      return 0;
    });
  return chain(
    "or",
    terms.map((t) => chain("and", t.lits, true)),
    false,
  );
}

export interface TwoPlace {
  /** Output column in true-first order: rows TT, TF, FT, FF. */
  column: string;
  name: string;
  /** The usual formula in p and q. */
  formula: Formula;
  /** Other names, if any. */
  aka?: string;
}

const TWO_PLACE: [string, string, string, string?][] = [
  ["TTTT", "Tautology (verum)", "⊤"],
  ["TTTF", "Disjunction (or)", "p ∨ q"],
  ["TTFT", "Converse conditional (if)", "q → p"],
  ["TTFF", "The first letter", "p"],
  ["TFTT", "Conditional (only if)", "p → q", "material implication"],
  ["TFTF", "The second letter", "q"],
  ["TFFT", "Biconditional (if and only if)", "p ↔ q", "material equivalence"],
  ["TFFF", "Conjunction (and)", "p ∧ q"],
  ["FTTT", "Not both (nand)", "p ↑ q", "the Sheffer stroke, alternative denial"],
  ["FTTF", "Exclusive or (xor)", "p ⊕ q", "non-equivalence"],
  ["FTFT", "Not the second letter", "¬q"],
  ["FTFF", "Non-implication (but not)", "p ∧ ¬q"],
  ["FFTT", "Not the first letter", "¬p"],
  ["FFTF", "Converse non-implication", "¬p ∧ q"],
  ["FFFT", "Neither–nor (nor)", "p ↓ q", "the Peirce arrow, joint denial"],
  ["FFFF", "Contradiction (falsum)", "⊥"],
];

export const TWO_PLACE_FUNCTIONS: readonly TwoPlace[] = TWO_PLACE.map(([column, name, f, aka]) => ({
  column,
  name,
  formula: formula(f),
  aka,
}));

/** The two-place truth function with this output column (four values, in the given row order). */
export function twoPlace(outputs: readonly boolean[], order: RowOrder = "true-first"): TwoPlace | undefined {
  if (outputs.length !== 4) return undefined;
  const trueFirst = order === "true-first" ? outputs : [...outputs].reverse();
  const column = trueFirst.map((v) => (v ? "T" : "F")).join("");
  return TWO_PLACE_FUNCTIONS.find((t) => t.column === column);
}
