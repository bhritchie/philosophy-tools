import { type ReactNode, useMemo, useState } from "react";
import { type Profile, REWRITES, render, structure, withFregeLetters } from "@philosophy-tools/engine-begriffsschrift";
import { Button } from "@philosophy-tools/ui";
import { Diagram } from "./parts";

export interface TryIt {
  profile?: Profile;
  asserted?: boolean;
}

interface Example {
  formula: string;
  asserted?: boolean;
  profile?: Profile;
}

interface Lesson {
  id: string;
  title: string;
  body: ReactNode;
  examples: Example[];
}

const LESSONS: Lesson[] = [
  {
    id: "judgement",
    title: "Asserting and presenting",
    body: (
      <>
        <p>
          Every formula starts with a horizontal line, the <b>content stroke</b> (<i>Inhaltsstrich</i>). It turns what
          follows into something that could be judged true or false, without saying which.
        </p>
        <p>
          A short vertical line at its left end, the <b>judgement stroke</b> (<i>Urtheilsstrich</i>), asserts that content.
          In (i), a is asserted. In (ii), a is only presented, as you might when you ask whether a is so (Begriffsschrift §2).
        </p>
        <p>
          Modern logic has no separate sign for asserting a formula: writing it down on its own line does the job. (Its
          turnstile ⊢ descends from Frege’s judgement stroke, but now means that a formula can be proved.) So from here on,
          every example is asserted and starts with the judgement stroke.
        </p>
      </>
    ),
    examples: [{ formula: "a" }, { formula: "a", asserted: false }],
  },
  {
    id: "condition",
    title: "If–then: the condition stroke",
    body: (
      <>
        <p>
          A vertical <b>condition stroke</b> (<i>Bedingungsstrich</i>) joins two contents. The diagram denies only one case:
          that the lower holds and the upper doesn’t. So it reads “if b, then a”, with the condition <i>below</i> (§5). In
          Grundgesetze Frege calls the upper content the <b>supercomponent</b> (<i>Oberglied</i>) and the lower one the{" "}
          <b>subcomponent</b> (<i>Unterglied</i>).
        </p>
        <p>This is the reverse of the modern habit of writing the antecedent first, and it’s the most common stumbling block.</p>
      </>
    ),
    examples: [{ formula: "b → a" }],
  },
  {
    id: "nesting",
    title: "Several conditions",
    body: (
      <>
        <p>
          A condition can itself have conditions. When the conditions hang one below another on the right, read them from
          the bottom up: “if c, then if b, then a”. Frege’s first axiom, (i), says that if a holds, then a holds whatever b
          is.
        </p>
        <p>
          When the whole of “if c, then b” is the condition, it hangs below as its own little diagram, as in (ii).
        </p>
      </>
    ),
    examples: [{ formula: "a → (b → a)" }, { formula: "(c → b) → a" }],
  },
  {
    id: "negation",
    title: "Negation",
    body: (
      <>
        <p>
          A small stroke hanging under the content stroke, the <b>negation stroke</b> (<i>Verneinungsstrich</i>), denies
          everything to its right (§7). Its position matters: in (i) only a is denied; in (ii) the whole conditional is.
        </p>
      </>
    ),
    examples: [{ formula: "b → ¬a" }, { formula: "¬(b → a)" }],
  },
  {
    id: "connectives",
    title: "“Or” and “and”",
    body: (
      <>
        <p>
          Frege has no signs for “or” and “and”. He writes them with conditions and negation (§7). “a or b” becomes “if not
          a, then b”. “a and b” becomes “not (if a, then not b)”.
        </p>
        <p>
          The editor does this for you: type ∨ or ∧ and it draws Frege’s version, then translates it back into modern signs
          under the diagram.
        </p>
      </>
    ),
    examples: [{ formula: "a ∨ b" }, { formula: "a ∧ b" }],
  },
  {
    id: "generality",
    title: "Generality: the concavity",
    body: (
      <>
        <p>
          A Latin letter in an asserted formula is already general: asserting F(a) asserts it for every a, across the whole
          judgement (§11).
        </p>
        <p>
          To limit generality to part of a formula, Frege uses a <b>concavity</b> (<i>Höhlung</i>): a dip in the content
          stroke holding a Gothic letter, such as 𝔵. Everything to its right holds whatever 𝔵 stands for. Where the
          concavity sits sets the scope: (i) says “if everything is F, then p”; (ii) says “everything is such that if it is
          F, then p”.
        </p>
      </>
    ),
    examples: [{ formula: "∀x F(x) → p" }, { formula: "∀x (F(x) → p)" }],
  },
  {
    id: "some",
    title: "“Some”",
    body: (
      <p>
        There is no sign for “some” either. “Something is F” becomes “not everything is not F”: a negation stroke on each side
        of the concavity (§12).
      </p>
    ),
    examples: [{ formula: "∃x F(x)" }],
  },
  {
    id: "identity",
    title: "Identity of content",
    body: (
      <p>
        In 1879, c ≡ d says that the names c and d have the same content (§8). Frege uses it for definitions and, with whole
        formulas on either side, to say that two contents come to the same thing.
      </p>
    ),
    examples: [{ formula: "c ≡ d" }],
  },
  {
    id: "grundgesetze",
    title: "Later: Grundgesetze (1893)",
    body: (
      <>
        <p>
          In <i>Grundgesetze der Arithmetik</i> the strokes are lighter and the reading changes. Sentences now name
          truth-values, the content stroke becomes the <b>horizontal</b> (<i>Waagerechte</i>), and identity is written =. “a if and only if b” is
          an identity between two truth-values.
        </p>
        <p>
          Grundgesetze adds <b>value-ranges</b> (<i>Werthverläufe</i>), written with a Greek vowel and a smooth breathing: ἐF(ε) is the value-range
          of F. Basic Law V, which says when two value-ranges are the same, is the law Russell’s paradox brought down.
        </p>
      </>
    ),
    examples: [
      { formula: "a ↔ b", profile: "1893" },
      { formula: "{x : F(x)} = {x : G(x)}", profile: "1893" },
    ],
  },
];

const NUMERALS = ["i", "ii", "iii", "iv"];

/** The sentence of a spoken reading, without its "Judgement:" opening. */
function literally(description: string): string {
  return withFregeLetters(description.replace(/^(Judgement|Content, not asserted): /, ""));
}

/** A diagram to look at, with the modern formula above it and how to read it below. */
function Figure({
  example,
  index,
  numbered,
  onTry,
}: {
  example: Example;
  index: number;
  numbered: boolean;
  onTry: (formula: string, how: TryIt) => void;
}) {
  const asserted = example.asserted ?? true;
  const profile = example.profile ?? "1879";
  const shown = useMemo(() => render(example.formula, asserted, profile), [example.formula, asserted, profile]);
  const [highlight, setHighlight] = useState<string | undefined>();
  if (!shown.ok) return null;
  return (
    <figure className="min-w-0" data-testid="bs-learn-figure">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {numbered && <span className="font-sans text-sm font-semibold text-muted-foreground">({NUMERALS[index]})</span>}
        <span className="inline-flex items-baseline gap-2 rounded-md border border-border bg-muted px-2.5 py-1">
          <span className="sr-only">In modern notation: </span>
          <span className="font-serif text-lg">{example.formula}</span>
          {!asserted && <span className="font-sans text-xs text-muted-foreground">(not asserted)</span>}
        </span>
      </div>
      <Diagram
        diagram={shown.diagram}
        items={structure(shown.judgement)}
        description={shown.description}
        highlight={highlight}
        onHighlight={setHighlight}
        interactive={false}
        testId="bs-learn-diagram"
      />
      <figcaption className="mt-2 space-y-1 text-[16px]">
        {shown.rewrites.length > 0 && (
          <span className="block" data-testid="bs-learn-literal">
            <span className="font-sans text-sm font-semibold text-muted-foreground">Literally: </span>
            {literally(shown.description)}
          </span>
        )}
        {shown.rewrites.length > 0 && (
          <span className="block text-muted-foreground" data-testid="bs-learn-rewrite">
            <span aria-hidden="true">↳ </span>
            <span className="font-sans text-sm font-semibold">Rewritten from {example.formula}: </span>
            {shown.rewrites.map(({ rule }, i) => (
              <span key={rule}>
                {i > 0 && "; "}
                <span className="font-serif">
                  {REWRITES[rule].modern} becomes {REWRITES[rule].frege}
                </span>
              </span>
            ))}
            .
          </span>
        )}
        <Button
          variant="ghost"
          className="-ml-2 min-h-9 px-2 text-sm font-medium text-primary"
          onClick={() => onTry(example.formula, { profile, asserted })}
          aria-label={`Try ${example.formula} in the editor`}
        >
          Try it in the editor
        </Button>
      </figcaption>
    </figure>
  );
}

/** A short course in reading the notation, one idea at a time, ending with further reading. */
export function Learn({ onTry }: { onTry: (formula: string, how: TryIt) => void }) {
  return (
    <div className="max-w-4xl">
      <p className="max-w-prose text-lg">
        Frege’s notation is drawn, not written in a line. A handful of ideas is enough to read almost every formula in{" "}
        <i>Begriffsschrift</i>. Each step below adds one, with diagrams you can hover over and open in the editor.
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
              <div className={l.examples.length > 1 ? "mt-4 grid gap-6 md:grid-cols-2" : "mt-4 max-w-md"}>
                {l.examples.map((e, n) => (
                  <Figure
                    key={`${e.formula}/${e.asserted ?? true}/${e.profile ?? "1879"}`}
                    example={e}
                    index={n}
                    numbered={l.examples.length > 1}
                    onTry={onTry}
                  />
                ))}
              </div>
            </section>
          </li>
        ))}
      </ol>

      <section aria-labelledby="learn-reading" className="mt-14 max-w-prose">
        <h2 id="learn-reading" className="small-caps-title text-2xl">
          Further reading
        </h2>
        <ul className="mt-4 space-y-3 text-[17px]">
          <li>
            Gottlob Frege, <i>Begriffsschrift</i> (1879), translated by Stefan Bauer-Mengelberg, in Jean van Heijenoort (ed.),{" "}
            <i>From Frege to Gödel</i> (Harvard University Press, 1967). The standard English translation.
          </li>
          <li>
            Gottlob Frege, <i>Conceptual Notation and Related Articles</i>, translated and edited by Terrell Ward Bynum (Oxford:
            Clarendon Press, 1972). Another translation, with a long introduction.
          </li>
          <li>
            Gottlob Frege, <i>Basic Laws of Arithmetic</i>, translated and edited by Philip A. Ebert and Marcus Rossberg, with
            Crispin Wright (Oxford University Press, 2013). The first complete English Grundgesetze, in Frege’s notation.
          </li>
          <li>
            Michael Beaney (ed.), <i>The Frege Reader</i> (Blackwell, 1997). Selections from all of Frege’s work.
          </li>
          <li>
            Edward N. Zalta,{" "}
            <a className="prose-link" href="https://plato.stanford.edu/entries/frege/">
              “Gottlob Frege”
            </a>
            , <i>Stanford Encyclopedia of Philosophy</i>. A survey of Frege’s logic and philosophy.
          </li>
          <li>
            The{" "}
            <a className="prose-link" href="https://github.com/metamath/set.mm">
              Metamath set.mm database
            </a>{" "}
            transcribes the propositions of Part II with machine-checked proofs; the “Read Part II” tab is built from it.
          </li>
        </ul>
      </section>
    </div>
  );
}
