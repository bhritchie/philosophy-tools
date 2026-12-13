import { type ReactNode, useMemo } from "react";
import { example, finish, print, startArgument } from "@philosophy-tools/engine-truth-trees";
import { Button } from "@philosophy-tools/ui";
import { TreeView } from "./tree-view";

/** A formula or sign in running text. */
function F({ children }: { children: ReactNode }) {
  return <span className="rounded bg-muted px-1 py-px font-serif whitespace-nowrap">{children}</span>;
}

interface Lesson {
  id: string;
  title: string;
  /** Where the topic sits in Jeffrey's book (4th edition). */
  chapter: string;
  body: ReactNode;
  examples: string[];
  /** Run the examples this many steps only (for trees that never end). */
  steps?: number;
}

const RULES: [string, string, string][] = [
  ["¬¬A", "A", "stack"],
  ["A ∧ B", "A, B", "stack"],
  ["¬(A ∨ B)", "¬A, ¬B", "stack"],
  ["¬(A → B)", "A, ¬B", "stack"],
  ["A ∨ B", "A | B", "branch"],
  ["¬(A ∧ B)", "¬A | ¬B", "branch"],
  ["A → B", "¬A | B", "branch"],
  ["A ↔ B", "A, B | ¬A, ¬B", "branch"],
  ["¬(A ↔ B)", "A, ¬B | ¬A, B", "branch"],
];

const LESSONS: Lesson[] = [
  {
    id: "validity",
    title: "Validity and counterexamples",
    chapter: "Chapter 1",
    body: (
      <>
        <p>
          An argument is <b>valid</b> when there is no way of making its premises true and its conclusion false. Such a
          way, if there is one, is a <b>counterexample</b>. In truth-functional logic a “way” is just an assignment of
          true and false to the sentence letters.
        </p>
        <p>
          So testing an argument is a search for a counterexample. A truth table searches every row. A tree searches more
          cleverly: it supposes the premises true and the conclusion false, and works out what would have to hold for
          that to be so.
        </p>
      </>
    ),
    examples: ["mp", "affirming"],
  },
  {
    id: "rules",
    title: "Growing a tree",
    chapter: "Chapter 2",
    body: (
      <>
        <p>
          Write the premises and the <b>denial</b> of the conclusion in a column. Then take a line that isn’t a sentence
          letter or the denial of one, and write below it what its truth requires. Some sentences require two things at
          once, and those are written one under the other. Others can be true in either of two ways, and those make the
          tree <b>branch</b>. Each rule is applied once, under every open path through the line, and the line is checked
          off (✓).
        </p>
        <div className="overflow-x-auto">
          <table className="font-serif text-[17px]">
            <thead>
              <tr className="font-sans text-sm text-muted-foreground">
                <th className="pr-6 text-left font-semibold">Line</th>
                <th className="pr-6 text-left font-semibold">Write below</th>
                <th className="text-left font-semibold">Shape</th>
              </tr>
            </thead>
            <tbody>
              {RULES.map(([line, below, shape]) => (
                <tr key={line}>
                  <td className="pr-6">{line}</td>
                  <td className="pr-6">{below}</td>
                  <td className="font-sans text-sm text-muted-foreground">{shape}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          A path through the tree <b>closes</b> (×) when it contains a sentence and its denial: no interpretation could
          make everything on it true. When every path closes, the supposition was impossible, so the argument is valid.
        </p>
        <p>
          It doesn’t matter which line you work on first, but applying the rules that don’t branch first keeps the tree
          small.
        </p>
      </>
    ),
    examples: ["chain", "peirce"],
  },
  {
    id: "open",
    title: "Reading an open path",
    chapter: "Chapter 2",
    body: (
      <>
        <p>
          When every rule has been applied and a path is still open, the path is <b>finished</b> (○). Make every
          sentence letter on it true and every letter whose denial is on it false (letters that don’t appear can be
          either). That makes every line on the path true, the premises and the denied conclusion among them, so it is a
          counterexample.
        </p>
        <p>
          In truth-functional logic every tree finishes, because each rule leaves shorter sentences behind. So trees
          decide validity: they always end, closed or with an open path.
        </p>
      </>
    ),
    examples: ["cases"],
  },
  {
    id: "generality",
    title: "Generality",
    chapter: "Chapter 3",
    body: (
      <>
        <p>
          With quantifiers, an interpretation has a domain of objects, an object for each name, and an extension for each
          predicate. Four new rules handle them.
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <F>¬∀x A</F> becomes <F>∃x ¬A</F>, and <F>¬∃x A</F> becomes <F>∀x ¬A</F>.
          </li>
          <li>
            <F>∃x A</F>: something is A, so give it a <b>new</b> name, one not yet on the path, and write the instance.
            Check the line off.
          </li>
          <li>
            <F>∀x A</F>: everything is A, so write the instance for any name. A universal is never checked off: it may
            be needed again for names that turn up later. When a path has no names at all, use a new one.
          </li>
        </ul>
        <p>
          A path is finished when, besides the old rules, every universal on it has an instance for every name on it.
          The open path’s names then make up the domain of a counterexample.
        </p>
        <p>
          When every predicate has one place and no quantifier sits inside another, trees still always end, so the
          method still decides validity.
        </p>
      </>
    ),
    examples: ["barbara", "some-all"],
  },
  {
    id: "multiple",
    title: "Multiple generality, and trees that never end",
    chapter: "Chapter 4",
    body: (
      <>
        <p>
          With relations, a universal can demand an instance whose existential then demands a new name, which the
          universal must be applied to in turn, and so on for ever. “Everyone loves someone” does this: each new person
          must love someone, perhaps someone new.
        </p>
        <p>
          The tool’s systematic procedure takes the rules in a fair order, so every rule that could apply on a path is
          applied sooner or later. That guarantees two things. If the argument is valid, the tree closes after finitely
          many steps. If it is invalid, either some path finishes open or the tree goes on for ever, and an endless open
          path then describes a counterexample with infinitely many objects.
        </p>
        <p>
          The catch is that while a tree is still growing, you can’t in general tell which case you are in. The second
          example below is invalid (two people who love only each other are a counterexample), but its tree never says
          so. The tool stops after a fixed number of steps and tells you it hasn’t decided.
        </p>
      </>
    ),
    examples: ["exists-all", "all-exists"],
    steps: 24,
  },
  {
    id: "identity",
    title: "Identity",
    chapter: "Chapter 5",
    body: (
      <>
        <p>
          Two rules handle <F>=</F>. A path closes if it contains <F>a ≠ a</F> for any name, since nothing differs from
          itself. And when a path contains <F>a = b</F>, an atomic line containing one of the names may be copied with
          that name swapped for the other. Names said to be identical then denote one object in the counterexample.
        </p>
        <p>
          This tool only substitutes in atomic lines and their denials, which is enough to close every tree that should
          close.
        </p>
      </>
    ),
    examples: ["leibniz", "distinct"],
  },
];

function Example({ id, steps, onTry }: { id: string; steps?: number; onTry: (id: string) => void }) {
  const e = example(id);
  const shown = useMemo(() => {
    if (!e) return undefined;
    const r = startArgument(e.premises, e.conclusion);
    return r.ok ? finish(r.tree, steps) : undefined;
  }, [e, steps]);
  if (!e || !shown) return null;
  const premises = shown.tree.premises.map(print).join(", ");
  const conclusion = shown.tree.conclusion ? print(shown.tree.conclusion) : "";
  return (
    <figure className="min-w-0 rounded-md border border-border bg-card p-3" data-testid="tt-learn-example">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4">
        <span>
          <span className="font-semibold">{e.title}</span>{" "}
          <span className="font-serif">
            {premises}
            {premises && " "}∴ {conclusion}
          </span>
        </span>
        <Button
          variant="ghost"
          className="-mr-2 ml-auto min-h-8 px-2 text-sm font-medium text-primary"
          onClick={() => onTry(id)}
          aria-label={`Open “${e.title}” in the tree`}
        >
          Open in the tree
        </Button>
      </figcaption>
      <TreeView
        tree={shown.tree}
        openLeaf={shown.status.kind === "open" ? shown.status.leaf : undefined}
      />
      <p className="font-sans text-sm text-muted-foreground">
        {shown.status.kind === "closed"
          ? "Every path closes: valid."
          : shown.status.kind === "open"
            ? "An open, finished path: invalid."
            : `Still growing after ${shown.tree.steps} steps.`}
      </p>
    </figure>
  );
}

/** The tree method in the order of Jeffrey’s chapters, with examples to open in the tree. */
export function Learn({ onTry }: { onTry: (id: string) => void }) {
  return (
    <div className="max-w-5xl">
      <p className="max-w-prose text-lg">
        Richard Jeffrey’s <i>Formal Logic: Its Scope and Limits</i> builds one method, the truth tree, a chapter at a
        time: first for sentence letters and connectives, then quantifiers, then relations, then identity. These notes
        follow the same order, in our own words, with trees worked by the tool.
      </p>
      <nav aria-label="Topics" className="mt-4">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 font-sans text-sm">
          {LESSONS.map((l) => (
            <li key={l.id}>
              <a className="prose-link" href={`#learn-${l.id}`} onClick={(e) => {
                e.preventDefault();
                document.getElementById(`learn-${l.id}`)?.scrollIntoView();
              }}>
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
              <p className="font-sans text-sm text-muted-foreground">Jeffrey, {l.chapter}</p>
              <div className="mt-2 max-w-prose space-y-3 text-[17px] leading-relaxed">{l.body}</div>
              <div className={l.examples.length > 1 ? "mt-4 grid gap-6 lg:grid-cols-2" : "mt-4 max-w-xl"}>
                {l.examples.map((id) => (
                  <Example key={id} id={id} steps={l.steps} onTry={onTry} />
                ))}
              </div>
            </section>
          </li>
        ))}
      </ol>

      <section aria-labelledby="learn-limits" className="mt-14 max-w-prose space-y-3 text-[17px] leading-relaxed">
        <h2 id="learn-limits" className="text-2xl font-semibold">
          The limits
        </h2>
        <p className="font-sans text-sm text-muted-foreground">Jeffrey, Chapters 6 to 9</p>
        <p>
          The rest of the book adds function symbols, then turns to what the method can’t do. Trees close for every valid
          argument, but no mechanical test can also recognise every invalid one: validity in first-order logic is
          undecidable (Church and Turing, 1936). The book reaches this through Turing machines, which you can run in
          this site’s{" "}
          <a className="prose-link" href="/turing-machine">
            Turing machine
          </a>{" "}
          tool, and ends with Gödel’s incompleteness theorems.
        </p>
        <p className="text-muted-foreground">Functions and finite-model search are planned for a later version of this tool.</p>
      </section>

      <section aria-labelledby="learn-reading" className="mt-14 max-w-prose" data-testid="tt-further-reading">
        <h2 id="learn-reading" className="small-caps-title text-2xl">
          Further reading
        </h2>
        <ul className="mt-3 space-y-2 text-[17px]">
          <li>
            Richard Jeffrey, <i>Formal Logic: Its Scope and Limits</i>, 4th edition, edited by John P. Burgess (Hackett,
            2006). First edition 1967.
          </li>
          <li>
            Raymond Smullyan, <i>First-Order Logic</i> (Springer, 1968). The classic account of analytic tableaux, the
            same idea in a compact form.
          </li>
          <li>
            E. W. Beth, “Semantic Entailment and Formal Derivability” (1955), and Jaakko Hintikka, “Form and Content in
            Quantification Theory” (1955), where the method began.
          </li>
          <li>
            Colin Howson, <i>Logic with Trees</i> (Routledge, 1997). An introductory text built on trees.
          </li>
          <li>
            Graham Priest, <i>An Introduction to Non-Classical Logic</i>, 2nd edition (Cambridge, 2008). Trees for
            modal, many-valued and other logics.
          </li>
        </ul>
      </section>
    </div>
  );
}
