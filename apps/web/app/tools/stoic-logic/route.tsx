import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  EXAMPLES,
  HISTORIES,
  type Moment,
  PRESETS,
  VIEWS as CONDITIONAL_VIEWS,
  check,
  diodorus,
  parseArgument,
  philo,
} from "@philosophy-tools/engine-stoic-logic";
import { Button, Input } from "@philosophy-tools/ui";
import { Info } from "~/components/info";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import { Learn, type TryIt } from "./learn";
import {
  AnalysisTree,
  STYLES,
  type Style,
  TruthMark,
  card,
  label,
  select,
  verdictExplanation,
  verdictTitle,
  verdictTone,
} from "./parts";
import { MAX_MOMENTS, type View, VIEWS, decodeShare, encodeShare, viewOf } from "./share";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

const VIEW_NAMES: Record<View, string> = {
  learn: "Learn",
  analyse: "Analyse",
  conditionals: "Conditionals",
};

const SYMBOLS: [string, string][] = [
  ["¬", "not"],
  ["∧", "and"],
  ["⊻", "either–or (Stoic, exclusive)"],
  ["∨", "or (inclusive)"],
  ["→", "if–then"],
  ["∴", "therefore"],
];

const noSubscribe = () => () => {};
const DEFAULT_ARGUMENT = PRESETS[0]?.text ?? "";
const DEFAULT_HISTORY = HISTORIES[0] as (typeof HISTORIES)[number];

export default function StoicLogic() {
  const location = useLocation();
  const navigate = useNavigate();
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const view: View = hydrated ? viewOf(location.hash) : "learn";

  const [text, setText] = useState(DEFAULT_ARGUMENT);
  const [style, setStyle] = useState<Style>("ordinals");
  const [moments, setMoments] = useState<Moment[]>(DEFAULT_HISTORY.moments);
  const [names, setNames] = useState<[string, string]>([DEFAULT_HISTORY.ante, DEFAULT_HISTORY.cons]);
  const [message, setMessage] = useState<string | undefined>();
  const input = useRef<HTMLTextAreaElement>(null);

  // Open a shared state from the URL fragment.
  useEffect(() => {
    let live = true;
    decodeShare(window.location.hash).then((shared) => {
      if (!live || !shared) return;
      if (shared.argument !== undefined) setText(shared.argument);
      if (shared.moments) setMoments(shared.moments);
      if (shared.names) setNames(shared.names);
      setMessage("Opened the link’s settings.");
    });
    return () => {
      live = false;
    };
  }, []);

  const deferred = useDeferredValue(text);
  const parsed = useMemo(() => parseArgument(deferred), [deferred]);
  const report = useMemo(() => (parsed.ok ? check(parsed.argument) : undefined), [parsed]);
  const atoms = report?.atoms.map((a) => a.name) ?? [];
  const preset = PRESETS.find((p) => p.text === text);
  const diodoran = diodorus(moments);

  function chooseView(v: View) {
    if (v === view) return;
    setMessage(undefined);
    navigate({ hash: v === "learn" ? "" : v });
  }

  function chooseHistory(id: string) {
    const h = HISTORIES.find((x) => x.id === id);
    if (!h) return;
    setMoments(h.moments);
    setNames([h.ante, h.cons]);
  }

  function tryIt(t: TryIt) {
    if (t.view === "analyse") {
      const p = PRESETS.find((x) => x.id === t.preset);
      if (p) setText(p.text);
    } else {
      chooseHistory(t.history);
    }
    setMessage(undefined);
    navigate({ hash: t.view });
  }

  async function copyLink() {
    const fragment = await encodeShare(view, { argument: text, moments, names });
    navigate({ hash: fragment }, { replace: true, preventScrollReset: true });
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}#${fragment}`);
      setMessage("Link copied. Anyone who opens it gets this tab and these inputs.");
    } catch {
      setMessage("The link is in the address bar.");
    }
  }

  function insert(s: string) {
    const el = input.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    const piece = s === "∴" ? `\n∴ ` : s === "→" || s === "∧" || s === "⊻" || s === "∨" ? ` ${s} ` : s;
    setText(text.slice(0, start) + piece + text.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + piece.length, start + piece.length);
    });
  }

  function setMoment(i: number, part: keyof Moment) {
    setMoments(moments.map((m, j) => (j === i ? { ...m, [part]: !m[part] } : m)));
  }

  const toolbar = (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" onClick={copyLink}>
        Copy link
      </Button>
      {message && (
        <p className="font-sans text-[15px]" role="status" data-testid="sl-message">
          {message}
        </p>
      )}
    </div>
  );

  const tone = report ? verdictTone(report) : "plain";

  return (
    <div>
      <ToolHeader tool={manifest} />

      <div role="tablist" aria-label="Views" className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
        {VIEWS.map((v, i) => (
          <button
            key={v}
            type="button"
            role="tab"
            id={`sl-tab-${v}`}
            aria-selected={view === v}
            aria-controls={`sl-panel-${v}`}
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
              document.getElementById(`sl-tab-${next}`)?.focus();
            }}
          >
            {VIEW_NAMES[v]}
          </button>
        ))}
      </div>

      {view === "learn" && (
        <div role="tabpanel" id="sl-panel-learn" aria-labelledby="sl-tab-learn">
          <Learn onTry={tryIt} />
        </div>
      )}

      {view === "analyse" && (
        <div role="tabpanel" id="sl-panel-analyse" aria-labelledby="sl-tab-analyse" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="space-y-3">
              <label className="flex flex-col gap-1">
                <span className={label}>Example</span>
                <select
                  className={select}
                  value={preset?.id ?? ""}
                  onChange={(e) => {
                    const p = PRESETS.find((x) => x.id === e.target.value);
                    if (p) setText(p.text);
                  }}
                  data-testid="sl-example"
                >
                  <option value="">Your argument</option>
                  {PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
              {preset && (
                <p className="font-sans text-sm text-muted-foreground" data-testid="sl-preset-note">
                  {preset.note}
                </p>
              )}
              <div className="space-y-2">
                <div className="flex items-end gap-1">
                  <label htmlFor="sl-argument" className={label}>
                    Argument
                  </label>
                  <Info label="Typing tips" className="-mb-1.5">
                    <span className="block space-y-2">
                      <span className="block">
                        One premiss per line (or separated by semicolons), then the conclusion on a line starting
                        “therefore”, “so” or ∴.
                      </span>
                      <span className="block">
                        In words: “if …, …”, “not: …”, “both … and …”, “either … or …”. Anything else is a simple
                        assertible, such as “it is day” or “the first”.
                      </span>
                      <span className="block">
                        In symbols: ¬ (or ~), ∧ (or &amp;), ⊻ for the Stoic exclusive “or”, ∨ (or |) for the inclusive
                        one, → (or -&gt;). “p → q, p ⊢ q” on one line works too.
                      </span>
                    </span>
                  </Info>
                </div>
                <textarea
                  ref={input}
                  id="sl-argument"
                  className="min-h-44 w-full rounded-md border border-input bg-card p-3 font-serif text-lg leading-relaxed aria-invalid:border-destructive"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  autoComplete="off"
                  aria-invalid={parsed.ok ? undefined : true}
                  aria-describedby="sl-error"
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
                      {s}
                    </Button>
                  ))}
                </div>
                <p id="sl-error" className="font-sans text-[15px] text-primary" role="alert" data-testid="sl-error">
                  {!parsed.ok && `Line ${parsed.error.line}: ${parsed.error.message}`}
                </p>
              </div>
              {toolbar}
            </div>

            {report && (
              <div className="space-y-5" aria-live="polite">
                <div className={card}>
                  <h2
                    className={`text-2xl font-bold ${tone === "bad" ? "text-primary" : ""}`}
                    data-testid="sl-verdict"
                    data-verdict={report.verdict}
                  >
                    {verdictTitle(report)}
                  </h2>
                  <p className="mt-2">{verdictExplanation(report)}</p>
                  {report.redundant.length > 0 && (
                    <p className="mt-2 font-sans text-[15px]" data-testid="sl-redundant">
                      Redundant: {report.redundant.map((i) => `premiss ${i + 1}`).join(", ")}.
                    </p>
                  )}
                  {report.counterexample && (
                    <div className="mt-3 overflow-x-auto">
                      <table className="border-collapse font-sans text-[15px]" data-testid="sl-counterexample">
                        <caption className="mb-1 text-left text-sm text-muted-foreground">
                          A row that makes the premisses true and the conclusion false
                        </caption>
                        <tbody>
                          {report.atoms.map((a) => (
                            <tr key={a.name} className="border-b border-border">
                              <th scope="row" className="py-1 pr-4 text-left font-serif font-normal">
                                {a.name}
                              </th>
                              <td className="py-1">
                                <TruthMark value={report.counterexample?.[a.name]} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <section aria-labelledby="sl-forms" className="space-y-2">
                  <h3 id="sl-forms" className="small-caps-title flex items-center gap-1">
                    As the Stoics would write it
                    <Info label="About modes">
                      The mode replaces each simple assertible with an ordinal, in order of first appearance; the
                      mode-argument gives the first premiss in full and the rest in ordinals. The Stoics used both.
                    </Info>
                  </h3>
                  <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[auto_1fr]">
                    <dt className={label}>Mode</dt>
                    <dd data-testid="sl-mode">{report.mode.join("; ")}.</dd>
                    <dt className={label}>Mode-argument</dt>
                    <dd data-testid="sl-mode-argument">{report.modeArgument.join("; ")}.</dd>
                    <dt className={label}>Symbols</dt>
                    <dd className="font-serif" data-testid="sl-symbols">
                      {report.symbols}
                    </dd>
                    <dt className={`${label} flex items-start gap-1`}>
                      Test conditional
                      <Info label="About the test conditional" className="-mt-1.5">
                        For Chrysippus an argument is valid when this conditional is true on his account (its
                        consequent’s contradictory conflicts with its antecedent). For arguments valid by their form,
                        that agrees with the truth table.
                      </Info>
                    </dt>
                    <dd data-testid="sl-conditional">{report.conditional}.</dd>
                  </dl>
                </section>

                {report.analysis.found && (
                  <section aria-labelledby="sl-analysis-title" className="space-y-3">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <h3 id="sl-analysis-title" className="small-caps-title">
                        Analysis
                      </h3>
                      <label className="flex items-center gap-2">
                        <span className={label}>Show</span>
                        <select
                          className={select}
                          value={style}
                          onChange={(e) => setStyle(e.target.value as Style)}
                          data-testid="sl-style"
                        >
                          {STYLES.map(([id, name]) => (
                            <option key={id} value={id}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <AnalysisTree step={report.analysis.step} style={style} atoms={atoms} />
                    {report.atoms.length > 0 && style !== "words" && (
                      <p className="font-sans text-sm text-muted-foreground">
                        {report.atoms
                          .map((a) => `${style === "ordinals" ? a.ordinal : a.letter}: ${a.name}`)
                          .join(" · ")}
                      </p>
                    )}
                  </section>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {view === "conditionals" && (
        <div role="tabpanel" id="sl-panel-conditionals" aria-labelledby="sl-tab-conditionals" className="space-y-8">
          <section aria-labelledby="sl-views-title" className="space-y-3">
            <h2 id="sl-views-title" className="small-caps-title">
              Four answers, three examples
            </h2>
            <p className="max-w-prose">
              Sextus Empiricus (<i>Outlines of Pyrrhonism</i> 2.110–112) sets out four views of when a conditional is
              true, and examples on which they disagree.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse font-sans text-[15px]" data-testid="sl-views">
                <thead>
                  <tr className="border-b border-border text-left align-bottom text-muted-foreground">
                    <th scope="col" className="py-2 pr-3 font-semibold">
                      Conditional
                    </th>
                    {CONDITIONAL_VIEWS.map((v) => (
                      <th key={v.id} scope="col" className="py-2 pr-3 font-semibold">
                        <span className="inline-flex items-center gap-0.5">
                          {v.name}
                          <Info label={`${v.name}’s test`}>{v.test}</Info>
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {EXAMPLES.map((ex) => (
                    <tr key={ex.text} className="border-b border-border align-top">
                      <th scope="row" className="py-2 pr-3 text-left font-normal">
                        <span className="inline-flex items-start gap-0.5">
                          <span className="font-serif text-base">{ex.text}</span>
                          <Info label="About this example">
                            <span className="block">{ex.setting}</span>
                            <span className="mt-2 block">{ex.note}</span>
                          </Info>
                        </span>
                      </th>
                      {CONDITIONAL_VIEWS.map((v) => (
                        <td key={v.id} className="py-2 pr-3">
                          <TruthMark value={ex.verdicts[v.id]} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="font-sans text-sm text-muted-foreground">— : Sextus does not say.</p>
          </section>

          <section aria-labelledby="sl-time-title" className="space-y-4">
            <h2 id="sl-time-title" className="small-caps-title flex items-center gap-1">
              Philo and Diodorus over time
              <Info label="About this model">
                A day split into moments. Philo judges the conditional at each moment by the truth values then.
                Diodorus held that what is possible is what is or will be true, so his conditional is true only if no
                moment, past, present or future, has a true antecedent with a false consequent. Chrysippus’ and the
                inclusion views turn on meaning, not on truth values, so they cannot be shown this way.
              </Info>
            </h2>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1">
                <span className={label}>Example</span>
                <select
                  className={select}
                  value={HISTORIES.find((h) => h.ante === names[0] && h.cons === names[1])?.id ?? ""}
                  onChange={(e) => chooseHistory(e.target.value)}
                  data-testid="sl-history"
                >
                  <option value="">Your conditional</option>
                  {HISTORIES.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className={label}>Antecedent</span>
                <Input value={names[0]} onChange={(e) => setNames([e.target.value, names[1]])} className="font-serif" />
              </label>
              <label className="flex flex-col gap-1">
                <span className={label}>Consequent</span>
                <Input value={names[1]} onChange={(e) => setNames([names[0], e.target.value])} className="font-serif" />
              </label>
            </div>
            <p className="font-serif text-xl" data-testid="sl-conditional-text">
              If {names[0] || "…"}, {names[1] || "…"}.
            </p>
            <div className="overflow-x-auto">
              <table className="border-collapse font-sans text-[15px]" data-testid="sl-moments">
                <caption className="sr-only">Truth values at each moment, and Philo’s verdict</caption>
                <thead>
                  <tr className="text-muted-foreground">
                    <th scope="col" className="py-1 pr-3 text-left font-semibold">
                      Moment
                    </th>
                    {moments.map((_, i) => (
                      <th key={i} scope="col" className="px-1 py-1 text-center font-semibold">
                        {i + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(["ante", "cons"] as const).map((part) => (
                    <tr key={part}>
                      <th scope="row" className="py-1 pr-3 text-left font-normal">
                        {part === "ante" ? "Antecedent" : "Consequent"}
                      </th>
                      {moments.map((m, i) => (
                        <td key={i} className="px-1 py-1 text-center">
                          <button
                            type="button"
                            className={`min-h-10 min-w-12 rounded-md border font-sans text-sm ${
                              m[part] ? "border-border bg-muted font-semibold" : "border-input bg-card text-primary"
                            }`}
                            aria-pressed={m[part]}
                            aria-label={`${part === "ante" ? "Antecedent" : "Consequent"} at moment ${i + 1}: ${
                              m[part] ? "true" : "false"
                            }`}
                            onClick={() => setMoment(i, part)}
                          >
                            {m[part] ? "true" : "false"}
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="border-t border-border">
                    <th scope="row" className="py-2 pr-3 text-left font-semibold">
                      Philo
                    </th>
                    {moments.map((m, i) => (
                      <td key={i} className="px-1 py-2 text-center" data-testid={`sl-philo-${i}`}>
                        <TruthMark value={philo(m)} />
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={moments.length >= MAX_MOMENTS}
                onClick={() => setMoments([...moments, { ante: false, cons: false }])}
              >
                Add a moment
              </Button>
              <Button variant="outline" disabled={moments.length <= 1} onClick={() => setMoments(moments.slice(0, -1))}>
                Remove the last moment
              </Button>
            </div>
            <div className={card}>
              <p className="text-lg" data-testid="sl-diodorus">
                <b>Diodorus:</b>{" "}
                {diodoran.true
                  ? "true. At no moment is the antecedent true and the consequent false."
                  : `false. At moment${diodoran.failures.length > 1 ? "s" : ""} ${diodoran.failures
                      .map((i) => i + 1)
                      .join(", ")} the antecedent is true and the consequent false.`}
              </p>
              <p className="mt-2 font-sans text-[15px] text-muted-foreground">
                Philo’s verdict changes from moment to moment; Diodorus’ does not.
              </p>
            </div>
            {toolbar}
          </section>
        </div>
      )}
    </div>
  );
}
