/**
 * Example arguments, grouped in the order of Jeffrey's chapters. The wording
 * and the examples are ours; the arrangement follows the book.
 */

export type Verdict = "valid" | "invalid" | "endless";

export interface Example {
  id: string;
  /** Chapter group, for the picker. */
  group: string;
  title: string;
  premises: string[];
  /** Blank: test whether the premises can all be true together. */
  conclusion: string;
  /** What the systematic procedure finds: closes, finishes open, or keeps growing past the step limit. */
  expect: Verdict;
}

export const GROUPS = ["Truth-functional logic", "Generality", "Multiple generality", "Identity"] as const;

export const examples: Example[] = [
  { id: "mp", group: "Truth-functional logic", title: "Modus ponens", premises: ["P → Q", "P"], conclusion: "Q", expect: "valid" },
  {
    id: "affirming",
    group: "Truth-functional logic",
    title: "Affirming the consequent",
    premises: ["P → Q", "Q"],
    conclusion: "P",
    expect: "invalid",
  },
  {
    id: "ds",
    group: "Truth-functional logic",
    title: "Disjunctive syllogism",
    premises: ["P ∨ Q", "¬P"],
    conclusion: "Q",
    expect: "valid",
  },
  {
    id: "chain",
    group: "Truth-functional logic",
    title: "A chain of conditionals",
    premises: ["P → Q", "Q → R"],
    conclusion: "P → R",
    expect: "valid",
  },
  {
    id: "cases",
    group: "Truth-functional logic",
    title: "Reasoning by cases, one case missed",
    premises: ["P ∨ Q", "P → R"],
    conclusion: "R",
    expect: "invalid",
  },
  {
    id: "peirce",
    group: "Truth-functional logic",
    title: "Peirce’s law (no premises)",
    premises: [],
    conclusion: "((P → Q) → P) → P",
    expect: "valid",
  },
  {
    id: "inconsistent",
    group: "Truth-functional logic",
    title: "A set that can’t all be true",
    premises: ["P ∨ Q", "¬P", "Q → P"],
    conclusion: "",
    expect: "valid",
  },
  { id: "instance", group: "Generality", title: "All F are G, a is F", premises: ["∀x(Fx → Gx)", "Fa"], conclusion: "Ga", expect: "valid" },
  {
    id: "barbara",
    group: "Generality",
    title: "All F are G, all G are H",
    premises: ["∀x(Fx → Gx)", "∀x(Gx → Hx)"],
    conclusion: "∀x(Fx → Hx)",
    expect: "valid",
  },
  {
    id: "some-all",
    group: "Generality",
    title: "From some to all",
    premises: ["∃x(Fx ∧ Gx)"],
    conclusion: "∀x(Fx → Gx)",
    expect: "invalid",
  },
  {
    id: "split",
    group: "Generality",
    title: "Something F and something G",
    premises: ["∃x Fx ∧ ∃x Gx"],
    conclusion: "∃x(Fx ∧ Gx)",
    expect: "invalid",
  },
  { id: "exchange", group: "Generality", title: "Nothing is F", premises: ["¬∃x Fx"], conclusion: "∀x ¬Fx", expect: "valid" },
  {
    id: "exists-all",
    group: "Multiple generality",
    title: "Someone loves everyone",
    premises: ["∃x∀y Lxy"],
    conclusion: "∀y∃x Lxy",
    expect: "valid",
  },
  {
    id: "all-exists",
    group: "Multiple generality",
    title: "Everyone loves someone",
    premises: ["∀x∃y Lxy"],
    conclusion: "∃y∀x Lxy",
    expect: "endless",
  },
  {
    id: "barber",
    group: "Multiple generality",
    title: "The barber (no premises)",
    premises: [],
    conclusion: "¬∃x∀y(Sxy ↔ ¬Syy)",
    expect: "valid",
  },
  {
    id: "transitive",
    group: "Multiple generality",
    title: "A transitive relation",
    premises: ["∀x∀y∀z((Rxy ∧ Ryz) → Rxz)", "Rab", "Rbc"],
    conclusion: "Rac",
    expect: "valid",
  },
  { id: "leibniz", group: "Identity", title: "Substituting identicals", premises: ["Fa", "a = b"], conclusion: "Fb", expect: "valid" },
  { id: "symmetry", group: "Identity", title: "Identity is symmetric", premises: ["a = b"], conclusion: "b = a", expect: "valid" },
  {
    id: "two",
    group: "Identity",
    title: "At least two things",
    premises: ["∃x∃y x ≠ y"],
    conclusion: "∀x∃y x ≠ y",
    expect: "valid",
  },
  { id: "distinct", group: "Identity", title: "Different properties, same thing?", premises: ["Fa", "Gb"], conclusion: "a = b", expect: "invalid" },
];

export const DEFAULT_EXAMPLE = "affirming";

export function example(id: string): Example | undefined {
  return examples.find((e) => e.id === id);
}
