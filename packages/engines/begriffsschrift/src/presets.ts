import type { Profile } from "./model";

/**
 * Examples. The axioms are the nine judgements Frege takes as basic in Part II
 * of Begriffsschrift, with his proposition numbers and his letters. Bound
 * letters are typed as Latin letters and displayed in Gothic.
 */
export interface Preset {
  id: string;
  group: string;
  title: string;
  /** The formula in modern notation, as typed into the page. */
  formula: string;
  note: string;
  /** The notation the example belongs to; 1879 unless given. */
  profile?: Profile;
}

export const presets: readonly Preset[] = [
  {
    id: "bs1",
    group: "Begriffsschrift, Part II: the axioms",
    title: "Proposition 1",
    formula: "a → (b → a)",
    note: "If a holds, then a holds if b does. The first of the nine basic judgements (§14).",
  },
  {
    id: "bs2",
    group: "Begriffsschrift, Part II: the axioms",
    title: "Proposition 2",
    formula: "(c → (b → a)) → ((c → b) → (c → a))",
    note: "Distribution of the condition stroke (§15).",
  },
  {
    id: "bs8",
    group: "Begriffsschrift, Part II: the axioms",
    title: "Proposition 8",
    formula: "(d → (b → a)) → (b → (d → a))",
    note: "The order of conditions can be exchanged (§16).",
  },
  {
    id: "bs28",
    group: "Begriffsschrift, Part II: the axioms",
    title: "Proposition 28",
    formula: "(b → a) → (¬a → ¬b)",
    note: "Contraposition (§17).",
  },
  {
    id: "bs31",
    group: "Begriffsschrift, Part II: the axioms",
    title: "Proposition 31",
    formula: "¬¬a → a",
    note: "Double negation, one way (§18).",
  },
  {
    id: "bs41",
    group: "Begriffsschrift, Part II: the axioms",
    title: "Proposition 41",
    formula: "a → ¬¬a",
    note: "Double negation, the other way (§19).",
  },
  {
    id: "bs52",
    group: "Begriffsschrift, Part II: the axioms",
    title: "Proposition 52",
    formula: "c ≡ d → (f(c) → f(d))",
    note: "If c and d have the same content, whatever holds of c holds of d (§20).",
  },
  {
    id: "bs54",
    group: "Begriffsschrift, Part II: the axioms",
    title: "Proposition 54",
    formula: "c ≡ c",
    note: "Every content is identical with itself (§21).",
  },
  {
    id: "bs58",
    group: "Begriffsschrift, Part II: the axioms",
    title: "Proposition 58",
    formula: "∀a f(a) → f(c)",
    note: "What holds of everything holds of c. The Gothic letter in the concavity marks the generality (§22).",
  },
  {
    id: "mortal",
    group: "Textbook examples",
    title: "All humans are mortal",
    formula: "∀x(Hx → Mx)",
    note: "A universal affirmative: the concavity governs a condition.",
  },
  {
    id: "some-wise",
    group: "Textbook examples",
    title: "Some philosopher is wise",
    formula: "∃x(Px ∧ Wx)",
    note: "Frege has neither “some” nor “and”, so this becomes three negations around a concavity and a condition.",
  },
  {
    id: "barbara",
    group: "Textbook examples",
    title: "Barbara",
    formula: "∀x(Mx → Px) ∧ ∀x(Sx → Mx) → ∀x(Sx → Px)",
    note: "All M are P; all S are M; so all S are P.",
  },
  {
    id: "excluded-middle",
    group: "Textbook examples",
    title: "Excluded middle",
    formula: "p ∨ ¬p",
    note: "With “or” read as “if not p, then …”, excluded middle becomes ¬p → ¬p.",
  },
  {
    id: "leibniz",
    group: "Textbook examples",
    title: "Identity and second-order generality",
    formula: "a = b → ∀F(Fa → Fb)",
    note: "Frege quantifies over functions from the start; a Gothic capital marks it.",
  },
  {
    id: "gg-v",
    group: "Grundgesetze (1893)",
    title: "Basic Law V",
    formula: "({x : f(x)} = {x : g(x)}) ↔ ∀a(f(a) ↔ g(a))",
    note: "The value-range of f is the value-range of g just when f and g agree on every argument. Russell's paradox follows from it; Frege's response is in the afterword to Volume II.",
    profile: "1893",
  },
  {
    id: "gg-i",
    group: "Grundgesetze (1893)",
    title: "Basic Law I",
    formula: "a → (b → a)",
    note: "Proposition 1 of Begriffsschrift, in the lighter Grundgesetze style (§18).",
    profile: "1893",
  },
  {
    id: "gg-iia",
    group: "Grundgesetze (1893)",
    title: "Basic Law IIa",
    formula: "∀a f(a) → f(c)",
    note: "What holds of all objects holds of any (§20).",
    profile: "1893",
  },
  {
    id: "gg-contraposition",
    group: "Grundgesetze (1893)",
    title: "Contraposition as an identity",
    formula: "(p → q) ↔ (¬q → ¬p)",
    note: "In Grundgesetze a sentence names a truth-value, so “if and only if” is written with the identity sign between two bracketed sentences.",
    profile: "1893",
  },
];

export const DEFAULT_PRESET = "bs58";

export function preset(id: string): Preset | undefined {
  return presets.find((p) => p.id === id);
}
