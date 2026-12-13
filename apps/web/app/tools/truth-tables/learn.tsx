import type { ReactNode } from "react";
import { formula } from "@philosophy-tools/engine-truth-tables";
import { Button } from "@philosophy-tools/ui";
import { DefinitionTable, F } from "./parts";
import type { Layout } from "./share";

export type TryIt =
  | { view: "table"; text: string; layout?: Layout }
  | { view: "find"; letters: number; outputs: string };

interface Lesson {
  id: string;
  title: string;
  body: ReactNode;
  tries: { label: string; go: TryIt }[];
}

const LESSONS: Lesson[] = [
  {
    id: "connectives",
    title: "Truth values and connectives",
    body: (
      <>
        <p>
          In sentential logic every sentence is either true or false, and a sentence letter such as <F>p</F> stands for
          any sentence at all. The connectives build longer formulas whose truth value depends only on the values of
          their parts. That is what makes them <b>truth-functional</b>, and what lets a small table define each one.
        </p>
        <p>
          Negation flips the value. A conjunction is true when both parts are; a disjunction when at least one is (the
          inclusive “or”); a biconditional when the two parts agree. The conditional is the odd one, and gets its own
          lesson below.
        </p>
        <div className="flex flex-wrap items-start gap-4">
          <DefinitionTable formulas={[formula("¬p")]} caption="Negation" />
          <DefinitionTable
            formulas={[formula("p ∧ q"), formula("p ∨ q"), formula("p → q"), formula("p ↔ q")]}
            caption="The two-place connectives"
          />
        </div>
        <p>
          You can type the symbols, or their ASCII stand-ins: <F>~</F> or <F>-</F> for not, <F>&amp;</F> for and,{" "}
          <F>v</F> or <F>|</F> for or, <F>-&gt;</F> for if, <F>&lt;-&gt;</F> for if and only if. The older textbook
          symbols <F>·</F>, <F>⊃</F> and <F>≡</F> work too.
        </p>
      </>
    ),
    tries: [{ label: "all four in one table", go: { view: "table", text: "p ∧ q\np ∨ q\np → q\np ↔ q", layout: "formulas" } }],
  },
  {
    id: "building",
    title: "Building a table",
    body: (
      <>
        <p>
          A truth table has one row for each way of assigning values to the sentence letters: with <i>n</i> letters,
          2<sup>n</sup> rows. Two letters give 4 rows, three give 8, and ten give 1,024, which is why tables are a
          method for small problems. By convention the first letter changes slowest, and rows start with everything
          true.
        </p>
        <p>
          To fill in a row, work from the inside out: the values of the letters fix the values of the smallest
          subformulas, and those fix the next. The value under the <b>main connective</b>, the one applied last, is the
          value of the whole formula. The tool writes each value under its connective, the way it is done on paper, and
          underlines the main connective. You can also show a column for each subformula, built up step by step.
        </p>
      </>
    ),
    tries: [
      { label: "values under each connective", go: { view: "table", text: "(p ∧ q) → r", layout: "under" } },
      { label: "a column per subformula", go: { view: "table", text: "(p ∧ q) → r", layout: "subformulas" } },
    ],
  },
  {
    id: "conditional",
    title: "The material conditional",
    body: (
      <>
        <p>
          <F>p → q</F> is false in just one row: when <F>p</F> is true and <F>q</F> is false. In every other row it is
          true, including both rows where <F>p</F> is false. This is the <b>material</b> conditional, and it is the only
          truth function that fits two things we want from “if”: “if <F>p</F> then <F>q</F>” should be false when{" "}
          <F>p</F> is true and <F>q</F> false, and modus ponens should be valid.
        </p>
        <p>
          The price is the <b>paradoxes of material implication</b>. A true sentence is implied by any sentence, and a
          false sentence implies every sentence, so “if the moon is cheese, then 2 + 2 = 4” comes out true. Whether
          English “if” is the material conditional is a long-running debate (Grice defended it; Stalnaker and Lewis
          gave alternatives).
        </p>
      </>
    ),
    tries: [
      { label: "a true consequent", go: { view: "table", text: "q → (p → q)" } },
      { label: "a false antecedent", go: { view: "table", text: "¬p → (p → q)" } },
    ],
  },
  {
    id: "tautologies",
    title: "Tautologies, contradictions, contingencies",
    body: (
      <>
        <p>
          A formula true in every row is a <b>tautology</b>: true whatever the facts, in virtue of its form alone. One
          false in every row is a <b>contradiction</b>. Anything else is <b>contingent</b>: some rows make it true and
          some false.
        </p>
        <p>
          <F>p ∨ ¬p</F>, the law of excluded middle, is a tautology. So is Peirce’s law, <F>((p → q) → p) → p</F>, which
          contains no negation at all; it is not provable in intuitionistic logic, which shows that truth tables build
          in classical assumptions.
        </p>
      </>
    ),
    tries: [
      { label: "excluded middle", go: { view: "table", text: "p ∨ ¬p" } },
      { label: "Peirce’s law", go: { view: "table", text: "((p → q) → p) → p" } },
      { label: "a contradiction", go: { view: "table", text: "p ∧ ¬p" } },
    ],
  },
  {
    id: "equivalence",
    title: "Equivalence and consistency",
    body: (
      <>
        <p>
          Two formulas are <b>equivalent</b> when they have the same value in every row: their columns match. De
          Morgan’s laws say <F>¬(p ∧ q)</F> is equivalent to <F>¬p ∨ ¬q</F>. A conditional is equivalent to its
          contrapositive, <F>¬q → ¬p</F>, but not to its converse, <F>q → p</F>.
        </p>
        <p>
          A set of formulas is <b>consistent</b> when at least one row makes all of them true. Put the formulas on
          separate lines and the tool marks the rows, if any, where they are all true.
        </p>
      </>
    ),
    tries: [
      { label: "De Morgan", go: { view: "table", text: "¬(p ∧ q)\n¬p ∨ ¬q", layout: "formulas" } },
      { label: "contrapositive and converse", go: { view: "table", text: "p → q\n¬q → ¬p\nq → p", layout: "formulas" } },
      { label: "an inconsistent set", go: { view: "table", text: "p → q\nq → r\np\n¬r", layout: "formulas" } },
    ],
  },
  {
    id: "validity",
    title: "Validity and counterexamples",
    body: (
      <>
        <p>
          An argument is <b>valid</b> when no row makes every premise true and the conclusion false. Such a row would
          be a <b>counterexample</b>: a way things could be in which the premises hold and the conclusion fails. So a
          truth table settles validity by checking every row.
        </p>
        <p>
          Write the premises one per line and the conclusion on a last line starting with <F>∴</F> (or the word
          “therefore”), or on one line as a sequent: <F>p → q, p ⊨ q</F>. Modus ponens is valid. Affirming the
          consequent is not: the row with <F>p</F> false and <F>q</F> true is a counterexample. Explosion, from{" "}
          <F>p</F> and <F>¬p</F> to anything, is valid for a dull reason: no row makes its premises true.
        </p>
      </>
    ),
    tries: [
      { label: "modus ponens", go: { view: "table", text: "p → q\np\n∴ q" } },
      { label: "affirming the consequent", go: { view: "table", text: "p → q\nq\n∴ p" } },
      { label: "explosion", go: { view: "table", text: "p\n¬p\n∴ q" } },
    ],
  },
  {
    id: "completeness",
    title: "From a table to a formula",
    body: (
      <>
        <p>
          Every truth table has a formula. Take each row where the output is true and write the conjunction that
          describes it (<F>p ∧ ¬q</F> for the row where <F>p</F> is true and <F>q</F> false); then join those
          conjunctions with <F>∨</F>. The result, the <b>disjunctive normal form</b>, is true in exactly those rows.
          Doing the same with the false rows gives the <b>conjunctive normal form</b>.
        </p>
        <p>
          So <F>¬</F>, <F>∧</F> and <F>∨</F> can express every truth function: they are <b>expressively complete</b>.
          Since <F>p ∨ q</F> is equivalent to <F>¬(¬p ∧ ¬q)</F>, <F>¬</F> and <F>∧</F> alone suffice. A single
          connective can do it too: “not both” (<F>↑</F>) or “neither–nor” (<F>↓</F>). Peirce knew this in 1880, in a
          manuscript unpublished in his lifetime; Henry Sheffer published it in 1913, using neither–nor, and
          Whitehead and Russell took up “not both” as the <b>Sheffer stroke</b>.
        </p>
      </>
    ),
    tries: [
      { label: "find a formula for exclusive or", go: { view: "find", letters: 2, outputs: "FTTF" } },
      { label: "the stroke alone", go: { view: "table", text: "¬p\np ↑ p\np ∧ q\n(p ↑ q) ↑ (p ↑ q)", layout: "formulas" } },
    ],
  },
  {
    id: "history",
    title: "Where truth tables come from",
    body: (
      <>
        <p>
          Wittgenstein’s <i>Tractatus Logico-Philosophicus</i> (finished 1918, published 1921) made truth tables
          familiar, and Emil Post used them independently in 1921 to prove that the propositional calculus of{" "}
          <i>Principia Mathematica</i> is complete. There are earlier traces: Peirce drew truth-value matrices in the
          1880s and 1890s, and a table for negation appears in notes of Russell’s lectures from 1912. Frege’s
          explanation of the conditional in <i>Begriffsschrift</i> (1879) already goes case by case through the four
          combinations of truth values.
        </p>
        <p className="font-sans text-sm text-muted-foreground">
          Further reading:{" "}
          <a className="prose-link" href="https://forallx.openlogicproject.org/">
            <i>forall x: Calgary</i>
          </a>{" "}
          (P. D. Magnus, Tim Button and others; a free textbook that sets out truth tables the same way, values under
          each connective); Stewart Shapiro and Teresa Kouri Kissel’s{" "}
          <a className="prose-link" href="https://plato.stanford.edu/entries/logic-classical/">
            Stanford Encyclopedia entry on classical logic
          </a>
          ; Irving Anellis,{" "}
          <a className="prose-link" href="https://arxiv.org/abs/1108.2429">
            “Peirce’s truth-functional analysis and the origin of the truth table”
          </a>{" "}
          (2012); the Internet Encyclopedia of Philosophy on{" "}
          <a className="prose-link" href="https://iep.utm.edu/sheffers/">
            the Sheffer stroke
          </a>
          .
        </p>
      </>
    ),
    tries: [],
  },
];

export function Learn({ onTry }: { onTry: (t: TryIt) => void }) {
  return (
    <div className="max-w-prose space-y-10">
      {LESSONS.map((lesson, i) => (
        <section key={lesson.id} aria-labelledby={`tt-learn-${lesson.id}`} className="space-y-3">
          <h2 id={`tt-learn-${lesson.id}`} className="small-caps-title">
            {i + 1}. {lesson.title}
          </h2>
          <div className="space-y-3">{lesson.body}</div>
          {lesson.tries.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {lesson.tries.map((t) => (
                <Button key={t.label} variant="outline" onClick={() => onTry(t.go)}>
                  Try it: {t.label}
                </Button>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
