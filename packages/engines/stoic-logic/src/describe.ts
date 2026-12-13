import { type Analysis, analyse } from "./analysis";
import { type Argument, type Formula, and, atomsOf, cond, english, letter, ordinal, rename, sentence, symbolic } from "./formula";
import { type Valuation, type Validity, redundantPremisses, truthTableValidity } from "./semantics";

export type Verdict =
  /** One of the five indemonstrables. */
  | "indemonstrable"
  /** Analysed into indemonstrables by the themata. */
  | "syllogism"
  /** Valid by truth tables, but no analysis found. */
  | "valid-unanalysed"
  /** Valid by truth tables, but with a premiss that can be dropped. */
  | "redundant"
  /** A row of the truth table makes the premisses true and the conclusion false. */
  | "invalid"
  /** Too many simple assertibles to check. */
  | "unknown";

export interface Report {
  argument: Argument;
  verdict: Verdict;
  validity: Validity;
  counterexample?: Valuation;
  /** Indices of premisses that can be dropped without losing validity. */
  redundant: number[];
  analysis: Analysis;
  /** The argument written as a mode, with ordinals for simple assertibles. */
  mode: string[];
  /** The mode-argument: the first premiss in full, the rest as in the mode. */
  modeArgument: string[];
  /** In modern symbols. */
  symbols: string;
  /** The conditional whose soundness, for Chrysippus, makes the argument valid. */
  conditional: string;
  /** Simple assertibles in order of first appearance, with their ordinal and letter. */
  atoms: { name: string; ordinal: string; letter: string }[];
}

function lines(arg: Argument, show: (f: Formula) => string): string[] {
  return [...arg.premisses.map((p, i) => (i === 0 ? sentence(show(p)) : show(p))), `therefore ${show(arg.conclusion)}`];
}

/** Everything the Analyse tab shows about an argument. */
export function check(arg: Argument): Report {
  const names = atomsOf([...arg.premisses, arg.conclusion]);
  const ordinalOf = (n: string) => ordinal(names.indexOf(n));
  const letterOf = (n: string) => letter(names.indexOf(n));
  const asMode = (f: Formula) => english(rename(f, ordinalOf));
  const validity = truthTableValidity(arg);
  const redundant = validity.valid === true ? redundantPremisses(arg) : [];
  // Only a valid argument with no idle premiss can be a syllogism.
  const analysis: Analysis =
    validity.valid === false || redundant.length > 0 ? { found: false, reason: "not-found" } : analyse(arg);
  const verdict: Verdict =
    validity.valid === false
      ? "invalid"
      : analysis.found
        ? analysis.themata === 0
          ? "indemonstrable"
          : "syllogism"
        : validity.valid === undefined
          ? "unknown"
          : redundant.length > 0
            ? "redundant"
            : "valid-unanalysed";
  const mode = lines(arg, asMode);
  const [first, ...others] = arg.premisses;
  const modeArgument = first
    ? [sentence(english(first)), ...others.map((p) => `but ${asMode(p)}`), `therefore ${asMode(arg.conclusion)}`]
    : mode;
  const antecedent = arg.premisses.length === 1 ? (arg.premisses[0] as Formula) : and(...arg.premisses);
  return {
    argument: arg,
    verdict,
    validity,
    counterexample: validity.valid === false ? validity.counterexample : undefined,
    redundant,
    analysis,
    mode,
    modeArgument,
    symbols: `${arg.premisses.map((p) => symbolic(rename(p, letterOf))).join(", ")} ⊢ ${symbolic(rename(arg.conclusion, letterOf))}`,
    conditional: sentence(english(cond(antecedent, arg.conclusion))),
    atoms: names.map((name, i) => ({ name, ordinal: ordinal(i), letter: letter(i) })),
  };
}
