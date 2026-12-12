/**
 * Short proofs in a small Hilbert system, checked line by line, and numbered.
 *
 * Axiom schemas: A1 (A → (B → A)); A2 ((A → (B → C)) → ((A → B) → (A → C)));
 * A3 ((¬A → ¬B) → (B → A)); Refl t = t. Rule: modus ponens.
 */
import { type Formula, parseFormula, sameFormula, showFormula, termTokens } from "./arithmetic";
import type { Coding } from "./codings";
import { type Encoded, encodeFormulaTree, log10 } from "./numbering";
import { prime } from "./primes";

export type Rule = "A1" | "A2" | "A3" | "Refl" | "MP";

export const RULES: Record<Rule, string> = {
  A1: "Axiom 1: A → (B → A)",
  A2: "Axiom 2: (A → (B → C)) → ((A → B) → (A → C))",
  A3: "Axiom 3: (¬A → ¬B) → (B → A)",
  Refl: "Reflexivity: t = t",
  MP: "Modus ponens",
};

export interface Justification {
  rule: Rule;
  /** For modus ponens, the line numbers (from 1) of A and of A → B. */
  from?: [number, number];
}

export interface ProofLine {
  input: string;
  formula?: Formula;
  text?: string;
  error?: string;
  justification?: Justification;
  encoded?: Encoded;
}

export interface CheckedProof {
  lines: ProofLine[];
  /** Every line parses and is justified. */
  valid: boolean;
}

function same(a: Formula, b: Formula): boolean {
  return sameFormula(a, b);
}

function imp(f: Formula): [Formula, Formula] | undefined {
  return f.k === "→" ? [f.l, f.r] : undefined;
}

export function axiom(f: Formula): Rule | undefined {
  if (f.k === "=" && termTokens(f.l).join(" ") === termTokens(f.r).join(" ")) return "Refl";
  const top = imp(f);
  if (!top) return undefined;
  const [left, right] = top;
  // A1: A → (B → A)
  const r1 = imp(right);
  if (r1 && same(r1[1], left)) return "A1";
  // A2: (A → (B → C)) → ((A → B) → (A → C))
  const l2 = imp(left);
  const l2r = l2 && imp(l2[1]);
  const r2 = imp(right);
  const r2l = r2 && imp(r2[0]);
  const r2r = r2 && imp(r2[1]);
  if (l2 && l2r && r2l && r2r) {
    const [a, b, c] = [l2[0], l2r[0], l2r[1]];
    if (same(r2l[0], a) && same(r2l[1], b) && same(r2r[0], a) && same(r2r[1], c)) return "A2";
  }
  // A3: (¬A → ¬B) → (B → A)
  if (l2 && l2[0].k === "¬" && l2[1].k === "¬" && r1 && same(r1[0], l2[1].f) && same(r1[1], l2[0].f)) return "A3";
  return undefined;
}

export function checkProof(inputs: readonly string[], coding?: Coding): CheckedProof {
  const lines: ProofLine[] = [];
  for (const input of inputs) {
    const parsed = parseFormula(input);
    if (!parsed.ok) {
      lines.push({ input, error: `Column ${parsed.column}: ${parsed.error}` });
      continue;
    }
    const f = parsed.value;
    const line: ProofLine = { input, formula: f, text: showFormula(f) };
    if (coding) line.encoded = encodeFormulaTree(f, coding);
    const ax = axiom(f);
    if (ax) line.justification = { rule: ax };
    else {
      search: for (let j = 0; j < lines.length; j++) {
        const cond = lines[j]?.formula;
        const c = cond && imp(cond);
        if (!c || !same(c[1], f)) continue;
        for (let i = 0; i < lines.length; i++) {
          const prem = lines[i]?.formula;
          if (prem && same(prem, c[0])) {
            line.justification = { rule: "MP", from: [i + 1, j + 1] };
            break search;
          }
        }
      }
      if (!line.justification) line.error = "Not an axiom, and it does not follow from earlier lines by modus ponens.";
    }
    lines.push(line);
  }
  return { lines, valid: lines.length > 0 && lines.every((l) => l.justification) };
}

export type ProofNumber =
  | { kind: "exact"; number: bigint }
  /** Prime powers: 2^n₁ × 3^n₂ × …, too large to build. log10Digits is log10 of its digit count. */
  | { kind: "structure"; exponents: { prime: number; exponent: bigint }[]; log10Digits: number }
  | { kind: "none"; error: string };

/** The number of a whole proof: for prime powers 2^(line 1) × 3^(line 2) × …; for two-digit codes, the lines joined by 00. */
export function proofNumber(proof: CheckedProof, coding: Coding): ProofNumber {
  const numbers: bigint[] = [];
  for (const [i, line] of proof.lines.entries()) {
    if (!line.encoded) return { kind: "none", error: `Line ${i + 1} is not a formula.` };
    if (!line.encoded.ok) return { kind: "none", error: `Line ${i + 1}: ${line.encoded.error}` };
    numbers.push(line.encoded.number);
  }
  if (numbers.length === 0) return { kind: "none", error: "The proof has no lines." };
  if (coding.packing === "two-digit") return { kind: "exact", number: BigInt(numbers.map(String).join("00")) };
  // Digits of ∏ p_i^n_i ≈ Σ n_i log10 p_i. Sum in log space.
  const logs = numbers.map((n, i) => log10(n) + Math.log10(Math.log10(prime(i))));
  const max = Math.max(...logs);
  const log10Digits = max + Math.log10(logs.reduce((s, l) => s + 10 ** (l - max), 0));
  return { kind: "structure", exponents: numbers.map((n, i) => ({ prime: prime(i), exponent: n })), log10Digits };
}

export interface ProofPreset {
  id: string;
  title: string;
  lines: string[];
}

export const PROOF_PRESETS: readonly ProofPreset[] = [
  {
    id: "identity",
    title: "If 0 = 0 then 0 = 0 (five lines)",
    lines: [
      "0 = 0 → ((0 = 0 → 0 = 0) → 0 = 0)",
      "(0 = 0 → ((0 = 0 → 0 = 0) → 0 = 0)) → ((0 = 0 → (0 = 0 → 0 = 0)) → (0 = 0 → 0 = 0))",
      "(0 = 0 → (0 = 0 → 0 = 0)) → (0 = 0 → 0 = 0)",
      "0 = 0 → (0 = 0 → 0 = 0)",
      "0 = 0 → 0 = 0",
    ],
  },
  {
    id: "weakening",
    title: "From S0 = S0 to 0 = 0 → S0 = S0 (three lines)",
    lines: ["S0 = S0", "S0 = S0 → (0 = 0 → S0 = S0)", "0 = 0 → S0 = S0"],
  },
  {
    id: "one-line",
    title: "A one-line proof: 0 = 0",
    lines: ["0 = 0"],
  },
];
