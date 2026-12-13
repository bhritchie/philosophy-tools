import type { CodingId } from "./codings";

export interface FormulaPreset {
  id: string;
  title: string;
  formula: string;
  /** The codings it suits; all the arithmetic ones if absent. */
  codings?: CodingId[];
}

export const FORMULA_PRESETS: readonly FormulaPreset[] = [
  { id: "zero", title: "0 = 0", formula: "0 = 0" },
  { id: "successor", title: "Zero is not a successor", formula: "∀x ¬S x = 0" },
  { id: "commutes", title: "Addition commutes", formula: "∀x ∀y x + y = y + x" },
  { id: "even", title: "x is even", formula: "∃y x = y + y" },
  { id: "nn-successor", title: "Every number has a successor", formula: "¬∃x ¬∃y y = S x", codings: ["nagel-newman"] },
  { id: "p-elementary", title: "x₂(0): 0 has property x₂", formula: "x2(0)", codings: ["godel-1931"] },
  { id: "p-negation", title: "~(x₂(f0)): 1 lacks property x₂", formula: "~(x2(f0))", codings: ["godel-1931"] },
  { id: "p-general", title: "x₁Π(x₂(x₁)): everything has property x₂", formula: "x1Π(x2(x1))", codings: ["godel-1931"] },
  {
    id: "p-disjunction",
    title: "(x₂(0))∨(~(x₂(0))): excluded middle",
    formula: "(x2(0))∨(~(x2(0)))",
    codings: ["godel-1931"],
  },
];

/** Presets for a coding: Gödel’s system P has its own, Nagel and Newman’s lack ∀ and numerals above 0. */
export function presetsFor(id: CodingId): FormulaPreset[] {
  if (id === "godel-1931") return FORMULA_PRESETS.filter((p) => p.codings?.includes("godel-1931"));
  if (id === "nagel-newman") return FORMULA_PRESETS.filter((p) => p.id === "zero" || p.codings?.includes("nagel-newman"));
  return FORMULA_PRESETS.filter((p) => !p.codings);
}
