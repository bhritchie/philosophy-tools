/** Examples for the table: single formulas, equivalences, sets and arguments. */

export interface Example {
  id: string;
  group: "Formulas" | "Equivalences" | "Sets" | "Valid arguments" | "Invalid arguments";
  title: string;
  /** The text for the table, one formula per line; a ∴ line is a conclusion. */
  text: string;
  note: string;
}

export const EXAMPLES: readonly Example[] = [
  { id: "excluded-middle", group: "Formulas", title: "Excluded middle", text: "p ∨ ¬p", note: "True in every row: a tautology." },
  { id: "non-contradiction", group: "Formulas", title: "A contradiction", text: "p ∧ ¬p", note: "False in every row." },
  { id: "conditional", group: "Formulas", title: "The conditional", text: "p → q", note: "False only when p is true and q is false." },
  {
    id: "peirce",
    group: "Formulas",
    title: "Peirce’s law",
    text: "((p → q) → p) → p",
    note: "A tautology with no negation in it; intuitionists reject it.",
  },
  {
    id: "paradox",
    group: "Formulas",
    title: "A paradox of material implication",
    text: "q → (p → q)",
    note: "A true sentence is implied by anything: a tautology that strikes many as odd for “if”.",
  },
  { id: "three-letters", group: "Formulas", title: "Three letters", text: "(p ∧ q) → r", note: "Three letters, eight rows." },
  { id: "de-morgan", group: "Equivalences", title: "De Morgan", text: "¬(p ∧ q)\n¬p ∨ ¬q", note: "The two columns agree in every row." },
  {
    id: "contraposition",
    group: "Equivalences",
    title: "Contraposition",
    text: "p → q\n¬q → ¬p\nq → p",
    note: "A conditional is equivalent to its contrapositive, not to its converse.",
  },
  { id: "material", group: "Equivalences", title: "The conditional as a disjunction", text: "p → q\n¬p ∨ q", note: "The same column." },
  {
    id: "exportation",
    group: "Equivalences",
    title: "Exportation",
    text: "(p ∧ q) → r\np → (q → r)",
    note: "Two ways of putting two conditions on one consequent.",
  },
  {
    id: "inconsistent",
    group: "Sets",
    title: "An inconsistent set",
    text: "p → q\nq → r\np\n¬r",
    note: "No row makes all four true.",
  },
  { id: "consistent", group: "Sets", title: "A consistent set", text: "p ∨ q\n¬p ∨ ¬q", note: "Two rows make both true." },
  { id: "modus-ponens", group: "Valid arguments", title: "Modus ponens", text: "p → q\np\n∴ q", note: "No row makes the premises true and the conclusion false." },
  { id: "modus-tollens", group: "Valid arguments", title: "Modus tollens", text: "p → q\n¬q\n∴ ¬p", note: "Valid." },
  { id: "disjunctive-syllogism", group: "Valid arguments", title: "Disjunctive syllogism", text: "p ∨ q\n¬p\n∴ q", note: "Valid." },
  {
    id: "hypothetical-syllogism",
    group: "Valid arguments",
    title: "Hypothetical syllogism",
    text: "p → q\nq → r\n∴ p → r",
    note: "Valid: conditionals chain.",
  },
  {
    id: "dilemma",
    group: "Valid arguments",
    title: "Constructive dilemma",
    text: "p ∨ q\np → r\nq → r\n∴ r",
    note: "Valid: either way, r.",
  },
  {
    id: "explosion",
    group: "Valid arguments",
    title: "Explosion",
    text: "p\n¬p\n∴ q",
    note: "Valid, because no row makes the premises true at all.",
  },
  {
    id: "affirming-consequent",
    group: "Invalid arguments",
    title: "Affirming the consequent",
    text: "p → q\nq\n∴ p",
    note: "Invalid: the row with p false and q true is a counterexample.",
  },
  {
    id: "denying-antecedent",
    group: "Invalid arguments",
    title: "Denying the antecedent",
    text: "p → q\n¬p\n∴ ¬q",
    note: "Invalid: the same row is a counterexample.",
  },
  {
    id: "sequent",
    group: "Invalid arguments",
    title: "Written as a sequent",
    text: "p ∨ q, p ⊨ ¬q",
    note: "Affirming a disjunct: invalid when “or” is inclusive.",
  },
];

export const DEFAULT_EXAMPLE = "modus-ponens";

export function example(id: string): Example | undefined {
  return EXAMPLES.find((e) => e.id === id);
}
