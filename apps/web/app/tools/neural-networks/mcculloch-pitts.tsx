import { useEffect, useMemo, useState } from "react";
import {
  type Activity,
  type Connection,
  NETS,
  type Net,
  UNIT_PRESETS,
  type Unit,
  assignments,
  fires,
  hasCircle,
  nameOf,
  net as findNet,
  realisable,
  runNet,
  truthTable,
} from "@philosophy-tools/engine-neural-networks";
import { Button, cn } from "@philosophy-tools/ui";
import { Info } from "~/components/info";
import { FurtherReading, GENERAL } from "./reading";

const label = "font-sans text-sm font-semibold text-muted-foreground";
const select = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";
const NAMES = ["A", "B", "C"];
const CONNECTIONS: [Connection, string][] = [
  ["excitatory", "Excitatory"],
  ["inhibitory", "Inhibitory"],
  ["none", "Not connected"],
];

export function McCullochPitts({ onNext }: { onNext: () => void }) {
  return (
    <div className="max-w-5xl">
      <div className="max-w-prose space-y-3 text-[17px] leading-relaxed">
        <p>
          In 1943 the neurophysiologist Warren McCulloch and Walter Pitts, a self-taught logician not yet twenty, published
          “A logical calculus of the ideas immanent in nervous activity”. They idealised the neuron until it became a
          switch: it fires or it doesn’t, and whether it fires depends only on which of its inputs fired a moment before.
          Neurons so described compute logical functions, and nets of them can realise any formula of propositional logic
          about what their inputs did a set number of steps before.
          <Info label="Their five assumptions" className="-my-1 ml-0.5">
            <span className="block">In our words, the paper assumes that:</span>
            <span className="mt-1 block">1. A neuron’s activity is all or none.</span>
            <span className="block">
              2. To fire, a neuron needs a fixed number of its synapses excited at once, whatever happened before.
            </span>
            <span className="block">3. The only delay that matters is the synaptic delay, one step per synapse.</span>
            <span className="block">4. Any active inhibitory synapse stops the neuron firing at that moment.</span>
            <span className="block">5. The structure of the net doesn’t change.</span>
          </Info>
        </p>
        <p>
          It was the first theory of the mind as computation, and it shaped both computer design and the later
          neural-network tradition. Below, build one neuron, find what a single one can’t do, and run small nets through
          time.
        </p>
      </div>

      <SingleUnit />
      <Realisable />
      <Nets />

      <p className="mt-10 max-w-prose text-[17px] leading-relaxed">
        McCulloch and Pitts’s nets are designed, not learned: someone has to choose every threshold and synapse. Fifteen
        years later Frank Rosenblatt asked how a net could find its own weights.{" "}
        <button type="button" className="prose-link font-sans text-[15px] font-semibold" onClick={onNext}>
          On to the perceptron (1958)
        </button>
      </p>

      <FurtherReading
        testId="nn-reading-mp"
        groups={[
          {
            title: "McCulloch and Pitts",
            sources: [
              {
                cite: (
                  <>
                    Warren S. McCulloch and Walter Pitts, “A logical calculus of the ideas immanent in nervous activity”,{" "}
                    <i>Bulletin of Mathematical Biophysics</i> 5 (1943): 115–133.
                  </>
                ),
                href: "https://doi.org/10.1007/BF02478259",
                why: "The paper itself. Its logical notation, borrowed from Carnap and Russell and Whitehead, is hard going; the first two pages and the figures are not.",
              },
              {
                cite: (
                  <>
                    S. C. Kleene, “Representation of events in nerve nets and finite automata”, RAND Research Memorandum
                    RM-704 (1951); revised in <i>Automata Studies</i>, ed. C. E. Shannon and J. McCarthy (Princeton
                    University Press, 1956).
                  </>
                ),
                href: "https://www.rand.org/pubs/research_memoranda/RM704.html",
                why: "Kleene recast their nets cleanly and characterised what nets without memory tapes can recognise, introducing what we now call regular expressions.",
              },
              {
                cite: (
                  <>
                    Gualtiero Piccinini, “The first computational theory of mind and brain: a close look at McCulloch and
                    Pitts’s ‘Logical calculus of ideas immanent in nervous activity’”, <i>Synthese</i> 141 (2004):
                    175–215.
                  </>
                ),
                href: "https://doi.org/10.1023/B:SYNT.0000043018.52445.3e",
                why: "A philosopher’s close reading: what the paper claimed, what it proved, and why it counts as the first computational theory of mind.",
              },
              {
                cite: (
                  <>
                    Tara H. Abraham, <i>Rebel Genius: Warren S. McCulloch’s Transdisciplinary Life in Science</i> (MIT
                    Press, 2016).
                  </>
                ),
                why: "A biography of McCulloch, with the paper’s background in neurophysiology, logic and cybernetics.",
              },
            ],
          },
          { title: "Background", sources: GENERAL },
        ]}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------

function SingleUnit() {
  const [presetId, setPresetId] = useState("and");
  const [unit, setUnit] = useState<Unit>(UNIT_PRESETS[0]!.unit);
  const [inputs, setInputs] = useState<boolean[]>([false, false]);
  const n = unit.connections.length;
  const table = useMemo(() => truthTable(unit), [unit]);
  const named = nameOf(table);
  const firing = fires(unit, inputs);
  const current = UNIT_PRESETS.find((p) => p.id === presetId);
  const rows = assignments(n);

  function load(id: string) {
    const p = UNIT_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setUnit(p.unit);
    setInputs(p.unit.connections.map(() => false));
  }
  function edit(next: Unit) {
    setPresetId("");
    setUnit(next);
    setInputs((was) => next.connections.map((_, i) => was[i] ?? false));
  }

  // The realisable grid can load a unit here.
  useEffect(() => {
    function onLoad(e: Event) {
      const u = (e as CustomEvent<Unit>).detail;
      setPresetId("");
      setUnit(u);
      setInputs(u.connections.map(() => false));
      document.getElementById("nn-unit")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    window.addEventListener("nn-load-unit", onLoad);
    return () => window.removeEventListener("nn-load-unit", onLoad);
  }, []);

  return (
    <section aria-labelledby="nn-unit-title" id="nn-unit" className="mt-10 scroll-mt-4">
      <h2 id="nn-unit-title" className="text-2xl font-semibold">
        One neuron
      </h2>
      <p className="mt-1 max-w-prose text-[17px]">
        Connect each input as excitatory or inhibitory and set the threshold. Switch the inputs on and off to see whether
        the neuron fires.
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="flex items-end">
          <label className="flex flex-col gap-1">
            <span className={label}>Example</span>
            <select className={select} value={presetId} onChange={(e) => load(e.target.value)} data-testid="nn-unit-preset">
              {presetId === "" && <option value="">Your neuron</option>}
              {UNIT_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          {current && (
            <Info label="About this example" className="mb-1.5 ml-1">
              {current.note}
            </Info>
          )}
        </div>
        <label className="flex flex-col gap-1">
          <span className={label}>Inputs</span>
          <select
            className={select}
            value={n}
            onChange={(e) => {
              const k = Number(e.target.value);
              edit({
                ...unit,
                connections: Array.from({ length: k }, (_, i) => unit.connections[i] ?? "excitatory"),
              });
            }}
          >
            {[1, 2, 3].map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-1">
          <span className={label} id="nn-threshold-label">
            Threshold
          </span>
          <div className="flex items-center gap-1" role="group" aria-labelledby="nn-threshold-label">
            <Button
              variant="outline"
              className="min-h-11 min-w-11 px-0"
              aria-label="Lower the threshold"
              disabled={unit.threshold <= 0}
              onClick={() => edit({ ...unit, threshold: unit.threshold - 1 })}
            >
              −
            </Button>
            <output className="min-w-8 text-center font-sans text-lg font-semibold" data-testid="nn-threshold" aria-live="polite">
              {unit.threshold}
            </output>
            <Button
              variant="outline"
              className="min-h-11 min-w-11 px-0"
              aria-label="Raise the threshold"
              disabled={unit.threshold >= 4}
              onClick={() => edit({ ...unit, threshold: unit.threshold + 1 })}
            >
              +
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
        <div className="min-w-0">
          <div className="space-y-2">
            {unit.connections.map((c, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={inputs[i] ?? false}
                  className={cn(
                    "min-h-11 min-w-24 rounded-md border px-3 font-sans text-[15px]",
                    inputs[i] ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card",
                  )}
                  onClick={() => setInputs((was) => was.map((v, j) => (j === i ? !v : v)))}
                  data-testid={`nn-input-${NAMES[i]}`}
                >
                  {NAMES[i]}: {inputs[i] ? "firing" : "quiet"}
                </button>
                <select
                  className={select}
                  value={c}
                  aria-label={`How ${NAMES[i]} connects`}
                  onChange={(e) =>
                    edit({ ...unit, connections: unit.connections.map((x, j) => (j === i ? (e.target.value as Connection) : x)) })
                  }
                >
                  {CONNECTIONS.map(([v, name]) => (
                    <option key={v} value={v}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <UnitDiagram unit={unit} inputs={inputs} firing={firing} />
          <p className="font-sans text-[15px]" role="status" data-testid="nn-unit-status">
            {firing ? "The neuron fires." : "The neuron is quiet."}{" "}
            <span className="text-muted-foreground">
              {explain(unit, inputs)}
            </span>
          </p>
        </div>

        <div>
          <table className="w-full border-collapse font-sans text-[15px]" data-testid="nn-truth-table">
            <caption className="mb-1 text-left">
              <span className={label}>Truth table</span>
            </caption>
            <thead>
              <tr className="border-b border-border">
                {unit.connections.map((_, i) => (
                  <th key={i} scope="col" className="px-2 py-1 font-semibold">
                    {NAMES[i]}
                  </th>
                ))}
                <th scope="col" className="px-2 py-1 font-semibold">
                  Fires
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, k) => {
                const here = r.every((v, i) => v === (inputs[i] ?? false));
                return (
                  <tr
                    key={k}
                    className={cn("cursor-pointer text-center hover:bg-muted", here && "bg-muted font-semibold")}
                    onClick={() => setInputs(r)}
                  >
                    {r.map((v, i) => (
                      <td key={i} className="px-2 py-0.5">
                        {v ? 1 : 0}
                      </td>
                    ))}
                    <td className={cn("px-2 py-0.5", table[k] && "text-primary")}>{table[k] ? 1 : 0}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-[16px]" data-testid="nn-unit-name">
            {named ? (
              <>
                It computes <b>{named.name}</b>: <span className="font-serif">{named.formula}</span>
              </>
            ) : (
              <span className="text-muted-foreground">A function without a short name.</span>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

function explain(unit: Unit, inputs: boolean[]): string {
  const blockers = unit.connections.flatMap((c, i) => (c === "inhibitory" && inputs[i] ? [NAMES[i]] : []));
  if (blockers.length > 0) return `Inhibited by ${blockers.join(" and ")}.`;
  const excited = unit.connections.filter((c, i) => c === "excitatory" && inputs[i]).length;
  return `${excited} excitatory ${excited === 1 ? "synapse" : "synapses"} active; the threshold is ${unit.threshold}.`;
}

/** Inputs on the left, synapses meeting the neuron, the output on the right. */
function UnitDiagram({ unit, inputs, firing }: { unit: Unit; inputs: boolean[]; firing: boolean }) {
  const n = unit.connections.length;
  const cx = 190;
  const cy = 70;
  const r = 26;
  return (
    <svg viewBox="0 0 300 140" className="my-3 w-full max-w-xs" role="img" aria-label={`A neuron with threshold ${unit.threshold}`}>
      {unit.connections.map((c, i) => {
        const y = n === 1 ? cy : 25 + (i * 90) / (n - 1);
        const on = inputs[i] ?? false;
        // Where the synapse meets the cell body: arrowheads end just short of it, inhibitory circles sit on it.
        const angle = Math.atan2(y - cy, 40 - cx);
        const reach = c === "inhibitory" ? r + 5 : r + 12;
        const ex = cx + Math.cos(angle) * reach;
        const ey = cy + Math.sin(angle) * reach;
        const stroke = c === "none" ? "var(--border)" : on ? "var(--primary)" : "var(--muted-foreground)";
        return (
          <g key={i}>
            <text x="14" y={y + 5} className="fill-foreground font-sans text-[15px] font-semibold">
              {NAMES[i]}
            </text>
            <line
              x1="34"
              y1={y}
              x2={c === "none" ? 110 : ex}
              y2={c === "none" ? y + ((cy - y) * 76) / (cx - 34) : ey}
              stroke={stroke}
              strokeWidth={on && c !== "none" ? 2.5 : 1.5}
              strokeDasharray={c === "none" ? "4 4" : undefined}
            />
            {c === "excitatory" && (
              <polygon
                points="0,-5 9,0 0,5"
                transform={`translate(${ex},${ey}) rotate(${(angle * 180) / Math.PI + 180})`}
                fill={stroke}
              />
            )}
            {c === "inhibitory" && <circle cx={ex} cy={ey} r="4.5" fill="var(--background)" stroke={stroke} strokeWidth="2" />}
          </g>
        );
      })}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={firing ? "var(--primary)" : "var(--card)"}
        stroke={firing ? "var(--primary)" : "var(--foreground)"}
        strokeWidth="1.75"
      />
      <text
        x={cx}
        y={cy + 7}
        textAnchor="middle"
        className={cn("font-sans text-[20px] font-semibold", firing ? "fill-primary-foreground" : "fill-foreground")}
      >
        {unit.threshold}
      </text>
      <line x1={cx + r} y1={cy} x2="292" y2={cy} stroke={firing ? "var(--primary)" : "var(--muted-foreground)"} strokeWidth={firing ? 2.5 : 1.5} />
    </svg>
  );
}

// ---------------------------------------------------------------------------------------------------------

function Realisable() {
  const all = useMemo(() => realisable(), []);
  const count = all.filter((r) => r.unit).length;
  return (
    <section aria-labelledby="nn-real-title" className="mt-12">
      <div className="flex items-center">
        <h2 id="nn-real-title" className="text-2xl font-semibold">
          What one neuron can’t do
        </h2>
        <Info label="About threshold 0" className="ml-1">
          A neuron with threshold 0 fires with no input at all. The 1943 neuron needs at least one excited synapse to
          fire, so strictly the functions marked “threshold 0” need an extra input that is always firing. Many later
          presentations allow threshold 0 instead.
        </Info>
      </div>
      <p className="mt-1 max-w-prose text-[17px]">
        There are sixteen functions of two inputs. Trying every way of wiring one neuron shows that it can compute{" "}
        {count} of them. Exclusive or, if and only if, “not both” and the two conditionals need a net. Choose one it can
        compute to load it above.
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="nn-realisable">
        {all.map((r) => (
          <li key={r.fn.signature}>
            <button
              type="button"
              disabled={!r.unit}
              className={cn(
                "flex h-full w-full flex-col rounded-md border px-3 py-2 text-left",
                r.unit ? "border-border bg-card hover:border-primary" : "border-dashed border-border text-muted-foreground",
              )}
              onClick={() => r.unit && window.dispatchEvent(new CustomEvent("nn-load-unit", { detail: r.unit }))}
              aria-label={`${r.fn.name}, ${r.fn.formula}: ${r.unit ? (r.needsThresholdZero ? "one neuron with threshold 0" : "one neuron") : "needs a net"}`}
            >
              <span className="font-serif text-[17px]">{r.fn.formula}</span>
              <span className="font-sans text-sm">{r.fn.name}</span>
              <span className="mt-1 font-mono text-xs tracking-widest">{r.fn.signature}</span>
              <span className={cn("mt-1 font-sans text-xs", r.unit && "text-primary")}>
                {r.unit ? (r.needsThresholdZero ? "One neuron, threshold 0" : "One neuron") : "Needs a net"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 font-sans text-sm text-muted-foreground">The four digits are the outputs for 00, 01, 10 and 11.</p>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------------------

const STEPS = 14;

function Nets() {
  const [id, setId] = useState(NETS[0]!.id);
  const net = findNet(id) as Net;
  const [schedule, setSchedule] = useState<Record<string, boolean[]>>(() => padded(NETS[0]!));
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const history = useMemo(() => runNet(net, schedule, STEPS), [net, schedule]);
  const now = history[t] as Activity;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setT((x) => {
        if (x >= STEPS - 1) {
          setPlaying(false);
          return x;
        }
        return x + 1;
      });
    }, 600);
    return () => window.clearInterval(timer);
  }, [playing]);

  function choose(next: string) {
    const found = findNet(next);
    if (!found) return;
    setId(next);
    setSchedule(padded(found));
    setT(0);
    setPlaying(false);
  }

  const rows = [
    ...net.outputs.map((o) => net.neurons.find((x) => x.id === o)!),
    ...net.neurons.filter((x) => !net.outputs.includes(x.id)),
  ];

  return (
    <section aria-labelledby="nn-nets-title" className="mt-12">
      <div className="flex items-center">
        <h2 id="nn-nets-title" className="text-2xl font-semibold">
          Nets in time
        </h2>
        <Info label="How to read a net" className="ml-1">
          <span className="block">
            Each synapse takes one step. A neuron fires at step <i>t</i> + 1 when, at step <i>t</i>, none of its inhibitory
            synapses (small circles) was active and at least its threshold of excitatory ones (arrowheads) were.
          </span>
          <span className="mt-2 block">
            Click the cells in the input rows to change what the inputs do; the rest of the timeline follows.
          </span>
        </Info>
      </div>
      <p className="mt-1 max-w-prose text-[17px]">
        Wire neurons together and time matters: every synapse adds a step of delay, and a net with a circle can hold on to
        the past.
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="flex items-end">
          <label className="flex flex-col gap-1">
            <span className={label}>Net</span>
            <select className={select} value={id} onChange={(e) => choose(e.target.value)} data-testid="nn-net">
              {NETS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
          </label>
          <Info label="About this net" className="mb-1.5 ml-1" testId="nn-net-note">
            {net.note}
          </Info>
        </div>
        <div className="flex gap-1.5">
          <Button variant="outline" onClick={() => setT((x) => Math.max(0, x - 1))} disabled={t === 0}>
            Back
          </Button>
          <Button variant="outline" onClick={() => setT((x) => Math.min(STEPS - 1, x + 1))} disabled={t === STEPS - 1}>
            Step
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (!playing && t >= STEPS - 1) setT(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "Pause" : "Play"}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setT(0);
              setPlaying(false);
            }}
          >
            Reset
          </Button>
        </div>
        <p className="min-h-11 content-center font-sans text-[15px]" data-testid="nn-time" aria-live="polite">
          Step {t}
          {hasCircle(net) && <span className="ml-2 text-muted-foreground">(this net has a circle)</span>}
        </p>
      </div>

      <NetDiagram net={net} now={now} />

      <div className="mt-2 overflow-x-auto">
        <table className="border-collapse font-sans text-sm" data-testid="nn-timeline">
          <caption className="sr-only">Which inputs and neurons fire at each step</caption>
          <thead>
            <tr>
              <th scope="col" className="pr-3 text-left font-semibold text-muted-foreground">
                Step
              </th>
              {history.map((_, k) => (
                <th key={k} scope="col" className="p-0 font-normal">
                  <button
                    type="button"
                    className={cn("size-8 rounded", k === t ? "bg-muted font-semibold text-foreground" : "text-muted-foreground")}
                    onClick={() => setT(k)}
                    aria-label={`Go to step ${k}`}
                  >
                    {k}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {net.inputs.map((input) => (
              <tr key={input.id}>
                <th scope="row" className="pr-3 text-left font-normal whitespace-nowrap">
                  {input.label}
                </th>
                {history.map((a, k) => (
                  <td key={k} className={cn("p-0", k === t && "bg-muted")}>
                    <button
                      type="button"
                      aria-pressed={a[input.id] ?? false}
                      aria-label={`${input.label} at step ${k}`}
                      className="flex size-8 items-center justify-center"
                      onClick={() =>
                        setSchedule((s) => ({
                          ...s,
                          [input.id]: (s[input.id] ?? []).map((v, j) => (j === k ? !v : v)),
                        }))
                      }
                    >
                      <span
                        className={cn(
                          "size-4 rounded-sm border",
                          a[input.id] ? "border-foreground bg-foreground" : "border-input bg-card",
                        )}
                      />
                    </button>
                  </td>
                ))}
              </tr>
            ))}
            {rows.map((neuron) => (
              <tr key={neuron.id} data-testid={`nn-row-${neuron.id}`}>
                <th
                  scope="row"
                  className={cn("pr-3 text-left whitespace-nowrap", net.outputs.includes(neuron.id) ? "font-semibold" : "font-normal")}
                >
                  {neuron.label}
                </th>
                {history.map((a, k) => (
                  <td key={k} className={cn("p-0", k === t && "bg-muted")}>
                    <span className="flex size-8 items-center justify-center" data-fired={a[neuron.id] ? "1" : "0"}>
                      <span className={cn("size-4 rounded-full", a[neuron.id] ? "bg-primary" : "border border-border")} />
                      <span className="sr-only">{a[neuron.id] ? "fires" : "quiet"}</span>
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="mt-3 space-y-1 text-[16px]">
        {net.outputs.map((o) => (
          <div key={o} className="flex flex-wrap gap-x-2">
            <dt className="font-semibold">{net.neurons.find((x) => x.id === o)?.label} fires at t when</dt>
            <dd className="font-serif">{net.expressions[o]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function padded(net: Net): Record<string, boolean[]> {
  const out: Record<string, boolean[]> = {};
  for (const i of net.inputs) out[i.id] = Array.from({ length: STEPS }, (_, k) => net.schedule[i.id]?.[k] ?? false);
  return out;
}

/** The net as a diagram, with what fires at the current step filled in. */
function NetDiagram({ net, now }: { net: Net; now: Activity }) {
  const at = (id: string) => net.inputs.find((i) => i.id === id) ?? net.neurons.find((n) => n.id === id);
  const W = 100;
  const H = 60;
  const R = 4.2;
  return (
    <svg
      viewBox={`-2 -2 ${W + 4} ${H + 4}`}
      className="mt-4 w-full max-w-2xl"
      role="img"
      aria-label={`${net.title}: ${[...net.inputs, ...net.neurons]
        .map((x) => `${x.label} ${now[x.id] ? "fires" : "quiet"}`)
        .join(", ")}`}
      data-testid="nn-net-diagram"
    >
      {net.neurons.flatMap((n) =>
        n.synapses.map((s, k) => {
          const from = at(s.from);
          if (!from) return null;
          const active = now[s.from] ?? false;
          const stroke = active ? "var(--primary)" : "var(--muted-foreground)";
          if (s.from === n.id) {
            // A circle: a loop above the neuron.
            return (
              <g key={`${n.id}-${k}`}>
                <path
                  d={`M ${n.x - 2.5} ${n.y - R + 0.6} C ${n.x - 9} ${n.y - 18}, ${n.x + 9} ${n.y - 18}, ${n.x + 2.5} ${n.y - R + 0.6}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={active ? 0.7 : 0.45}
                />
                <polygon points="0,-1 1.8,0 0,1" transform={`translate(${n.x + 2.5},${n.y - R}) rotate(110)`} fill={stroke} />
              </g>
            );
          }
          const dx = n.x - from.x;
          const dy = n.y - from.y;
          const len = Math.hypot(dx, dy);
          const ux = dx / len;
          const uy = dy / len;
          const fromR = net.inputs.some((i) => i.id === s.from) ? 1.5 : R;
          const x1 = from.x + ux * fromR;
          const y1 = from.y + uy * fromR;
          const x2 = n.x - ux * (R + 1.2);
          const y2 = n.y - uy * (R + 1.2);
          const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
          return (
            <g key={`${n.id}-${k}`}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke} strokeWidth={active ? 0.7 : 0.45} />
              {s.kind === "excitatory" ? (
                <polygon points="-1.8,-1.1 0,0 -1.8,1.1" transform={`translate(${x2 + ux * 1.1},${y2 + uy * 1.1}) rotate(${angle})`} fill={stroke} />
              ) : (
                <circle cx={x2} cy={y2} r="1.1" fill="var(--background)" stroke={stroke} strokeWidth="0.5" />
              )}
            </g>
          );
        }),
      )}
      {net.inputs.map((i) => (
        <g key={i.id}>
          <circle cx={i.x} cy={i.y} r="1.5" fill={now[i.id] ? "var(--foreground)" : "var(--card)"} stroke="var(--foreground)" strokeWidth="0.4" />
          <text x={i.x} y={i.y - 3} textAnchor="middle" className="fill-foreground font-sans" fontSize="3">
            {i.label}
          </text>
        </g>
      ))}
      {net.neurons.map((n) => {
        const on = now[n.id] ?? false;
        return (
          <g key={n.id} data-testid={`nn-neuron-${n.id}`} data-fired={on ? "1" : "0"}>
            <circle cx={n.x} cy={n.y} r={R} fill={on ? "var(--primary)" : "var(--card)"} stroke={on ? "var(--primary)" : "var(--foreground)"} strokeWidth="0.45" />
            <text x={n.x} y={n.y + 1.1} textAnchor="middle" fontSize="3.2" className={cn("font-sans font-semibold", on ? "fill-primary-foreground" : "fill-foreground")}>
              {n.threshold}
            </text>
            <text x={n.x} y={n.y + R + 3.6} textAnchor="middle" fontSize="3" className="fill-foreground font-sans">
              {n.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
