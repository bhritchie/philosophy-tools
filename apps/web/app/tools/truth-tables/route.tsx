import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  DEFAULT_EXAMPLE,
  EXAMPLES,
  type Item,
  MAX_FUNCTION_LETTERS,
  NOTATIONS,
  type NotationId,
  type RowOrder,
  analyse,
  canonicalCNF,
  canonicalDNF,
  displayLetter,
  example,
  parseProblem,
  print,
  rowValues,
  shortestDNF,
  twoPlace,
} from "@philosophy-tools/engine-truth-tables";
import { Button, cn } from "@philosophy-tools/ui";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import { Learn, type TryIt } from "./learn";
import { F, MAX_SHOWN_LETTERS, Sym, TruthTable, Verdicts, card, label, select, show } from "./parts";
import { DEFAULT_SETTINGS, type Layout, type Settings, type View, VIEWS, type Values, decodeShare, encodeShare, viewOf } from "./share";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

const VIEW_NAMES: Record<View, string> = { learn: "Learn", table: "Table", find: "Find a formula" };
const LAYOUTS: { value: Layout; label: string }[] = [
  { value: "under", label: "Values under each connective" },
  { value: "formulas", label: "One column per formula" },
  { value: "subformulas", label: "A column per subformula" },
];
const SYMBOLS: [string, string][] = [
  ["¬", "not"],
  ["∧", "and"],
  ["∨", "or"],
  ["→", "if–then"],
  ["↔", "if and only if"],
  ["⊕", "exclusive or"],
  ["↑", "not both"],
  ["↓", "neither–nor"],
  ["⊤", "true"],
  ["⊥", "false"],
  ["∴", "therefore"],
  ["⊨", "entails"],
];
const GROUPS = [...new Set(EXAMPLES.map((e) => e.group))];
const FIND_LETTERS = ["p", "q", "r", "s"];
const noSubscribe = () => () => {};
const initialText = example(DEFAULT_EXAMPLE)?.text ?? "p → q\np\n∴ q";

export default function TruthTables() {
  const location = useLocation();
  const navigate = useNavigate();
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const view: View = hydrated ? viewOf(location.hash) : "learn";

  const [text, setText] = useState(initialText);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [findLetters, setFindLetters] = useState(2);
  const [outputs, setOutputs] = useState("FTTF");
  const [message, setMessage] = useState<string | undefined>();
  const input = useRef<HTMLTextAreaElement>(null);

  // Open a shared state from the URL fragment.
  useEffect(() => {
    let live = true;
    decodeShare(window.location.hash).then((shared) => {
      if (!live || !shared) return;
      if (shared.text) setText(shared.text);
      setSettings({ layout: shared.layout, values: shared.values, order: shared.order, notation: shared.notation });
      setFindLetters(shared.letters);
      setOutputs(shared.outputs);
      setMessage("Opened the link’s settings.");
    });
    return () => {
      live = false;
    };
  }, []);

  const problem = useMemo(() => parseProblem(text), [text]);
  // Keep the last good table while the input has errors.
  const [items, setItems] = useState<Item[]>(() => {
    const p = parseProblem(initialText);
    return p.ok ? p.items : [];
  });
  if (problem.ok && problem.items !== items) setItems(problem.items);
  const result = useMemo(() => analyse(items, settings.order), [items, settings.order]);

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((s) => ({ ...s, [key]: value }));
  }

  function chooseView(v: View) {
    if (v === view) return;
    setMessage(undefined);
    navigate({ hash: v === "learn" ? "" : v });
  }

  async function copyLink() {
    const fragment = await encodeShare(view, { ...settings, text, letters: findLetters, outputs });
    navigate({ hash: fragment }, { replace: true, preventScrollReset: true });
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#${fragment}`);
      setMessage("Link copied. Anyone who opens it gets this tab and these inputs.");
    } catch {
      setMessage("The link is in the address bar.");
    }
  }

  function tryIt(t: TryIt) {
    if (t.view === "table") {
      setText(t.text);
      if (t.layout) set("layout", t.layout);
    } else {
      setFindLetters(t.letters);
      setOutputs(t.outputs);
    }
    setMessage(undefined);
    navigate({ hash: t.view });
    window.scrollTo({ top: 0 });
  }

  function insert(symbol: string) {
    const el = input.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText(text.slice(0, start) + symbol + text.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + symbol.length, start + symbol.length);
    });
  }

  const currentExample = EXAMPLES.find((e) => e.text === text);

  const toolbar = (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" onClick={copyLink}>
        Copy link
      </Button>
      {message && (
        <p className="font-sans text-[15px]" role="status" data-testid="tt-message">
          {message}
        </p>
      )}
    </div>
  );

  return (
    <div>
      <ToolHeader tool={manifest} />

      <div role="tablist" aria-label="Views" className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
        {VIEWS.map((v, i) => (
          <button
            key={v}
            type="button"
            role="tab"
            id={`tt-tab-${v}`}
            aria-selected={view === v}
            aria-controls={`tt-panel-${v}`}
            tabIndex={view === v ? 0 : -1}
            className={
              view === v
                ? "-mb-px min-h-11 shrink-0 rounded-t-md border border-b-0 border-border bg-background px-3 font-sans text-[15px] font-semibold sm:px-4"
                : "min-h-11 shrink-0 px-3 font-sans text-[15px] text-muted-foreground hover:text-foreground sm:px-4"
            }
            onClick={() => chooseView(v)}
            onKeyDown={(e) => {
              const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (by === 0) return;
              const next = VIEWS[(i + by + VIEWS.length) % VIEWS.length] ?? v;
              chooseView(next);
              document.getElementById(`tt-tab-${next}`)?.focus();
            }}
          >
            {VIEW_NAMES[v]}
          </button>
        ))}
      </div>

      {view === "learn" && (
        <div role="tabpanel" id="tt-panel-learn" aria-labelledby="tt-tab-learn">
          <Learn onTry={tryIt} />
        </div>
      )}

      {view === "table" && (
        <div role="tabpanel" id="tt-panel-table" aria-labelledby="tt-tab-table" className="space-y-5">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1">
              <span className={label}>Example</span>
              <select
                className={select}
                value={currentExample?.id ?? ""}
                onChange={(e) => {
                  const ex = example(e.target.value);
                  if (ex) setText(ex.text);
                }}
                data-testid="tt-example"
              >
                {!currentExample && <option value="">Your formulas</option>}
                {GROUPS.map((g) => (
                  <optgroup key={g} label={g}>
                    {EXAMPLES.filter((e) => e.group === g).map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            {toolbar}
          </div>
          {currentExample && <p className="max-w-prose text-muted-foreground">{currentExample.note}</p>}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_1fr]">
            <div className="space-y-2">
              <label htmlFor="tt-input" className={label}>
                Formulas, one per line
              </label>
              <textarea
                id="tt-input"
                ref={input}
                className="block min-h-40 w-full rounded-md border border-input bg-card p-3 font-serif text-lg leading-relaxed"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-invalid={!problem.ok}
                aria-describedby="tt-help tt-errors"
              />
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Insert a symbol">
                {SYMBOLS.map(([s, name]) => (
                  <Button
                    key={s}
                    type="button"
                    variant="outline"
                    className="min-h-9 min-w-9 px-2 font-serif text-lg"
                    aria-label={`Insert ${name}`}
                    title={name}
                    onClick={() => insert(s)}
                  >
                    <Sym text={s} />
                  </Button>
                ))}
              </div>
              <p id="tt-help" className="font-sans text-sm text-muted-foreground">
                Several formulas are compared for equivalence and consistency. To test an argument, put the conclusion on
                a last line starting with ∴, or write a sequent such as <F>p → q, p ⊨ q</F>. ASCII works too:{" "}
                <F>~ &amp; v -&gt; &lt;-&gt;</F>.
              </p>
              <ul id="tt-errors" className="space-y-1 font-sans text-sm text-destructive" data-testid="tt-errors">
                {!problem.ok &&
                  problem.errors.map((e, i) => (
                    <li key={i}>
                      {problem.errors.length > 1 || text.includes("\n") ? `Line ${e.line}, column ${e.column}` : `Column ${e.column}`}:{" "}
                      {e.message}.
                    </li>
                  ))}
                {!problem.ok && items.length > 0 && <li className="text-muted-foreground">Showing the last table that worked.</li>}
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="small-caps-title">What the table shows</h2>
              {result.ok ? (
                <Verdicts items={items} analysis={result.analysis} notation={settings.notation} order={settings.order} />
              ) : (
                <p data-testid="tt-limit">{result.reason}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1">
              <span className={label}>Layout</span>
              <select
                className={select}
                value={settings.layout}
                onChange={(e) => set("layout", e.target.value as Layout)}
                data-testid="tt-layout"
              >
                {LAYOUTS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className={label}>Notation</span>
              <select
                className={select}
                value={settings.notation}
                onChange={(e) => set("notation", e.target.value as NotationId)}
                data-testid="tt-notation"
              >
                {NOTATIONS.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className={label}>Values</span>
              <select className={select} value={settings.values} onChange={(e) => set("values", e.target.value as Values)}>
                <option value="TF">T and F</option>
                <option value="10">1 and 0</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className={label}>Rows</span>
              <select className={select} value={settings.order} onChange={(e) => set("order", e.target.value as RowOrder)}>
                <option value="true-first">True first</option>
                <option value="false-first">False first</option>
              </select>
            </label>
          </div>

          {result.ok && result.analysis.letters.length <= MAX_SHOWN_LETTERS && (
            <TruthTable items={items} analysis={result.analysis} settings={settings} />
          )}
          {result.ok && result.analysis.letters.length > MAX_SHOWN_LETTERS && (
            <p className="text-muted-foreground" data-testid="tt-too-big">
              With {result.analysis.letters.length} sentence letters the table has {result.analysis.rows.toLocaleString("en")}{" "}
              rows, too many to show; the verdicts above still cover every row. The table is shown for up to{" "}
              {MAX_SHOWN_LETTERS} letters.
            </p>
          )}
        </div>
      )}

      {view === "find" && (
        <div role="tabpanel" id="tt-panel-find" aria-labelledby="tt-tab-find" className="space-y-5">
          <FindFormula
            letters={findLetters}
            outputs={outputs}
            settings={settings}
            onLetters={(k) => {
              setFindLetters(k);
              setOutputs("F".repeat(2 ** k));
            }}
            onOutputs={setOutputs}
            onOpen={(t) => {
              setText(t);
              set("layout", "formulas");
              chooseView("table");
            }}
            toolbar={toolbar}
          />
        </div>
      )}
    </div>
  );
}

function FindFormula({
  letters,
  outputs,
  settings,
  onLetters,
  onOutputs,
  onOpen,
  toolbar,
}: {
  letters: number;
  outputs: string;
  settings: Settings;
  onLetters: (k: number) => void;
  onOutputs: (o: string) => void;
  onOpen: (text: string) => void;
  toolbar: React.ReactNode;
}) {
  const names = FIND_LETTERS.slice(0, letters);
  const column = outputs.split("").map((c) => c === "T");
  const n = settings.notation;
  const forms = useMemo(() => {
    const shortest = shortestDNF(names, column, settings.order);
    return {
      shortest,
      dnf: canonicalDNF(names, column, settings.order),
      cnf: canonicalCNF(names, column, settings.order),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outputs, letters, settings.order]);
  const named = letters === 2 ? twoPlace(column, settings.order) : undefined;

  const flip = (r: number) => onOutputs(outputs.slice(0, r) + (outputs[r] === "T" ? "F" : "T") + outputs.slice(r + 1));

  return (
    <>
      <p className="max-w-prose text-muted-foreground">
        Set the output column, and get formulas that have exactly that column. Any column can be matched, which is
        what it means for <F>¬</F>, <F>∧</F> and <F>∨</F> to be expressively complete.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className={label}>Sentence letters</span>
          <select
            className={select}
            value={letters}
            onChange={(e) => onLetters(Number(e.target.value))}
            data-testid="tt-find-letters"
          >
            {Array.from({ length: MAX_FUNCTION_LETTERS }, (_, i) => i + 1).map((k) => (
              <option key={k} value={k}>
                {k} ({FIND_LETTERS.slice(0, k).join(", ")})
              </option>
            ))}
          </select>
        </label>
        <Button variant="outline" onClick={() => onOutputs("F".repeat(outputs.length))}>
          All false
        </Button>
        <Button variant="outline" onClick={() => onOutputs("T".repeat(outputs.length))}>
          All true
        </Button>
        <Button variant="outline" onClick={() => onOutputs(outputs.replace(/[TF]/g, (c) => (c === "T" ? "F" : "T")))}>
          Negate
        </Button>
        {toolbar}
      </div>

      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <div className="self-start overflow-x-auto rounded-lg border border-border bg-card">
          <table className="font-serif text-[17px]" data-testid="tt-find-table">
            <caption className="sr-only">Output column: press a value to switch it between true and false.</caption>
            <thead>
              <tr>
                <th scope="col" className="px-2 py-1">
                  <span className="sr-only">Row</span>
                </th>
                {names.map((l, j) => (
                  <th key={l} scope="col" className={cn("px-3 py-1", j === 0 && "border-l border-border")}>
                    {l}
                  </th>
                ))}
                <th scope="col" className="border-l border-border px-3 py-1 font-sans text-sm font-semibold">
                  Output
                </th>
              </tr>
            </thead>
            <tbody>
              {column.map((out, r) => {
                const values = rowValues(r, letters, settings.order);
                return (
                  <tr key={r} className="border-t border-border">
                    <th scope="row" className="px-2 py-1 text-right font-sans text-xs font-normal text-muted-foreground">
                      {r + 1}
                    </th>
                    {values.map((v, j) => (
                      <td key={j} className={cn("px-3 py-1 text-center", j === 0 && "border-l border-border")}>
                        {show(v, settings.values)}
                      </td>
                    ))}
                    <td className="border-l border-border px-2 py-0.5 text-center">
                      <button
                        type="button"
                        className={cn(
                          "min-h-9 min-w-11 rounded-md border font-serif text-[17px] font-bold",
                          out ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background",
                        )}
                        aria-pressed={out}
                        aria-label={`Row ${r + 1} output: ${out ? "true" : "false"}`}
                        onClick={() => flip(r)}
                        data-testid={`tt-out-${r + 1}`}
                      >
                        {show(out, settings.values)}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-4">
          {named && (
            <p data-testid="tt-find-name" className="text-lg">
              This is <strong>{named.name}</strong>
              {named.aka ? `, also called ${named.aka}` : ""}: <F>{print(named.formula, n)}</F>.
            </p>
          )}
          <dl className="space-y-3">
            {(
              [
                ["shortest", "A shortest formula in disjunctive normal form", "Fewest disjuncts, then fewest letters."],
                ["dnf", "Disjunctive normal form", "One disjunct for each row that comes out true."],
                ["cnf", "Conjunctive normal form", "One conjunct ruling out each row that comes out false."],
              ] as const
            ).map(([key, title, note]) => (
              <div key={key} className={card}>
                <dt className="font-sans text-sm font-semibold">{title}</dt>
                <dd className="mt-1 font-serif text-lg break-words" data-testid={`tt-find-${key}`}>
                  <Sym text={print(forms[key], n)} />
                </dd>
                <dd className="mt-1 font-sans text-sm text-muted-foreground">{note}</dd>
              </div>
            ))}
          </dl>
          <Button
            variant="outline"
            onClick={() => onOpen([forms.shortest, forms.dnf, forms.cnf].map((f) => print(f)).join("\n"))}
          >
            Check all three in the table
          </Button>
          <p className="font-sans text-sm text-muted-foreground">
            Letters: {names.map(displayLetter).join(", ")}. Rows follow the order set on the Table tab.
          </p>
        </div>
      </div>
    </>
  );
}
