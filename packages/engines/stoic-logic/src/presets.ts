export interface Preset {
  id: string;
  title: string;
  /** The argument as typed: premisses on lines, the conclusion after “therefore”. */
  text: string;
  /** A sentence on what the example shows. */
  note: string;
}

export const PRESETS: readonly Preset[] = [
  {
    id: "first",
    title: "First indemonstrable",
    text: "If it is day, it is light\nit is day\ntherefore it is light",
    note: "From a conditional and its antecedent, the consequent.",
  },
  {
    id: "second",
    title: "Second indemonstrable",
    text: "If it is day, it is light\nnot: it is light\ntherefore not: it is day",
    note: "From a conditional and the contradictory of its consequent, the contradictory of its antecedent.",
  },
  {
    id: "third",
    title: "Third indemonstrable",
    text: "Not both Plato is dead and Plato is alive\nPlato is dead\ntherefore not: Plato is alive",
    note: "From a negated conjunction and one conjunct, the contradictory of the other.",
  },
  {
    id: "fourth",
    title: "Fourth indemonstrable",
    text: "Either it is day or it is night\nit is day\ntherefore not: it is night",
    note: "From a disjunction and one disjunct, the contradictory of the other.",
  },
  {
    id: "fifth",
    title: "Fifth indemonstrable",
    text: "Either it is day or it is night\nnot: it is night\ntherefore it is day",
    note: "From a disjunction and the contradictory of one disjunct, the other.",
  },
  {
    id: "negated-antecedent",
    title: "A second indemonstrable with a negative antecedent",
    text: "If not: it is day, it is night\nnot: it is night\ntherefore it is day",
    note: "The contradictory of “not: it is day” is “it is day”, so this is still a second indemonstrable.",
  },
  {
    id: "duplicated",
    title: "A conditional used twice",
    text: "If it is day, then if it is day, it is light\nit is day\ntherefore it is light",
    note: "Two first indemonstrables, joined by a thema that uses a premiss twice (the second, as reconstructed).",
  },
  {
    id: "chain",
    title: "A chain of conditionals",
    text: "If the first, the second\nif the second, the third\nthe first\ntherefore the third",
    note: "Two first indemonstrables, joined by the third thema.",
  },
  {
    id: "second-third",
    title: "A second, then a third",
    text: "If both the first and the second, the third\nnot the third\nthe first\ntherefore not the second",
    note: "A second indemonstrable gives “not both the first and the second”; a third finishes the job.",
  },
  {
    id: "dog",
    title: "Chrysippus’ dog",
    text: "Either the animal went this way or it went that way or it went the other way\nnot: the animal went this way\nnot: it went that way\ntherefore it went the other way",
    note: "Sextus reports that Chrysippus credited a dog at a three-way fork with reasoning by the fifth indemonstrable. With three disjuncts it takes two.",
  },
  {
    id: "first-thema",
    title: "By the first thema",
    text: "If the first, the second\nif the first, not the second\ntherefore not the first",
    note: "A Stoic example: a conditional and its contrary together refute the antecedent.",
  },
  {
    id: "one-premiss",
    title: "One premiss",
    text: "It is day and it is light\ntherefore it is light",
    note: "Valid by truth tables, but not a syllogism: Chrysippus required at least two premisses. Antipater is said to have allowed one.",
  },
  {
    id: "redundant",
    title: "A redundant premiss",
    text: "If it is day, it is light\nit is day\nvirtue benefits\ntherefore it is light",
    note: "The Stoics counted an argument with an idle premiss as not valid (Sextus’ example of redundancy).",
  },
  {
    id: "affirming",
    title: "Affirming the consequent",
    text: "If it is day, it is light\nit is light\ntherefore it is day",
    note: "Not valid: it can be light without being day (by lamplight, say).",
  },
  {
    id: "symbols",
    title: "In modern symbols",
    text: "p → q, ¬q ⊢ ¬p",
    note: "The second indemonstrable again. Use ¬ ∧ ⊻ → (or ~ & ->), with ⊻ for the Stoic, exclusive “or”.",
  },
];
