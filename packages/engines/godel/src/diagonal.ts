/**
 * The diagonal lemma, step by step, for a property P(x).
 *
 *   1. P and its number p.
 *   2. Warm-up: P(p̄), the property applied to its own number, numbered diag(p).
 *   3. B(x) = P(d(x)), numbered b.
 *   4. D = B(b̄) = P(d(b̄)).
 *   5. diag(b), worked out from b alone, is D’s number: d(b̄) names D, so D says
 *      that its own number has property P.
 */
import { type Formula, evaluate, freeVariables, parseFormula, sameFormula, showFormula, substitute } from "./arithmetic";
import type { Coding } from "./codings";
import { diag, encodeFormulaTree } from "./numbering";

export interface Stage {
  formula: Formula;
  text: string;
  number: bigint;
}

export type Walkthrough =
  | {
      ok: true;
      property: Stage;
      /** P(p̄). */
      selfApplied: Stage;
      /** B(x) = P(d(x)). */
      b: Stage;
      /** D = P(d(b̄)). */
      d: Stage;
      /** diag(b), computed from b alone. */
      diagOfB: bigint;
      /** Whether D is true, when the tool can tell. */
      truth?: boolean;
      /** Which preset, if the property is one. */
      preset?: PropertyPreset;
    }
  | { ok: false; error: string; column?: number };

export interface PropertyPreset {
  id: string;
  /** The property in words: “x is even”. */
  title: string;
  formula: string;
  holds?: (n: bigint) => boolean;
}

export const PROPERTY_PRESETS: readonly PropertyPreset[] = [
  { id: "any", title: "x has property P (any property)", formula: "P(x)" },
  { id: "even", title: "x is even", formula: "∃y x = y + y", holds: (n) => n % 2n === 0n },
  { id: "odd", title: "x is odd", formula: "∃y x = S(y + y)", holds: (n) => n % 2n === 1n },
  { id: "big", title: "x is more than 1000", formula: "∃y x = 1001 + y", holds: (n) => n > 1000n },
  { id: "zero", title: "x is zero", formula: "x = 0" },
  { id: "nonzero", title: "x is not zero", formula: "¬x = 0" },
];

function stage(f: Formula, coding: Coding): Stage | string {
  const e = encodeFormulaTree(f, coding);
  return e.ok ? { formula: f, text: showFormula(f), number: e.number } : e.error;
}

export function walkthrough(text: string, coding: Coding): Walkthrough {
  if (!coding.diagonal) return { ok: false, error: `The walkthrough needs the symbol d and decimal numerals, which ${coding.name} does not have.` };
  const parsed = parseFormula(text);
  if (!parsed.ok) return { ok: false, error: parsed.error, column: parsed.column };
  const property = parsed.value;
  const free = [...freeVariables(property)];
  if (!free.includes("x") || free.length !== 1)
    return {
      ok: false,
      error:
        free.length === 0
          ? "The property needs x free, so that it can say something about a number x."
          : `The property should have x free and no other free variable; this one has ${free.join(", ")} free.`,
    };
  const p = stage(property, coding);
  if (typeof p === "string") return { ok: false, error: p };
  const self = stage(substitute(property, "x", { k: "num", n: p.number }), coding);
  const b = stage(substitute(property, "x", { k: "d", t: { k: "var", name: "x" } }), coding);
  if (typeof self === "string" || typeof b === "string") return { ok: false, error: "This property cannot be coded." };
  const d = stage(substitute(b.formula, "x", { k: "num", n: b.number }), coding);
  if (typeof d === "string") return { ok: false, error: d };
  const diagOfB = diag(b.number, coding);
  const preset = PROPERTY_PRESETS.find((pr) => {
    const f = parseFormula(pr.formula);
    return f.ok && sameFormula(f.value, property);
  });
  // D is P(d(b̄)), and d(b̄) denotes diag(b): so D is true just when diag(b) has the property.
  const truth = preset?.holds ? preset.holds(diagOfB) : evaluate(d.formula, (n) => diag(n, coding));
  return {
    ok: true,
    property: p,
    selfApplied: self,
    b,
    d,
    diagOfB,
    ...(truth === undefined ? {} : { truth }),
    ...(preset ? { preset } : {}),
  };
}
