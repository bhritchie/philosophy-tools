import { type Formula, contradictory, opposes, same } from "./formula";

export type IndemonstrableNumber = 1 | 2 | 3 | 4 | 5;

export interface Indemonstrable {
  number: IndemonstrableNumber;
  name: string;
  /** The mode, as the Stoics wrote it with ordinals. */
  mode: string;
  /** The same in modern symbols. */
  symbols: string;
  /** What it does, in words (after Sextus and Diogenes Laertius). */
  rule: string;
  /** A concrete example in the Stoic manner. */
  example: string[];
}

export const INDEMONSTRABLES: readonly Indemonstrable[] = [
  {
    number: 1,
    name: "First indemonstrable",
    mode: "If the first, the second; the first; therefore the second.",
    symbols: "p → q, p ⊢ q",
    rule: "From a conditional and its antecedent, the consequent.",
    example: ["If it is day, it is light", "it is day", "therefore it is light"],
  },
  {
    number: 2,
    name: "Second indemonstrable",
    mode: "If the first, the second; not the second; therefore not the first.",
    symbols: "p → q, ¬q ⊢ ¬p",
    rule: "From a conditional and the contradictory of its consequent, the contradictory of its antecedent.",
    example: ["If it is day, it is light", "not: it is light", "therefore not: it is day"],
  },
  {
    number: 3,
    name: "Third indemonstrable",
    mode: "Not both the first and the second; the first; therefore not the second.",
    symbols: "¬(p ∧ q), p ⊢ ¬q",
    rule: "From a negated conjunction and one conjunct, the contradictory of the other.",
    example: ["Not both Plato is dead and Plato is alive", "Plato is dead", "therefore not: Plato is alive"],
  },
  {
    number: 4,
    name: "Fourth indemonstrable",
    mode: "Either the first or the second; the first; therefore not the second.",
    symbols: "p ⊻ q, p ⊢ ¬q",
    rule: "From a disjunction and one disjunct, the contradictory of the other.",
    example: ["Either it is day or it is night", "it is day", "therefore not: it is night"],
  },
  {
    number: 5,
    name: "Fifth indemonstrable",
    mode: "Either the first or the second; not the first; therefore the second.",
    symbols: "p ⊻ q, ¬p ⊢ q",
    rule: "From a disjunction and the contradictory of one disjunct, the other.",
    example: ["Either it is day or it is night", "not: it is night", "therefore it is day"],
  },
];

export interface IndemonstrableMatch {
  number: IndemonstrableNumber;
  /** Index (in the two premisses given) of the leading, compound premiss. */
  leading: 0 | 1;
  /**
   * True when the match uses this tool’s extension to three or more
   * conjuncts or disjuncts, or to a conjunct other than the first.
   */
  extended: boolean;
}

/** The rest of a list once item i is removed, as one formula. */
function rest(kind: "and" | "or", args: Formula[], i: number): Formula {
  const others = args.filter((_, j) => j !== i);
  return others.length === 1 ? (others[0] as Formula) : { kind, args: others };
}

function matchLeading(lead: Formula, co: Formula, c: Formula): { number: IndemonstrableNumber; extended: boolean } | undefined {
  if (lead.kind === "if") {
    if (same(co, lead.ante) && same(c, lead.cons)) return { number: 1, extended: false };
    if (opposes(co, lead.cons) && opposes(c, lead.ante)) return { number: 2, extended: false };
  }
  if (lead.kind === "not" && lead.arg.kind === "and") {
    const xs = lead.arg.args;
    for (let i = 0; i < xs.length; i++) {
      if (!same(co, xs[i] as Formula)) continue;
      const other = rest("and", xs, i);
      if (opposes(c, other)) return { number: 3, extended: xs.length > 2 || i > 0 };
    }
  }
  if (lead.kind === "or") {
    const xs = lead.args;
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i] as Formula;
      if (same(co, x) && xs.some((y, j) => j !== i && opposes(c, y))) return { number: 4, extended: xs.length > 2 };
      if (opposes(co, x) && same(c, rest("or", xs, i))) return { number: 5, extended: xs.length > 2 };
    }
  }
  return undefined;
}

/**
 * Whether two premisses and a conclusion make an indemonstrable. Either
 * premiss may come first. “Not the first” is matched by any contradictory of
 * the first, so “not: not: p” and p both count as the contradictory of “not: p”.
 */
export function matchIndemonstrable(premisses: readonly Formula[], conclusion: Formula): IndemonstrableMatch | undefined {
  if (premisses.length !== 2) return undefined;
  const [a, b] = premisses as [Formula, Formula];
  const first = matchLeading(a, b, conclusion);
  if (first) return { ...first, leading: 0 };
  const second = matchLeading(b, a, conclusion);
  if (second) return { ...second, leading: 1 };
  return undefined;
}

export { contradictory };
