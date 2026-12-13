import type { ReactNode } from "react";
import { INDEMONSTRABLES } from "@philosophy-tools/engine-stoic-logic";
import { Button } from "@philosophy-tools/ui";

export type TryIt = { view: "analyse"; preset: string } | { view: "conditionals"; history: string };

interface Lesson {
  id: string;
  title: string;
  body: ReactNode;
  tries: { label: string; go: TryIt }[];
}

function F({ children }: { children: ReactNode }) {
  return <span className="rounded bg-muted px-1 py-px font-serif">{children}</span>;
}

const LESSONS: Lesson[] = [
  {
    id: "who",
    title: "A logic of propositions",
    body: (
      <>
        <p>
          Aristotle’s syllogistic is a logic of terms: “every A is B”, “some B is C”. The Stoics built a different
          logic, of whole propositions joined by “if”, “and”, “or” and “not”. Its chief architect was Chrysippus of
          Soli (about 280 to 206 BCE), the third head of the Stoa, of whom it was said that if the gods had a logic it
          would be his. Almost all of his many books are lost; we know his logic from later reports, chiefly in Sextus
          Empiricus, Diogenes Laertius and Galen.
        </p>
        <p>
          The Stoics’ unit is the <i>assertible</i> (<i>axiōma</i>): what is said by a complete declarative sentence,
          true or false at the time it is said. “It is day” is a simple assertible, true by day and false by night.
        </p>
      </>
    ),
    tries: [],
  },
  {
    id: "connectives",
    title: "Joining assertibles",
    body: (
      <>
        <p>Non-simple assertibles are built from simple ones with connectives:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            The <b>conditional</b>: <F>if it is day, it is light</F>. When it is true was disputed (see the last
            lesson).
          </li>
          <li>
            The <b>conjunction</b>: <F>both it is day and it is light</F>, true when every conjunct is.
          </li>
          <li>
            The <b>disjunction</b>: <F>either it is day or it is night</F>. Stoic disjunction is exclusive: true when
            exactly one disjunct is (strictly, when necessarily exactly one is). An inclusive “quasi-disjunction”
            came later. This tool writes the Stoic “or” as ⊻ and the inclusive one as ∨.
          </li>
          <li>
            The <b>negation</b>: <F>not: it is day</F>. The Stoics insisted that “not” go in front of the whole
            assertible, so that its scope is plain. “It is not day” is, for them, an affirmation with a negative
            predicate.
          </li>
        </ul>
        <p>
          A negation and what it negates are <i>contradictories</i>. So the contradictory of <F>it is day</F> is{" "}
          <F>not: it is day</F>, and the contradictory of <F>not: it is day</F> is <F>it is day</F>.
        </p>
      </>
    ),
    tries: [],
  },
  {
    id: "modes",
    title: "Arguments and modes",
    body: (
      <>
        <p>
          An argument is a set of premisses and a conclusion. Its form, or <i>mode</i> (<i>tropos</i>), the Stoics
          wrote with ordinal numbers where we write letters: <F>If the first, the second; the first; therefore the
          second.</F> A half-way form, the <i>mode-argument</i>, gives the first premiss in full and abbreviates the
          rest: <F>If Plato is alive, Plato breathes; but the first; therefore the second.</F>
        </p>
        <p>
          The Analyse tab shows every argument you type in all three ways, and in modern symbols.
        </p>
      </>
    ),
    tries: [{ label: "an argument and its mode", go: { view: "analyse", preset: "first" } }],
  },
  {
    id: "indemonstrables",
    title: "The five indemonstrables",
    body: (
      <>
        <p>
          Chrysippus singled out five forms of argument as basic: “indemonstrable” not because they cannot be shown
          valid but because they need no showing.
        </p>
        <ol className="list-decimal space-y-1 pl-6">
          {INDEMONSTRABLES.map((ind) => (
            <li key={ind.number}>
              <F>{ind.mode}</F> <span className="font-sans text-sm text-muted-foreground">({ind.symbols})</span>
            </li>
          ))}
        </ol>
        <p>
          The first two are modus ponens and modus tollens. The fourth works only because the Stoic “or” is exclusive.
          “Not the first” means the contradictory of the first, so <F>If not the first, the second; not the second;
          therefore the first</F> is a second indemonstrable too.
        </p>
      </>
    ),
    tries: [
      { label: "the first", go: { view: "analyse", preset: "first" } },
      { label: "the third", go: { view: "analyse", preset: "third" } },
      { label: "the fourth", go: { view: "analyse", preset: "fourth" } },
      { label: "a negative antecedent", go: { view: "analyse", preset: "negated-antecedent" } },
    ],
  },
  {
    id: "themata",
    title: "Analysis and the themata",
    body: (
      <>
        <p>
          Other valid arguments were shown to be syllogisms by <i>analysis</i>: breaking them down into indemonstrables
          with a few rules called <i>themata</i>. Only two survive in their own words.
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <b>First thema.</b> If from two assertibles a third follows, then from either of them with the
            contradictory of the conclusion, the contradictory of the other follows.
          </li>
          <li>
            <b>Third thema.</b> If from two assertibles a third follows, and from that third with another, external
            assertible something further follows, then that further thing follows from the first two and the
            external one.
          </li>
        </ul>
        <p>
          The second and fourth are lost. This tool follows Susanne Bobzien’s reconstruction, on which they are
          variants of the third: the second reuses premisses of the first argument instead of an external one, and the
          fourth uses both. Together they let you chain indemonstrables, using a conclusion as a premiss for the next
          step.
        </p>
        <p>
          A dog, Chrysippus is said to have claimed, uses the fifth indemonstrable: at a three-way fork, having sniffed
          two roads and found no scent, it runs down the third without sniffing. With three disjuncts that takes two
          fifth indemonstrables joined by the third thema.
        </p>
      </>
    ),
    tries: [
      { label: "a chain of conditionals", go: { view: "analyse", preset: "chain" } },
      { label: "Chrysippus’ dog", go: { view: "analyse", preset: "dog" } },
      { label: "the first thema", go: { view: "analyse", preset: "first-thema" } },
    ],
  },
  {
    id: "validity",
    title: "Valid, and not valid",
    body: (
      <>
        <p>
          For Chrysippus an argument is valid when the conditional with the conjunction of its premisses as antecedent
          and its conclusion as consequent is true (on his account of the conditional, below). The Analyse tab shows
          that conditional for each argument.
        </p>
        <p>
          Sextus lists ways an argument fails: its parts may be unconnected, it may have a premiss left over, it may be
          in a bad form, or it may lack a premiss. The redundant premiss is a Stoic peculiarity: <F>If it is day, it is
          light; it is day; virtue benefits; therefore it is light</F> is not valid for them, since the third premiss
          does no work.
        </p>
        <p>
          Not every argument a modern truth table accepts is a Stoic syllogism. Arguments with one premiss were
          rejected by Chrysippus (his successor Antipater is said to have allowed them), and the system has no rule of
          conditional proof, so <F>if p, q; if q, r; therefore if p, r</F> cannot be analysed.
        </p>
      </>
    ),
    tries: [
      { label: "a redundant premiss", go: { view: "analyse", preset: "redundant" } },
      { label: "one premiss", go: { view: "analyse", preset: "one-premiss" } },
      { label: "affirming the consequent", go: { view: "analyse", preset: "affirming" } },
    ],
  },
  {
    id: "conditionals",
    title: "When is a conditional true?",
    body: (
      <>
        <p>
          The question was argued so fiercely that, Sextus reports, the poet Callimachus wrote that even the crows on
          the roofs were cawing about which conditionals are true. Sextus sets out four answers:
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <b>Philo</b>: a conditional is false only when it has a true antecedent and a false consequent. This is the
            modern material conditional, and the reading this tool’s truth tables use.
          </li>
          <li>
            <b>Diodorus Cronus</b>: true when it neither was nor is possible for it to have a true antecedent and a
            false consequent. “If it is day, I am talking”, said while talking in daylight, is true for Philo but false
            for Diodorus, since later it will be day while I am silent.
          </li>
          <li>
            <b>Chrysippus</b> (“connection”): true when the contradictory of the consequent conflicts with the
            antecedent. “If it is day, it is day” is true; “If it is day, I am talking” is not.
          </li>
          <li>
            <b>Inclusion</b> (“emphasis”): true when the consequent is potentially contained in the antecedent. On this
            view even “if it is day, it is day” is false, since nothing contains itself.
          </li>
        </ul>
      </>
    ),
    tries: [{ label: "Philo against Diodorus", go: { view: "conditionals", history: "talking" } }],
  },
  {
    id: "reading",
    title: "Further reading",
    body: (
      <>
        <p className="font-sans text-sm text-muted-foreground">
          Susanne Bobzien’s{" "}
          <a className="prose-link" href="https://plato.stanford.edu/entries/logic-ancient/">
            Stanford Encyclopedia entry on ancient logic
          </a>{" "}
          (section on the Stoics); Bobzien, “Stoic Syllogistic”, <i>Oxford Studies in Ancient Philosophy</i> 14
          (1996), the source of the reconstruction used here; her chapter on Stoic logic in{" "}
          <i>The Cambridge History of Hellenistic Philosophy</i> (1999); Benson Mates, <i>Stoic Logic</i> (1953); Michael Frede,{" "}
          <i>Die stoische Logik</i> (1974); A. A. Long and D. N. Sedley, <i>The Hellenistic Philosophers</i> (1987),
          volume 1, for the ancient texts in translation.
        </p>
        <p className="font-sans text-sm text-muted-foreground">
          Ancient sources: Sextus Empiricus, <i>Outlines of Pyrrhonism</i> book 2 and <i>Against the Logicians</i>{" "}
          book 2; Diogenes Laertius, <i>Lives</i> book 7.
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
        <section key={lesson.id} aria-labelledby={`sl-learn-${lesson.id}`} className="space-y-3">
          <h2 id={`sl-learn-${lesson.id}`} className="small-caps-title">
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
