import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  DEFAULT_PRESET,
  type Evidence,
  MAX_EVIDENCE,
  MAX_LABEL,
  type Scenario,
  formatPercent,
  preset,
  presets,
  run,
} from "@philosophy-tools/engine-bayes";
import { Button } from "@philosophy-tools/ui";
import { ToolHeader } from "~/components/tool-header";
import { Learn } from "./learn";
import { manifest } from "./manifest";
import { Formula, Frequencies, Odds, ProbabilityField, field, label } from "./parts";
import { decodeShare, encodeShare } from "./share";
import { type Phase, Square } from "./square";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

type View = "explore" | "learn";
const VIEWS: [View, string][] = [
  ["explore", "Explore"],
  ["learn", "Learn"],
];

function viewOf(hash: string): View {
  return hash.startsWith("#learn") ? "learn" : "explore";
}

const noSubscribe = () => () => {};
const initial = (preset(DEFAULT_PRESET) ?? presets[0]!).scenario;

function copy(s: Scenario): Scenario {
  return { ...s, evidence: s.evidence.map((e) => ({ ...e })) };
}

function observedText(e: Evidence): string {
  return e.observed ? e.label : `not: ${e.label}`;
}

export default function Bayes() {
  const [presetId, setPresetId] = useState<string>(DEFAULT_PRESET);
  const [scenario, setScenario] = useState<Scenario>(() => copy(initial));
  const [selected, setSelected] = useState(0);
  const [phase, setPhase] = useState<Phase>("sliced");
  const [animate, setAnimate] = useState(true);
  const [message, setMessage] = useState<string | undefined>();
  const location = useLocation();
  const navigate = useNavigate();
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const view: View = hydrated ? viewOf(location.hash) : "explore";

  const result = useMemo(() => run(scenario), [scenario]);
  const stepIndex = Math.min(selected, Math.max(0, result.steps.length - 1));
  const step = result.steps[stepIndex];
  const evidenceShown = scenario.evidence[stepIndex];
  const current = preset(presetId);

  // Respect reduced motion: no sliding blocks.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setAnimate(!query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // Open a shared scenario from the URL fragment.
  useEffect(() => {
    let live = true;
    decodeShare(window.location.hash).then((shared) => {
      if (!live || !shared) return;
      setPresetId("");
      setScenario(shared);
      setSelected(0);
      setMessage("Opened the scenario from this link.");
    });
    return () => {
      live = false;
    };
  }, []);

  function edit(change: (s: Scenario) => Scenario) {
    setScenario((s) => change(copy(s)));
    setPresetId("");
    setMessage(undefined);
  }

  function editEvidence(i: number, change: Partial<Evidence>) {
    edit((s) => ({ ...s, evidence: s.evidence.map((e, j) => (j === i ? { ...e, ...change } : e)) }));
  }

  function moveEvidence(i: number, by: -1 | 1) {
    edit((s) => {
      const evidence = [...s.evidence];
      const j = i + by;
      if (j < 0 || j >= evidence.length) return s;
      [evidence[i], evidence[j]] = [evidence[j]!, evidence[i]!];
      return { ...s, evidence };
    });
  }

  function choosePreset(id: string) {
    const p = preset(id);
    if (!p) return;
    setPresetId(id);
    setScenario(copy(p.scenario));
    setSelected(0);
    setPhase("sliced");
    setMessage(undefined);
  }

  function chooseView(v: View) {
    navigate({ hash: v === "learn" ? "learn" : "" }, { preventScrollReset: true });
  }

  async function share() {
    const fragment = await encodeShare(scenario);
    navigate({ hash: fragment }, { replace: true, preventScrollReset: true });
    const url = `${window.location.origin}${window.location.pathname}#${fragment}`;
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Copied a link to this scenario.");
    } catch {
      setMessage("The link to this scenario is now in the address bar.");
    }
  }

  return (
    <div data-hydrated={hydrated || undefined}>
      <ToolHeader tool={manifest} />

      <div role="tablist" aria-label="Views" className="mb-6 flex gap-1 border-b border-border">
        {VIEWS.map(([v, name], i) => (
          <button
            key={v}
            type="button"
            role="tab"
            id={`bayes-tab-${v}`}
            aria-selected={view === v}
            aria-controls={`bayes-panel-${v}`}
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
              document.getElementById(`bayes-tab-${next}`)?.focus();
            }}
          >
            {name}
          </button>
        ))}
      </div>

      {view === "learn" && (
        <div role="tabpanel" id="bayes-panel-learn" aria-labelledby="bayes-tab-learn">
          <Learn
            onTry={(id) => {
              choosePreset(id);
              chooseView("explore");
              setMessage(`Opened “${preset(id)?.title}”.`);
            }}
          />
        </div>
      )}

      {view === "explore" && (
        <div role="tabpanel" id="bayes-panel-explore" aria-labelledby="bayes-tab-explore" className="space-y-8">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1">
              <span className={label}>Example</span>
              <select className={field} value={presetId} onChange={(e) => choosePreset(e.target.value)}>
                {presetId === "" && <option value="">Your scenario</option>}
                {presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
            <Button type="button" variant="outline" onClick={share}>
              Copy link
            </Button>
            <p role="status" className="self-center font-sans text-sm text-muted-foreground">
              {message}
            </p>
          </div>
          {current && (
            <div className="max-w-prose rounded-md border border-border bg-card p-4" data-testid="bayes-lesson">
              <p>{current.lesson}</p>
              {current.source && (
                <p className="mt-2 font-sans text-sm text-muted-foreground">
                  Source:{" "}
                  <a className="prose-link" href={current.source.url} target="_blank" rel="noreferrer">
                    {current.source.text}
                  </a>
                </p>
              )}
            </div>
          )}

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
            {/* Inputs */}
            <div className="space-y-6">
              <section aria-labelledby="bayes-hypothesis" className="space-y-4">
                <h2 id="bayes-hypothesis" className="small-caps-title text-2xl">
                  Hypothesis
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1">
                    <span className={label}>H</span>
                    <input
                      className={field}
                      value={scenario.hypothesis}
                      maxLength={MAX_LABEL}
                      onChange={(e) => edit((s) => ({ ...s, hypothesis: e.target.value }))}
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className={label}>¬H, its rival</span>
                    <input
                      className={field}
                      value={scenario.alternative}
                      maxLength={MAX_LABEL}
                      onChange={(e) => edit((s) => ({ ...s, alternative: e.target.value }))}
                    />
                  </label>
                </div>
                <ProbabilityField
                  name="Prior, P(H)"
                  value={scenario.prior}
                  onChange={(prior) => edit((s) => ({ ...s, prior }))}
                  hint="Type 1%, 0.01 or 1/100, or drag."
                />
              </section>

              <section aria-labelledby="bayes-evidence" className="space-y-4">
                <h2 id="bayes-evidence" className="small-caps-title text-2xl">
                  Evidence
                </h2>
                {scenario.evidence.length === 0 && (
                  <p className="text-muted-foreground">No evidence yet. Add some to update the prior.</p>
                )}
                <ol className="space-y-4">
                  {scenario.evidence.map((e, i) => (
                    <li
                      key={i}
                      className="space-y-3 rounded-md border border-border bg-card p-4"
                      aria-label={`Evidence ${i + 1}`}
                    >
                      <div className="flex flex-wrap items-end gap-3">
                        <label className="flex min-w-48 flex-1 flex-col gap-1">
                          <span className={label}>Evidence {i + 1}, E</span>
                          <input
                            className={field}
                            value={e.label}
                            maxLength={MAX_LABEL}
                            onChange={(ev) => editEvidence(i, { label: ev.target.value })}
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className={label}>What you learn</span>
                          <select
                            className={field}
                            value={e.observed ? "yes" : "no"}
                            onChange={(ev) => editEvidence(i, { observed: ev.target.value === "yes" })}
                          >
                            <option value="yes">E happened</option>
                            <option value="no">E didn’t happen</option>
                          </select>
                        </label>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <ProbabilityField
                          name="P(E | H)"
                          value={e.ifH}
                          onChange={(ifH) => editEvidence(i, { ifH })}
                        />
                        <ProbabilityField
                          name="P(E | ¬H)"
                          value={e.ifNotH}
                          onChange={(ifNotH) => editEvidence(i, { ifNotH })}
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          className="min-h-9 px-2.5 text-sm"
                          disabled={i === 0}
                          aria-label={`Move evidence ${i + 1} up`}
                          onClick={() => moveEvidence(i, -1)}
                        >
                          Move up
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="min-h-9 px-2.5 text-sm"
                          disabled={i === scenario.evidence.length - 1}
                          aria-label={`Move evidence ${i + 1} down`}
                          onClick={() => moveEvidence(i, 1)}
                        >
                          Move down
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="min-h-9 px-2.5 text-sm"
                          aria-label={`Remove evidence ${i + 1}`}
                          onClick={() => {
                            edit((s) => ({ ...s, evidence: s.evidence.filter((_, j) => j !== i) }));
                            setSelected((k) => (k >= i ? Math.max(0, k - 1) : k));
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                      {result.error?.index === i && (
                        <p className="font-sans text-sm text-destructive" role="alert">
                          {result.error.message}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
                <Button
                  type="button"
                  variant="outline"
                  disabled={scenario.evidence.length >= MAX_EVIDENCE}
                  onClick={() => {
                    edit((s) => ({
                      ...s,
                      evidence: [
                        ...s.evidence,
                        { label: `Evidence ${s.evidence.length + 1}`, ifH: 0.8, ifNotH: 0.2, observed: true },
                      ],
                    }));
                    setSelected(scenario.evidence.length);
                  }}
                >
                  Add evidence
                </Button>
              </section>
            </div>

            {/* Picture */}
            <section aria-labelledby="bayes-picture" className="space-y-4">
              <h2 id="bayes-picture" className="small-caps-title text-2xl">
                The square
              </h2>
              <p className="font-sans text-[15px]">
                <span className="text-muted-foreground">After all the evidence, P(H) = </span>
                <b data-testid="bayes-posterior" className="text-xl">
                  {formatPercent(result.posterior)}
                </b>
              </p>
              <ol className="flex flex-wrap gap-2 font-sans text-sm" aria-label="Updates">
                <li className="rounded-md border border-border px-2 py-1 text-muted-foreground">
                  Prior {formatPercent(scenario.prior)}
                </li>
                {result.steps.map((s, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      aria-pressed={i === stepIndex}
                      className={`min-h-8 rounded-md border px-2 py-1 ${
                        i === stepIndex ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"
                      }`}
                      onClick={() => {
                        setSelected(i);
                        setPhase("sliced");
                      }}
                    >
                      After {i + 1}: {formatPercent(s.posterior)}
                    </button>
                  </li>
                ))}
              </ol>
              <Square
                prior={scenario.prior}
                step={step}
                phase={phase}
                animate={animate}
                hypothesis={scenario.hypothesis}
                alternative={scenario.alternative}
                observed={evidenceShown ? `“${observedText(evidenceShown)}”` : undefined}
              />
              {step && evidenceShown && (
                <Button type="button" onClick={() => setPhase(phase === "sliced" ? "conditioned" : "sliced")}>
                  {phase === "sliced" ? `Condition on evidence ${stepIndex + 1}` : "Show the slices again"}
                </Button>
              )}
            </section>
          </div>

          {step && evidenceShown && (
            <div className="grid gap-8 lg:grid-cols-2">
              <section aria-labelledby="bayes-counts" className="space-y-3">
                <h2 id="bayes-counts" className="small-caps-title text-xl">
                  As counts
                </h2>
                <Frequencies
                  step={step}
                  hypothesis={scenario.hypothesis}
                  alternative={scenario.alternative}
                  observed={observedText(evidenceShown)}
                />
              </section>
              <section aria-labelledby="bayes-odds-title" className="space-y-3">
                <h2 id="bayes-odds-title" className="small-caps-title text-xl">
                  As odds
                </h2>
                <Odds step={step} />
              </section>
              <section aria-labelledby="bayes-theorem" className="space-y-3 lg:col-span-2">
                <h2 id="bayes-theorem" className="small-caps-title text-xl">
                  As the theorem
                </h2>
                <Formula step={step} />
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
