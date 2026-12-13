import { type Argument, type Formula, atomsOf } from "./formula";

export type Valuation = Record<string, boolean>;

/**
 * Truth value under a valuation. Conditionals are read as Philo read them
 * (false only with a true antecedent and a false consequent) and the Stoic
 * disjunction as “exactly one disjunct true”. Both are simplifications: the
 * Stoics’ own conditional and disjunction were not truth-functional.
 */
export function evaluate(f: Formula, v: Valuation): boolean {
  switch (f.kind) {
    case "atom":
      return v[f.name] ?? false;
    case "not":
      return !evaluate(f.arg, v);
    case "and":
      return f.args.every((a) => evaluate(a, v));
    case "or":
      return f.args.filter((a) => evaluate(a, v)).length === 1;
    case "ior":
      return f.args.some((a) => evaluate(a, v));
    case "if":
      return !evaluate(f.ante, v) || evaluate(f.cons, v);
  }
}

/** The most atoms a truth table will try (2^12 rows). */
export const MAX_ATOMS = 12;

export type Validity =
  | { valid: true }
  | { valid: false; counterexample: Valuation }
  | { valid: undefined; reason: string };

/** Truth-table validity: no row makes every premiss true and the conclusion false. */
export function truthTableValidity(arg: Argument): Validity {
  const atoms = atomsOf([...arg.premisses, arg.conclusion]);
  if (atoms.length > MAX_ATOMS) return { valid: undefined, reason: `More than ${MAX_ATOMS} simple assertibles.` };
  const rows = 1 << atoms.length;
  for (let r = 0; r < rows; r++) {
    const v: Valuation = {};
    // Row 0 is all true, as in the usual table layout.
    atoms.forEach((a, i) => (v[a] = ((r >> (atoms.length - 1 - i)) & 1) === 0));
    if (arg.premisses.every((p) => evaluate(p, v)) && !evaluate(arg.conclusion, v)) {
      return { valid: false, counterexample: v };
    }
  }
  return { valid: true };
}

/**
 * Premisses that can be dropped with the argument staying valid. The Stoics
 * counted an argument with a redundant premiss as not valid.
 */
export function redundantPremisses(arg: Argument): number[] {
  if (arg.premisses.length < 2) return [];
  return arg.premisses
    .map((_, i) => i)
    .filter((i) => truthTableValidity({ premisses: arg.premisses.filter((_, j) => j !== i), conclusion: arg.conclusion }).valid === true);
}
