import { type ReactNode, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  DEFAULT_EXAMPLE,
  DEFAULT_LIMIT,
  GROUPS,
  type Interpretation,
  type Tree,
  applyIdentity,
  applyRule,
  applyUniversal,
  example,
  examples,
  finish,
  isCounterexample,
  nextStep,
  readInterpretation,
  ruleFor,
  startArgument,
  status,
} from "@philosophy-tools/engine-truth-trees";
import { Button, Input } from "@philosophy-tools/ui";
import { ToolHeader } from "~/components/tool-header";
import { Learn } from "./learn";
import { manifest } from "./manifest";
import { decodeShare, encodeShare } from "./share";
import { TreeView } from "./tree-view";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

type View = "tree" | "learn";
const VIEWS: [View, string][] = [
  ["tree", "Tree"],
  ["learn", "Learn"],
];

const label = "font-sans text-sm font-semibold text-muted-foreground";
const select = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";
const SYMBOLS: [string, string][] = [
  ["¬", "not"],
  ["∧", "and"],
  ["∨", "or"],
  ["→", "if–then"],
  ["↔", "if and only if"],
  ["∀", "for all"],
  ["∃", "there is"],
  ["=", "is identical to"],
  ["≠", "is not identical to"],
];

const initial = example(DEFAULT_EXAMPLE) ?? (examples[0] as (typeof examples)[number]);
const noSubscribe = () => () => {};

function viewOf(hash: string): View {
  return hash === "#learn" ? "learn" : "tree";
}

/** One line per premise; blank lines are ignored. */
function premiseLines(text: string): string[] {
  return text.split("\n");
}

function Counterexample({ model }: { model: Interpretation }) {
  const letters = Object.entries(model.letters);
  return (
    <dl className="mt-2 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 font-serif text-[17px]" data-testid="tt-model">
      {letters.length > 0 && (
        <>
          <dt className={label}>Sentence letters</dt>
          <dd>{letters.map(([l, v]) => `${l} ${v ? "true" : "false"}`).join(", ")}</dd>
        </>
      )}
      {model.domain.length > 0 && (
        <>
          <dt className={label}>Domain</dt>
          <dd>
            {"{"}
            {model.domain.map((_, i) => i + 1).join(", ")}
            {"}"}
          </dd>
          <dt className={label}>Names</dt>
          <dd>{model.domain.flatMap((names, i) => names.map((n) => `${n} = ${i + 1}`)).join(", ")}</dd>
          {model.extensions.map((e) => (
            <div key={`${e.pred}/${e.arity}`} className="contents">
              <dt className={label}>{e.pred}</dt>
              <dd>
                {"{"}
                {e.tuples.map((t) => (t.length === 1 ? String(t[0]) : `⟨${t.join(", ")}⟩`)).join(", ")}
                {"}"}
              </dd>
            </div>
          ))}
        </>
      )}
    </dl>
  );
}

export default function TruthTrees() {
  const [exampleId, setExampleId] = useState(initial.id);
  const [premisesText, setPremisesText] = useState(initial.premises.join("\n"));
  const [conclusion, setConclusion] = useState(initial.conclusion);
  const argument = useMemo(() => startArgument(premiseLines(premisesText), conclusion), [premisesText, conclusion]);
  const [history, setHistory] = useState<Tree[]>(() => (argument.ok ? [argument.tree] : []));
  const [stoppedAtLimit, setStoppedAtLimit] = useState(false);
  const [choosing, setChoosing] = useState<number | undefined>();
  const [message, setMessage] = useState<string | undefined>();
  const lastField = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const premisesRef = useRef<HTMLTextAreaElement>(null);
  const conclusionRef = useRef<HTMLInputElement>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const view: View = hydrated ? viewOf(location.hash) : "tree";

  // A new argument starts a new tree; while the text has an error, the last tree stays.
  const [argumentFor, setArgumentFor] = useState(argument);
  if (argument !== argumentFor) {
    setArgumentFor(argument);
    if (argument.ok) {
      setHistory([argument.tree]);
      setStoppedAtLimit(false);
      setChoosing(undefined);
    }
  }

  useEffect(() => {
    let live = true;
    decodeShare(window.location.hash).then((shared) => {
      if (!live || !shared) return;
      setExampleId("");
      setPremisesText(shared.premises.join("\n"));
      setConclusion(shared.conclusion);
      setMessage("Opened the argument from this link.");
    });
    return () => {
      live = false;
    };
  }, []);

  const tree = history[history.length - 1];
  const state = tree ? status(tree) : undefined;
  const openLeaf = state?.kind === "open" ? state.leaf : undefined;
  const model = useMemo(
    () => (tree && openLeaf !== undefined ? readInterpretation(tree, openLeaf) : undefined),
    [tree, openLeaf],
  );
  const hasConclusion = conclusion.trim() !== "";
  const choosingInfo = tree && choosing !== undefined ? ruleFor(tree, choosing) : undefined;

  function push(next: Tree, text: string) {
    setHistory((h) => [...h, next]);
    setMessage(text);
    setChoosing(undefined);
  }

  function choose(id: number) {
    if (!tree) return;
    const info = ruleFor(tree, id);
    if (!info) return;
    if (info.kind === "all") {
      setChoosing(id);
      setMessage(`Choose a name to instantiate line ${tree.nodes[id]?.line} with.`);
      return;
    }
    const done = info.kind === "identity" ? applyIdentity(tree, id) : applyRule(tree, id);
    if (done) push(done.tree, done.message);
  }

  function instantiate(name: string) {
    if (!tree || choosing === undefined) return;
    const done = applyUniversal(tree, choosing, name);
    if (done) push(done.tree, done.message);
    else {
      setMessage(`Every open path through that line already has the instance for ${name}.`);
      setChoosing(undefined);
    }
  }

  function step() {
    if (!tree) return;
    const done = nextStep(tree);
    if (done) push(done.tree, done.message);
  }

  function runToEnd() {
    if (!tree) return;
    const r = finish(tree, tree.steps + DEFAULT_LIMIT);
    setStoppedAtLimit(r.stoppedAtLimit);
    push(
      r.tree,
      r.stoppedAtLimit ? `Stopped after ${DEFAULT_LIMIT} more steps.` : `Done in ${r.tree.steps - tree.steps} steps.`,
    );
  }

  function undo() {
    if (history.length < 2) return;
    setHistory((h) => h.slice(0, -1));
    setStoppedAtLimit(false);
    setChoosing(undefined);
    setMessage("Undone.");
  }

  function restart() {
    setHistory((h) => h.slice(0, 1));
    setStoppedAtLimit(false);
    setChoosing(undefined);
    setMessage("Started over.");
  }

  function load(id: string, why: string) {
    const e = example(id);
    if (!e) return;
    setExampleId(id);
    setPremisesText(e.premises.join("\n"));
    setConclusion(e.conclusion);
    setMessage(why);
  }

  function chooseView(v: View) {
    if (v === view) return;
    navigate({ hash: v === "learn" ? "learn" : "" });
  }

  function insert(sym: string) {
    const el = lastField.current ?? conclusionRef.current;
    if (!el) return;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const value = el.value.slice(0, start) + sym + el.value.slice(end);
    if (el === premisesRef.current) setPremisesText(value);
    else setConclusion(value);
    setExampleId("");
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + sym.length, start + sym.length);
    });
  }

  async function copyLink() {
    const fragment = await encodeShare({ premises: premiseLines(premisesText).filter((p) => p.trim()), conclusion });
    const url = `${window.location.origin}${window.location.pathname}#${fragment}`;
    navigate({ hash: fragment }, { replace: true, preventScrollReset: true });
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied. Anyone who opens it gets this argument.");
    } catch {
      setMessage("The link is in the address bar.");
    }
  }

  const errors = argument.ok ? [] : argument.errors;
  const premiseError = errors.find((e) => e.field !== "conclusion");
  const conclusionError = errors.find((e) => e.field === "conclusion");

  let verdict: ReactNode = null;
  if (tree && state) {
    if (state.kind === "closed") {
      verdict = (
        <p>
          <b>Every path is closed.</b>{" "}
          {hasConclusion
            ? "So the argument is valid: no interpretation makes the premises true and the conclusion false."
            : "So the sentences can’t all be true together: the set is inconsistent."}
        </p>
      );
    } else if (state.kind === "open" && model) {
      const checked = isCounterexample(tree, model);
      verdict = (
        <>
          <p>
            <b>The highlighted path is open and finished.</b>{" "}
            {hasConclusion
              ? "So the argument is invalid. The path describes a counterexample: an interpretation that makes the premises true and the conclusion false."
              : "So the sentences can all be true together. The path describes an interpretation that makes them all true."}
          </p>
          <Counterexample model={model} />
          <p className="mt-2 font-sans text-sm text-muted-foreground" data-testid="tt-checked">
            {checked
              ? `Checked: under this interpretation ${hasConclusion ? "every premise is true and the conclusion is false" : "every sentence is true"}.`
              : "This interpretation failed its check, which is a bug in the tool. Please report it."}
          </p>
        </>
      );
    } else if (stoppedAtLimit) {
      verdict = (
        <p>
          <b>Still growing after {tree.steps} steps.</b> Some trees never end. This one may go on forever, in which case
          its endless open path describes an infinite counterexample. No procedure can tell, for every tree, whether it
          will end; see the Learn tab. You can keep going with Finish.
        </p>
      );
    } else {
      verdict = (
        <p className="text-muted-foreground">
          Click a line to apply its rule, or use Next step to let the tool choose. Lines with a ✓ are done.
        </p>
      );
    }
  }

  return (
    <div data-testid="tt-root" data-hydrated={hydrated ? "true" : undefined}>
      <ToolHeader tool={manifest} />

      <div role="tablist" aria-label="Views" className="mb-6 flex gap-1 border-b border-border">
        {VIEWS.map(([v, name], i) => (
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
                ? "-mb-px min-h-11 rounded-t-md border border-b-0 border-border bg-background px-3 font-sans text-[15px] font-semibold sm:px-4"
                : "min-h-11 px-3 font-sans text-[15px] text-muted-foreground hover:text-foreground sm:px-4"
            }
            onClick={() => chooseView(v)}
            onKeyDown={(e) => {
              const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (by === 0) return;
              const next = VIEWS[(i + by + VIEWS.length) % VIEWS.length]?.[0] ?? v;
              chooseView(next);
              document.getElementById(`tt-tab-${next}`)?.focus();
            }}
          >
            {name}
          </button>
        ))}
      </div>

      {view === "learn" && (
        <div role="tabpanel" id="tt-panel-learn" aria-labelledby="tt-tab-learn">
          <Learn
            onTry={(id) => {
              load(id, "Opened the example.");
              chooseView("tree");
              window.scrollTo({ top: 0 });
            }}
          />
        </div>
      )}

      {view === "tree" && (
        <div role="tabpanel" id="tt-panel-tree" aria-labelledby="tt-tab-tree" className="space-y-5">
          <section aria-labelledby="tt-argument" className="space-y-3">
            <h2 id="tt-argument" className="sr-only">
              Argument
            </h2>
            <label className="flex max-w-md flex-col gap-1">
              <span className={label}>Example</span>
              <select
                className={select}
                value={exampleId}
                onChange={(e) => load(e.target.value, "Loaded the example.")}
              >
                {exampleId === "" && <option value="">Your argument</option>}
                {GROUPS.map((g) => (
                  <optgroup key={g} label={g}>
                    {examples
                      .filter((e) => e.group === g)
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.title}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className={label}>Premises, one per line</span>
                <textarea
                  ref={premisesRef}
                  className="min-h-24 rounded-md border border-input bg-card px-3 py-2 font-serif text-lg"
                  rows={Math.max(3, premiseLines(premisesText).length)}
                  value={premisesText}
                  onFocus={(e) => (lastField.current = e.currentTarget)}
                  onChange={(e) => {
                    setPremisesText(e.target.value);
                    setExampleId("");
                  }}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoComplete="off"
                  aria-invalid={premiseError ? true : undefined}
                  aria-describedby="tt-premise-error"
                  data-testid="tt-premises"
                />
                <span id="tt-premise-error" className="min-h-5 font-sans text-sm text-destructive" data-testid="tt-premise-error">
                  {premiseError &&
                    `Premise ${(premiseError.field as number) + 1}, column ${premiseError.error.column}: ${premiseError.error.message}`}
                </span>
              </label>
              <label className="flex flex-col gap-1">
                <span className={label}>Conclusion (leave blank to test the premises for consistency)</span>
                <Input
                  ref={conclusionRef}
                  className="font-serif text-lg"
                  value={conclusion}
                  onFocus={(e) => (lastField.current = e.currentTarget)}
                  onChange={(e) => {
                    setConclusion(e.target.value);
                    setExampleId("");
                  }}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoComplete="off"
                  aria-invalid={conclusionError ? true : undefined}
                  aria-describedby="tt-conclusion-error"
                  data-testid="tt-conclusion"
                />
                <span id="tt-conclusion-error" className="min-h-5 font-sans text-sm text-destructive" data-testid="tt-conclusion-error">
                  {conclusionError &&
                    (conclusion.trim() === ""
                      ? conclusionError.error.message
                      : `Column ${conclusionError.error.column}: ${conclusionError.error.message}`)}
                </span>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Insert a symbol">
              {SYMBOLS.map(([s, name]) => (
                <Button
                  key={s}
                  variant="outline"
                  className="min-h-9 min-w-9 px-2 font-serif text-lg"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insert(s)}
                  aria-label={`Insert ${name}`}
                  title={name}
                >
                  {s}
                </Button>
              ))}
              <span className="ml-2 font-sans text-sm text-muted-foreground">
                Capitals for sentence letters and predicates, a–t for names, u–z for variables. ASCII works too: ~ &amp; | -&gt;
                &lt;-&gt;.
              </span>
            </div>
          </section>

          <section aria-labelledby="tt-tree-title" className="space-y-3">
            <h2 id="tt-tree-title" className="small-caps-title text-xl">
              Tree
            </h2>
            <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Grow the tree">
              <Button onClick={step} disabled={!tree || state?.kind !== "growing"}>
                Next step
              </Button>
              <Button variant="outline" onClick={runToEnd} disabled={!tree || state?.kind !== "growing"}>
                Finish
              </Button>
              <Button variant="ghost" onClick={undo} disabled={history.length < 2}>
                Undo
              </Button>
              <Button variant="ghost" onClick={restart} disabled={history.length < 2}>
                Start over
              </Button>
              <Button variant="ghost" className="ml-auto" onClick={copyLink}>
                Copy link
              </Button>
            </div>
            {choosing !== undefined && choosingInfo?.kind === "all" && tree && (
              <div className="flex flex-wrap items-center gap-1 font-sans text-sm" role="group" aria-label="Choose a name">
                <span className="mr-1 text-muted-foreground">Instantiate line {tree.nodes[choosing]?.line} with</span>
                {[...choosingInfo.names, choosingInfo.fresh].map((n) => (
                  <Button key={n} variant="outline" className="min-h-9 px-3 font-serif text-lg" onClick={() => instantiate(n)}>
                    {n}
                    {n === choosingInfo.fresh && <span className="ml-1 font-sans text-xs text-muted-foreground">(new)</span>}
                  </Button>
                ))}
                <Button variant="ghost" className="min-h-9 px-2" onClick={() => setChoosing(undefined)}>
                  Cancel
                </Button>
              </div>
            )}
            <p className="min-h-6 font-sans text-sm text-muted-foreground" role="status" data-testid="tt-message">
              {message}
            </p>
            <div className={`rounded-md border border-border bg-card ${argument.ok ? "" : "opacity-60"}`}>
              {tree && (
                <TreeView
                  tree={tree}
                  onChoose={state?.kind === "growing" ? choose : undefined}
                  selected={choosing}
                  openLeaf={openLeaf}
                />
              )}
            </div>
            <div className="max-w-prose text-[17px]" data-testid="tt-verdict">
              {verdict}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
