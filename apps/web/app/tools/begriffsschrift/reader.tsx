import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  PART_TWO,
  type Proposition,
  type Rendered,
  type Row,
  checkDerivation,
  proposition,
  render,
  structure,
  usedBy,
} from "@philosophy-tools/engine-begriffsschrift";
import { Button, cn } from "@philosophy-tools/ui";
import { Diagram, ReadingText } from "./parts";

type Shown = Extract<Rendered, { ok: true }>;

const label = "font-sans text-sm font-semibold text-muted-foreground";
const FIRST = 1;
const LAST = PART_TWO.length;

function rendered(formula: string): Shown | undefined {
  const r = render(formula);
  return r.ok ? r : undefined;
}

/** A diagram that can be explored with the keyboard but not edited. */
function Figure({
  formula,
  testId,
  mark,
}: {
  formula: string;
  testId: string;
  /** Node ids to keep highlighted (the parts of a premise that the derivation uses). */
  mark?: string;
}) {
  const shown = useMemo(() => rendered(formula), [formula]);
  const [highlight, setHighlight] = useState<string | undefined>();
  const [selected, setSelected] = useState<string | undefined>();
  if (!shown) return <p className="text-destructive">Can’t draw {formula}.</p>;
  return (
    <div>
      <Diagram
        diagram={shown.diagram}
        items={structure(shown.judgement)}
        description={shown.description}
        highlight={highlight ?? mark}
        onHighlight={setHighlight}
        selected={selected}
        onSelect={setSelected}
        testId={testId}
      />
      <ReadingText reading={shown.tidy} highlight={highlight ?? mark} onHighlight={setHighlight} testId={`${testId}-reading`} />
    </div>
  );
}

function Table({ rows, testId }: { rows: readonly Row[]; testId: string }) {
  if (rows.length === 0) return <p className="font-sans text-sm text-muted-foreground">Used as it stands, with no substitution.</p>;
  return (
    <table className="font-serif text-lg" data-testid={testId}>
      <caption className="sr-only">Substitutions</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">Letter</th>
          <th scope="col">Replaced by</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([from, to]) => (
          <tr key={from}>
            <th scope="row" className="pr-3 text-left font-normal italic">
              {from}
            </th>
            <td className="border-l border-border pl-3">{to}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PropositionLink({ n, onGo }: { n: number; onGo: (n: number) => void }) {
  return (
    <button type="button" className="prose-link font-sans" onClick={() => onGo(n)}>
      ({n})
    </button>
  );
}

function DerivationOf({ p, onGo }: { p: Proposition; onGo: (n: number) => void }) {
  const from = p.from;
  const checked = useMemo(() => checkDerivation(p), [p]);
  const [step, setStep] = useState(3);
  if (!from || !checked) return null;
  const major = proposition(from.major) as Proposition;
  const minor = proposition(from.minor) as Proposition;
  const steps = [
    `Start from proposition ${major.n}.`,
    `Substitute in proposition ${major.n}.`,
    `Proposition ${minor.n}, with its substitutions, is the lowest condition of that instance.`,
    `Detach it: what is left is proposition ${p.n}.`,
  ];
  return (
    <section aria-labelledby="bs-derivation" className="mt-8" data-testid="bs-derivation">
      <h3 id="bs-derivation" className="small-caps-title text-lg">
        How Frege derives it
      </h3>
      <p className="mt-1 max-w-prose text-[15px] text-muted-foreground">
        From <PropositionLink n={major.n} onGo={onGo} /> and <PropositionLink n={minor.n} onGo={onGo} /> by one
        inference: an instance of ({major.n}) is a condition whose subcomponent is an instance of ({minor.n}), so the
        supercomponent follows.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Step through the derivation">
        <Button variant="outline" className="px-3" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
          Previous step
        </Button>
        <Button variant="outline" className="px-3" disabled={step === steps.length - 1} onClick={() => setStep((s) => s + 1)}>
          Next step
        </Button>
        <p className="font-sans text-[15px]" role="status" data-testid="bs-step">
          Step {step + 1} of {steps.length}: {steps[step]}
        </p>
      </div>

      <ol className="mt-4 space-y-6">
        <li>
          <h4 className={label}>
            Proposition {major.n}
            {from.majorTable.length > 0 && step >= 1 ? ", with substitutions" : ""}
          </h4>
          {step >= 1 && (
            <div className="mt-2">
              <Table rows={from.majorTable} testId="bs-major-table" />
            </div>
          )}
          <div className="mt-2">
            <Figure
              formula={step >= 1 ? checked.majorInstance : major.formula}
              testId="bs-major"
              mark={step === 2 ? "0.1" : step === 3 ? "0.0" : undefined}
            />
          </div>
        </li>
        {step >= 2 && (
          <li>
            <h4 className={label}>
              Proposition {minor.n}
              {from.minorTable.length > 0 ? ", with substitutions" : ""}
            </h4>
            <div className="mt-2">
              <Table rows={from.minorTable} testId="bs-minor-table" />
            </div>
            <div className="mt-2">
              <Figure formula={checked.minorInstance} testId="bs-minor" />
            </div>
          </li>
        )}
        {step >= 3 && (
          <li>
            <h4 className={label}>Therefore, proposition {p.n}</h4>
            <div className="mt-2 border-t-2 border-foreground pt-2">
              <Figure formula={p.formula} testId="bs-conclusion" />
            </div>
          </li>
        )}
      </ol>
      {!checked.ok && <p className="mt-3 text-destructive">This derivation doesn’t check: {checked.message}</p>}
    </section>
  );
}

/** Frege's Part II, one proposition at a time, with the derivation of each. */
export function Reader({ n, onGo, onEdit }: { n: number; onGo: (n: number) => void; onEdit: (formula: string) => void }) {
  const p = proposition(n) ?? (PART_TWO[0] as Proposition);
  const later = usedBy(p.n);

  // The key handler reads the latest proposition from a ref set before paint, so a key pressed
  // right after a move never acts on the proposition shown before it.
  const latest = useRef({ n: p.n, onGo });
  useLayoutEffect(() => {
    latest.current = { n: p.n, onGo };
  });

  useEffect(() => {
    function onKey(e: globalThis.KeyboardEvent) {
      const { n: current, onGo: go } = latest.current;
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // Diagrams and the tab bar use the arrow keys themselves.
      if (t && (t.closest("input, select, textarea, [role=tree], [role=tablist]") || t.isContentEditable)) return;
      if (e.key === "ArrowRight" && current < LAST) {
        e.preventDefault();
        go(current + 1);
      } else if (e.key === "ArrowLeft" && current > FIRST) {
        e.preventDefault();
        go(current - 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section aria-labelledby="bs-reader" data-testid="bs-reader">
      <h2 id="bs-reader" className="text-2xl font-semibold">
        Begriffsschrift, Part II
      </h2>
      <p className="mt-1 max-w-prose text-[15px] text-muted-foreground">
        Frege’s propositions 1 to 68, each derived from earlier ones. Step through a derivation to see the substitutions
        and the inference. Use the left and right arrow keys for the previous and next proposition.
      </p>

      <nav aria-label="Propositions" className="mt-4">
        <ol className="flex flex-wrap gap-1">
          {PART_TWO.map((q) => (
            <li key={q.n}>
              <button
                type="button"
                className={cn(
                  "min-h-9 min-w-9 rounded-md border px-1 font-sans text-sm",
                  q.n === p.n ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:bg-muted",
                  q.axiom && q.n !== p.n && "font-bold text-primary",
                )}
                aria-current={q.n === p.n ? "true" : undefined}
                aria-label={`Proposition ${q.n}${q.axiom ? ", a basic judgement" : ""}`}
                onClick={() => onGo(q.n)}
              >
                {q.n}
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-1 font-sans text-sm text-muted-foreground">Bold numbers are Frege’s nine basic judgements.</p>
      </nav>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Button variant="outline" disabled={p.n === FIRST} onClick={() => onGo(p.n - 1)} aria-keyshortcuts="ArrowLeft">
          Previous
        </Button>
        <Button variant="outline" disabled={p.n === LAST} onClick={() => onGo(p.n + 1)} aria-keyshortcuts="ArrowRight">
          Next
        </Button>
        <Button variant="outline" onClick={() => onEdit(p.formula)}>
          Open in the editor
        </Button>
      </div>

      <article className="mt-6" aria-labelledby="bs-prop-title">
        <h3 id="bs-prop-title" className="text-3xl font-semibold" data-testid="bs-prop-title">
          Proposition {p.n}
        </h3>
        <p className="font-sans text-sm text-muted-foreground">
          Page {p.page} of the 1879 edition{p.axiom ? " · one of the nine basic judgements" : ""}
        </p>
        <div className="mt-3">
          <Figure formula={p.formula} testId="bs-prop" />
        </div>
        {p.axiom ? (
          <p className="mt-6 max-w-prose text-muted-foreground">
            A basic judgement: Frege takes it without derivation.
          </p>
        ) : (
          <DerivationOf key={p.n} p={p} onGo={onGo} />
        )}
        <p className="mt-6 font-sans text-[15px]" data-testid="bs-used-by">
          {later.length === 0 ? (
            "No later proposition in Part II uses it."
          ) : (
            <>
              Used in{" "}
              {later.map((m, i) => (
                <span key={m}>
                  {i > 0 && ", "}
                  <PropositionLink n={m} onGo={onGo} />
                </span>
              ))}
              .
            </>
          )}
        </p>
      </article>

      <p className="mt-8 max-w-prose text-[15px] text-muted-foreground">
        The propositions, their pages and their premises follow the transcription of Part II in{" "}
        <a className="prose-link" href="https://github.com/metamath/set.mm">
          Metamath’s set.mm
        </a>{" "}
        (public domain), and every derivation here is checked by this tool. The letters are renamed in order of use, so
        they may differ from Frege’s.
      </p>
    </section>
  );
}
