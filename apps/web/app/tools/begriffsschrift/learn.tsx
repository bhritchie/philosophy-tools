import { type ReactNode, useMemo, useState } from "react";
import { type Profile, printModern, printReading, render, structure } from "@philosophy-tools/engine-begriffsschrift";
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

/** A formula or sign in running text, set off like the formulas in the diagrams' frames. */
function F({ children }: { children: ReactNode }) {
  return <span className="rounded bg-muted px-1 py-px font-serif whitespace-nowrap">{children}</span>;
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
          The first diagram below asserts <F>a</F>. The second only presents it, as you might when you ask whether{" "}
          <F>a</F> is so (Begriffsschrift §2).
        </p>
        <p>
          Modern logic has no separate sign for asserting a formula, so from here on every example is asserted and starts
          with the judgement stroke.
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
          that the lower holds and the upper doesn’t. So it reads “if <F>b</F>, then <F>a</F>”, with the condition{" "}
          <i>below</i> (§5). In Grundgesetze Frege calls the upper content the <b>supercomponent</b> (<i>Oberglied</i>) and
          the lower one the <b>subcomponent</b> (<i>Unterglied</i>).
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
          the bottom up: “if <F>c</F>, then if <F>b</F>, then <F>a</F>”. Frege’s first axiom, <F>a → (b → a)</F>, says that
          if <F>a</F> holds, then <F>a</F> holds whatever <F>b</F> is.
        </p>
        <p>
          When the whole of “if <F>c</F>, then <F>b</F>” is the condition, it hangs below as its own little diagram, as in{" "}
          <F>(c → b) → a</F>.
        </p>
      </>
    ),
    examples: [{ formula: "a → (b → a)" }, { formula: "(c → b) → a" }],
  },
  {
    id: "negation",
    title: "Negation",
    body: (
      <p>
        A small stroke hanging under the content stroke, the <b>negation stroke</b> (<i>Verneinungsstrich</i>), denies
        everything to its right (§7). Its position matters: in <F>b → ¬a</F> only <F>a</F> is denied; in{" "}
        <F>¬(b → a)</F> the whole conditional is.
      </p>
    ),
    examples: [{ formula: "b → ¬a" }, { formula: "¬(b → a)" }],
  },
  {
    id: "connectives",
    title: "“Or” and “and”",
    body: (
      <>
        <p>
          Frege has no signs for “or” and “and”. He writes them with conditions and negation (§7). <F>a ∨ b</F> becomes{" "}
          <F>¬a → b</F>, “if not <F>a</F>, then <F>b</F>”. <F>a ∧ b</F> becomes <F>¬(a → ¬b)</F>, “not (if <F>a</F>, then
          not <F>b</F>)”.
        </p>
        <p>
          The editor does this for you: type <F>∨</F> or <F>∧</F> and it draws Frege’s version, then translates it back
          into modern signs under the diagram.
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
          A Latin letter in an asserted formula is already general: asserting <F>F(a)</F> asserts it for every{" "}
          <F>a</F>, across the whole judgement (§11).
        </p>
        <p>
          To limit generality to part of a formula, Frege uses a <b>concavity</b> (<i>Höhlung</i>): a dip in the content
          stroke holding a Gothic letter, such as <F>𝔵</F>. Everything to its right holds whatever <F>𝔵</F> stands for.
          Where the concavity sits sets the scope: <F>∀x F(x) → p</F> says “if everything is <F>F</F>, then <F>p</F>”;{" "}
          <F>∀x (F(x) → p)</F> says “everything is such that if it is <F>F</F>, then <F>p</F>”.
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
        There is no sign for “some” either. “Something is <F>F</F>” becomes “not everything is not <F>F</F>”,{" "}
        <F>¬∀x ¬F(x)</F>: a negation stroke on each side of the concavity (§12).
      </p>
    ),
    examples: [{ formula: "∃x F(x)" }],
  },
  {
    id: "identity",
    title: "Identity of content",
    body: (
      <p>
        In 1879, <F>c ≡ d</F> says that the names <F>c</F> and <F>d</F> have the same content (§8). Frege uses it for
        definitions and, with whole formulas on either side, to say that two contents come to the same thing.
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
          In <i>Grundgesetze der Arithmetik</i> (volume 1, 1893) Frege keeps the shapes of the notation but changes what
          they mean. By then he distinguished the sense of a sign from what it refers to, and he took a sentence to refer to
          one of two objects, the <b>truth-values</b>: the True and the False.
        </p>
        <p>
          The content stroke becomes the <b>horizontal</b> (<i>Waagerechte</i>), a function from objects to truth-values:{" "}
          <F>—Δ</F> is the True when <F>Δ</F> is the True, and the False for any other object. The judgement stroke now
          asserts that what follows is the True. Negation, the condition stroke and the concavity are likewise functions
          whose values are truth-values.
        </p>
        <p>
          The separate sign <F>≡</F> for identity of content goes, and one identity sign <F>=</F> serves for all objects.
          Since truth-values are objects, “<F>a</F> if and only if <F>b</F>” can be written as an identity of truth-values,{" "}
          <F>(—a) = (—b)</F>. The horizontals make sure each side names a truth-value, whatever <F>a</F> and <F>b</F> are.
        </p>
        <p>
          Grundgesetze also adds <b>value-ranges</b> (<i>Werthverläufe</i>). <F>ἐF(ε)</F>, written with a Greek vowel and a
          smooth breathing, is the value-range of the function <F>F</F>; for a concept it is roughly the concept’s
          extension, written here in modern notation as <F>{"{x : F(x)}"}</F>. Basic Law V says that two functions have the
          same value-range just when they have the same value for every argument. Russell showed in 1902 that this law
          leads to a contradiction.
        </p>
      </>
    ),
    examples: [
      { formula: "a ↔ b", profile: "1893" },
      { formula: "{x : F(x)} = {x : G(x)}", profile: "1893" },
    ],
  },
];

/** A diagram to look at, with its modern formula inset and, where Frege had to rewrite it, his literal form below. */
function Figure({
  example,
  onTry,
}: {
  example: Example;
  onTry: (formula: string, how: TryIt) => void;
}) {
  const asserted = example.asserted ?? true;
  const profile = example.profile ?? "1879";
  const shown = useMemo(() => render(example.formula, asserted, profile), [example.formula, asserted, profile]);
  const [highlight, setHighlight] = useState<string | undefined>();
  if (!shown.ok) return null;
  const literal = printReading(shown.literal);
  return (
    <figure className="min-w-0" data-testid="bs-learn-figure">
      <Diagram
        diagram={shown.diagram}
        items={structure(shown.judgement)}
        description={shown.description}
        highlight={highlight}
        onHighlight={setHighlight}
        interactive={false}
        testId="bs-learn-diagram"
        aside={
          <span className="ml-auto max-w-full rounded-md bg-muted px-2.5 py-1 font-serif text-lg break-words" data-testid="bs-learn-modern">
            <span className="sr-only">In modern notation: </span>
            {example.formula}
            {!asserted && <span className="ml-1 font-sans text-xs text-muted-foreground">(not asserted)</span>}
          </span>
        }
      />
      <figcaption className="mt-0.5 flex flex-wrap items-start justify-between gap-x-4 text-[16px]">
        <span className="pt-1">
          {literal !== printModern(shown.modern) && (
            <span data-testid="bs-learn-literal">
              <span className="font-sans text-sm font-semibold text-muted-foreground">Literally: </span>
              <span className="font-serif text-lg">{literal}</span>
            </span>
          )}
        </span>
        <Button
          variant="ghost"
          className="-mr-2 ml-auto min-h-8 px-2 text-sm font-medium text-primary"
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
                {l.examples.map((e) => (
                  <Figure key={`${e.formula}/${e.asserted ?? true}/${e.profile ?? "1879"}`} example={e} onTry={onTry} />
                ))}
              </div>
            </section>
          </li>
        ))}
      </ol>

      <section aria-labelledby="learn-reading" className="mt-14 max-w-prose" data-testid="bs-further-reading">
        <h2 id="learn-reading" className="small-caps-title text-2xl">
          Further reading
        </h2>
        <p className="mt-2 text-muted-foreground">Coming soon.</p>
      </section>
    </div>
  );
}
