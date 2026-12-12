import type { ReactNode } from "react";
import {
  PROFILES,
  PROFILE_NAMES,
  check,
  nameOf,
  parseArgument,
  printFormula,
  shapeOf,
} from "@philosophy-tools/engine-syllogistic";
import { Button, cn } from "@philosophy-tools/ui";

interface Lesson {
  id: string;
  title: string;
  body: ReactNode;
  examples: string[];
}

/** A formula or schematic sentence in running text. */
function F({ children }: { children: ReactNode }) {
  return <span className="rounded bg-muted px-1 py-px font-serif whitespace-nowrap">{children}</span>;
}

const th = "py-1.5 pr-4 text-left font-sans text-sm font-semibold text-muted-foreground";
const td = "py-1.5 pr-4";

const LESSONS: Lesson[] = [
  {
    id: "propositions",
    title: "Four kinds of proposition",
    body: (
      <>
        <p>
          Syllogistic deals in <b>categorical propositions</b>, each joining a subject term S to a predicate term P. A
          proposition is <b>universal</b> or <b>particular</b> (its quantity) and <b>affirmative</b> or <b>negative</b> (its
          quality), which gives four forms. Their traditional letters are said to come from the vowels of the Latin{" "}
          <i>affirmo</i> and <i>nego</i>.
        </p>
        <table className="w-full max-w-md border-collapse text-[16px]">
          <thead>
            <tr className="border-b border-border">
              <th className={th}>Form</th>
              <th className={th}>Says</th>
              <th className={th}>Letters</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["A", "All S are P", "SaP"],
              ["E", "No S are P", "SeP"],
              ["I", "Some S are P", "SiP"],
              ["O", "Some S are not P", "SoP"],
            ].map(([f, says, letters]) => (
              <tr key={f} className="border-b border-border">
                <td className={cn(td, "font-semibold")}>{f}</td>
                <td className={td}>{says}</td>
                <td className={td}>{letters}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Aristotle puts the predicate first: <F>Aab</F> says that a belongs to every b, that is, every b is a. The checker
          reads both orders.
        </p>
      </>
    ),
    examples: [],
  },
  {
    id: "syllogisms",
    title: "Syllogisms and their terms",
    body: (
      <>
        <p>
          A syllogism draws a conclusion from two premises that share a <b>middle term</b> (M). The conclusion’s subject is
          the <b>minor term</b> (S) and its predicate the <b>major term</b> (P). The premise with P in it is the{" "}
          <b>major premise</b>, and it is written first.
        </p>
      </>
    ),
    examples: ["All men are mortal\nAll Greeks are men\n∴ All Greeks are mortal"],
  },
  {
    id: "figures",
    title: "Figures and moods",
    body: (
      <>
        <p>
          The <b>figure</b> says where the middle term stands. The <b>mood</b> lists the forms of the major premise, the minor
          premise and the conclusion, so Barbara’s mood is AAA.
        </p>
        <table className="w-full max-w-md border-collapse text-[16px]">
          <thead>
            <tr className="border-b border-border">
              <th className={th}>Figure</th>
              <th className={th}>Major premise</th>
              <th className={th}>Minor premise</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["1", "M–P", "S–M"],
              ["2", "P–M", "S–M"],
              ["3", "M–P", "M–S"],
              ["4", "P–M", "M–S"],
            ].map(([f, a, b]) => (
              <tr key={f} className="border-b border-border">
                <td className={td}>{f}</td>
                <td className={td}>{a}</td>
                <td className={td}>{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Aristotle works with the first three figures and 14 moods in <i>Prior Analytics</i> I.4–6. The fourth figure was
          added later; the switch “Aristotle’s three figures only” hides it.
        </p>
      </>
    ),
    examples: ["No fish are mammals\nAll whales are mammals\n∴ No whales are fish"],
  },
  {
    id: "names",
    title: "What the names say",
    body: (
      <>
        <p>
          Medieval logicians gave each valid mood a name whose vowels spell its mood: <b>Barbara</b> is AAA, <b>Celarent</b>{" "}
          EAE. The consonants say how to reduce the mood to one of the four of the first figure. The first letter names the
          target (B for Barbara, C for Celarent, D for Darii, F for Ferio). An <b>s</b> after a vowel says to convert that
          proposition simply, a <b>p</b> to convert it <i>per accidens</i> (from “All S are P” to “Some P are S”), an{" "}
          <b>m</b> to swap the premises, and a <b>c</b> to prove the mood by reductio.
        </p>
        <p>
          So <b>Cesare</b> (second figure) becomes Celarent once its major premise is converted. <b>Bocardo</b> is proved by
          reductio: the contradictory of its conclusion, with its minor premise, yields in Barbara the contradictory of its
          major premise.
        </p>
      </>
    ),
    examples: ["Some cats are not black\nAll cats are mammals\n∴ Some mammals are not black"],
  },
  {
    id: "rules",
    title: "Distribution and the rules",
    body: (
      <>
        <p>
          A term is <b>distributed</b> when the proposition says something about everything it covers. Universals distribute
          their subjects and negatives their predicates: A distributes S, E both, I neither, O only P.
        </p>
        <p>
          The traditional rules: the middle term is distributed at least once; a term distributed in the conclusion is
          distributed in its premise; not both premises are negative; a negative premise needs a negative conclusion, and a
          negative conclusion a negative premise. The checker names the rule an invalid syllogism breaks, though it decides
          validity by checking every model.
        </p>
      </>
    ),
    examples: ["All dogs are mammals\nAll cats are mammals\n∴ All cats are dogs"],
  },
  {
    id: "import",
    title: "Empty terms and existential import",
    body: (
      <>
        <p>
          Is “All unicorns are horned” true when there are no unicorns? Modern logic says yes, so from “All S are P” you
          can’t infer “Some S are P”. Nine of the 24 traditional moods then fail, each unless one particular term is
          non-empty. Five of them are the <b>subaltern</b> moods, which draw a particular conclusion where a universal one
          follows.
        </p>
        <p>
          The checker offers three readings. <b>Non-empty terms</b> assumes every term names something, as Aristotle does.{" "}
          <b>Modern</b> allows empty terms. <b>Medieval</b> allows them too, but has affirmatives say their subject exists and
          reads O as “Not all S are P”, true when there are no S. That reading keeps all 24 moods and the square of
          opposition, though not contraposition.
        </p>
      </>
    ),
    examples: ["All unicorns are horned\nAll unicorns are horses\n∴ Some horses are horned"],
  },
  {
    id: "venn",
    title: "Venn diagrams",
    body: (
      <>
        <p>
          John Venn’s diagrams draw one circle per term. Shade a region to say it is empty, and put an × in a region to
          say something is there. If the premises don’t say which of two regions, put the × on the line between them. Draw
          the premises, never the conclusion: the syllogism is valid when the conclusion can be read off the drawing.
        </p>
        <p>An invalid syllogism has a counterexample: a way of filling the regions that makes the premises true and the conclusion false.</p>
      </>
    ),
    examples: ["All men are mortal\nSome philosophers are men\n∴ Some philosophers are mortal"],
  },
  {
    id: "fol",
    title: "Into predicate logic",
    body: (
      <>
        <p>On the modern reading each form has a standard first-order translation:</p>
        <table className="w-full max-w-md border-collapse text-[16px]">
          <tbody>
            {(["A", "E", "I", "O"] as const).map((f) => (
              <tr key={f} className="border-b border-border">
                <td className={cn(td, "font-semibold")}>{f}</td>
                <td className={cn(td, "font-serif text-lg")}>{printFormula(f, "S", "P", "modern")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Reading A this way is exactly what lets empty terms in. On the medieval reading A becomes{" "}
          <F>{printFormula("A", "S", "P", "medieval")}</F>. With non-empty terms the checker adds <F>∃x Sx</F> for each term
          as an extra premise.
        </p>
      </>
    ),
    examples: [],
  },
];

interface Reading {
  cite: ReactNode;
  url?: string;
  note: string;
}

const READING: Reading[] = [
  {
    cite: (
      <>
        Aristotle, <i>Prior Analytics</i>, translated by Robin Smith (Hackett, 1989)
      </>
    ),
    note: "The source. Book I, chapters 4–7, sets out the three figures and their moods.",
  },
  {
    cite: <>Robin Smith, “Aristotle’s Logic”, Stanford Encyclopedia of Philosophy</>,
    url: "https://plato.stanford.edu/entries/aristotle-logic/",
    note: "A clear overview, including the modal syllogistic.",
  },
  {
    cite: <>Henrik Lagerlund, “Medieval Theories of the Syllogism”, Stanford Encyclopedia of Philosophy</>,
    url: "https://plato.stanford.edu/entries/medieval-syllogism/",
    note: "The fourth figure, the subaltern moods and the medieval systematisations.",
  },
  {
    cite: <>Terence Parsons and Graziana Ciola, “The Traditional Square of Opposition”, Stanford Encyclopedia of Philosophy</>,
    url: "https://plato.stanford.edu/entries/square/",
    note: "Existential import, and why reading O as “not every” keeps the square coherent.",
  },
  {
    cite: (
      <>
        Jan Łukasiewicz, <i>Aristotle’s Syllogistic from the Standpoint of Modern Formal Logic</i> (Clarendon Press, 1951;
        2nd edition 1957)
      </>
    ),
    note: "The first modern formalisation, as an axiomatic system.",
  },
  {
    cite: <>John Corcoran, “Completeness of an Ancient Logic”, Journal of Symbolic Logic 37 (1972): 696–702</>,
    url: "https://doi.org/10.2307/2272415",
    note: "Reads the syllogistic as a natural deduction system and proves it complete.",
  },
  {
    cite: <>Timothy Smiley, “What Is a Syllogism?”, Journal of Philosophical Logic 2 (1973): 136–154</>,
    note: "Argues independently that syllogisms are deductions, not conditionals.",
  },
  {
    cite: (
      <>
        P. F. Strawson, <i>Introduction to Logical Theory</i> (Methuen, 1952)
      </>
    ),
    note: "Defends the traditional relations by treating empty subjects as presupposition failures.",
  },
  {
    cite: (
      <>
        John Venn, “On the Diagrammatic and Mechanical Representation of Propositions and Reasonings”, Philosophical
        Magazine 9 (1880): 1–18
      </>
    ),
    note: "Where the diagrams come from.",
  },
  {
    cite: (
      <>
        Marko Malink, <i>Aristotle’s Modal Syllogistic</i> (Harvard University Press, 2013)
      </>
    ),
    note: "For what comes next: a reconstruction of the syllogistic with necessity and possibility.",
  },
];

function Example({ text, onTry }: { text: string; onTry: (text: string) => void }) {
  const parsed = parseArgument(text);
  if (!parsed.ok) return null;
  const arg = parsed.argument;
  const shape = shapeOf(arg);
  const lines = text.split("\n");
  return (
    <figure className="max-w-md rounded-md border border-border bg-card p-4" data-testid="sy-learn-example">
      <ol className="text-lg leading-relaxed">
        {lines.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ol>
      <figcaption className="mt-3 font-sans text-sm">
        {shape.ok && (
          <span className="block text-muted-foreground">
            Figure {shape.shape.figure}, {shape.shape.mood}
            {nameOf(shape.shape.mood, shape.shape.figure) ? `, ${nameOf(shape.shape.mood, shape.shape.figure)}` : ""}
          </span>
        )}
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          {PROFILES.map((p) => {
            const ok = check(arg, p).valid;
            return (
              <span key={p} className={ok ? "text-success" : "text-destructive"}>
                {ok ? "✓" : "✗"} {PROFILE_NAMES[p]}
                <span className="sr-only">{ok ? ": valid" : ": invalid"}</span>
              </span>
            );
          })}
          <Button
            variant="ghost"
            className="-mr-2 ml-auto min-h-8 px-2 text-sm font-medium text-primary"
            onClick={() => onTry(text)}
            aria-label={`Try “${lines[0]}…” in the checker`}
          >
            Try it
          </Button>
        </span>
      </figcaption>
    </figure>
  );
}

/** A concise review of the syllogistic, one idea at a time, ending with further reading. */
export function Learn({ onTry }: { onTry: (text: string) => void }) {
  return (
    <div className="max-w-4xl">
      <p className="max-w-prose text-lg">
        A short review of Aristotle’s logic of categorical propositions, with examples you can open in the checker.
      </p>
      <nav aria-label="Topics" className="mt-4">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 font-sans text-sm">
          {LESSONS.map((l) => (
            <li key={l.id}>
              <a className="prose-link" href={`#learn-${l.id}`}>
                {l.title}
              </a>
            </li>
          ))}
          <li>
            <a className="prose-link" href="#learn-reading">
              Further reading
            </a>
          </li>
        </ul>
      </nav>
      <ol className="mt-8 space-y-12">
        {LESSONS.map((l) => (
          <li key={l.id} id={`learn-${l.id}`} className="scroll-mt-4">
            <section aria-labelledby={`learn-${l.id}-title`}>
              <h2 id={`learn-${l.id}-title`} className="text-2xl font-semibold">
                {l.title}
              </h2>
              <div className="mt-2 max-w-prose space-y-3 text-[17px] leading-relaxed">{l.body}</div>
              {l.examples.length > 0 && (
                <div className="mt-4 grid gap-6 md:grid-cols-2">
                  {l.examples.map((e) => (
                    <Example key={e} text={e} onTry={onTry} />
                  ))}
                </div>
              )}
            </section>
          </li>
        ))}
      </ol>

      <section
        aria-labelledby="learn-reading"
        id="learn-reading"
        className="mt-14 max-w-prose scroll-mt-4"
        data-testid="sy-further-reading"
      >
        <h2 id="learn-reading-title" className="small-caps-title text-2xl">
          Further reading
        </h2>
        <ul className="mt-3 space-y-3 text-[17px] leading-relaxed">
          {READING.map((r, i) => (
            <li key={i}>
              {r.url ? (
                <a className="prose-link" href={r.url}>
                  {r.cite}
                </a>
              ) : (
                r.cite
              )}
              . <span className="text-muted-foreground">{r.note}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
