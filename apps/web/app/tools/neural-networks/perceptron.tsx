import { type MouseEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  DATASETS,
  DOMAIN,
  type Label,
  MAX_EPOCHS,
  type Point,
  type Training,
  type Weights,
  boundary,
  clampToDomain,
  classify,
  dataset,
  epoch,
  mistakes,
  positiveRegion,
  start,
  step,
} from "@philosophy-tools/engine-neural-networks";
import { Button, Input, cn } from "@philosophy-tools/ui";
import { Info } from "~/components/info";
import { FurtherReading, GENERAL } from "./reading";

const label = "font-sans text-sm font-semibold text-muted-foreground";
const select = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";

const first = DATASETS[0]!;

export function Perceptron() {
  return (
    <div className="max-w-5xl">
      <div className="max-w-prose space-y-3 text-[17px] leading-relaxed">
        <p>
          In 1958 the psychologist Frank Rosenblatt, at the Cornell Aeronautical Laboratory, described the{" "}
          <b>perceptron</b>: a machine that learns to classify what it sees by adjusting the strengths of its connections.
          Its output unit is a threshold neuron much like McCulloch and Pitts’s, but its weights are numbers that change
          with experience. When it answers wrongly, each weight moves a little in the direction that would have made the
          answer right; when it answers rightly, nothing changes.
          <Info label="The machine and this simplification" className="-my-1 ml-0.5">
            <span className="block">
              Rosenblatt’s perceptrons had three layers: sensory units (a grid of photocells in the Mark I machine), a
              layer of association units wired to them at random and left fixed, and response units whose incoming
              weights were trained.
            </span>
            <span className="mt-2 block">
              What you train here is the trainable part on its own: one response unit reading two numbers directly. This
              is how the perceptron learning rule is usually taught, and it is enough to show what the rule can and
              can’t learn.
            </span>
          </Info>
        </p>
        <p>
          Rosenblatt and others then proved that if any setting of the weights classifies every example correctly, the rule
          will find one after finitely many mistakes. The catch is the “if”. A single unit draws one straight line, and
          some problems can’t be solved by any straight line.
        </p>
      </div>

      <Workbench />

      <p className="mt-10 max-w-prose text-[17px] leading-relaxed">
        Exclusive or, which one McCulloch–Pitts neuron couldn’t compute, is also what one perceptron can’t learn. In 1969
        Marvin Minsky and Seymour Papert’s book <i>Perceptrons</i> made limits like this precise, and much more general.
        That story comes next.
      </p>

      <FurtherReading
        testId="nn-reading-perceptron"
        groups={[
          {
            title: "Rosenblatt and the perceptron",
            sources: [
              {
                cite: (
                  <>
                    Frank Rosenblatt, “The perceptron: a probabilistic model for information storage and organization in
                    the brain”, <i>Psychological Review</i> 65 (1958): 386–408.
                  </>
                ),
                href: "https://doi.org/10.1037/h0042519",
                why: "The first full statement, written for psychologists. Notice how much is said about memory and perception, and how little about logic.",
              },
              {
                cite: (
                  <>
                    Frank Rosenblatt, <i>Principles of Neurodynamics: Perceptrons and the Theory of Brain Mechanisms</i>{" "}
                    (Spartan Books, 1962).
                  </>
                ),
                why: "The long treatment: many architectures, the convergence theorem, and experiments with the Mark I machine.",
              },
              {
                cite: (
                  <>
                    Albert B. J. Novikoff, “On convergence proofs for perceptrons”, Symposium on the Mathematical Theory of
                    Automata, Polytechnic Institute of Brooklyn, April 1962; Stanford Research Institute technical report.
                  </>
                ),
                href: "https://apps.dtic.mil/sti/tr/pdf/AD0298258.pdf",
                why: "The short, clean proof that the rule converges when a separating line exists, the version most textbooks give.",
              },
              {
                cite: (
                  <>
                    Mikel Olazaran, “A sociological study of the official history of the perceptrons controversy”,{" "}
                    <i>Social Studies of Science</i> 26 (1996): 611–659.
                  </>
                ),
                href: "https://doi.org/10.1177/030631296026003005",
                why: "How the story of the perceptron’s fall, and of Minsky and Papert’s part in it, came to be told the way it usually is.",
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

const SIZE = 320;
const span = DOMAIN.max - DOMAIN.min;
const sx = (x: number) => ((x - DOMAIN.min) / span) * SIZE;
const sy = (y: number) => SIZE - ((y - DOMAIN.min) / span) * SIZE;
const fmt = (v: number) => (Math.abs(v) < 0.005 ? "0" : v.toFixed(2).replace(/\.?0+$/, ""));
const signed = (v: number) => (v < 0 ? `− ${fmt(-v)}` : `+ ${fmt(v)}`);

function Workbench() {
  const [dataId, setDataId] = useState(first.id);
  const [points, setPoints] = useState<Point[]>(first.points);
  const [training, setTraining] = useState<Training>(() => start());
  const [running, setRunning] = useState(false);
  const [adding, setAdding] = useState<Label>(1);
  const [x, setX] = useState("0.5");
  const [y, setY] = useState("0.5");
  const svg = useRef<SVGSVGElement>(null);
  const current = dataset(dataId);
  const w = training.weights;
  const wrong = mistakes(w, points);
  const gaveUp = !training.converged && training.epoch >= MAX_EPOCHS;

  const finished = training.converged || gaveUp || points.length === 0;
  // Running stops by itself once training is finished.
  const active = running && !finished;
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setTraining((t) => step(t, points)), 140);
    return () => window.clearInterval(timer);
  }, [active, points]);

  function changePoints(next: Point[]) {
    setPoints(next);
    setDataId("");
    setRunning(false);
    // Keep what has been learned, but start counting passes again.
    setTraining((t) => ({ ...start(t.weights) }));
  }
  function load(id: string) {
    const d = dataset(id);
    if (!d) return;
    setDataId(id);
    setPoints(d.points);
    setTraining(start());
    setRunning(false);
  }
  function addAt(e: MouseEvent<SVGSVGElement>) {
    const el = svg.current;
    const m = el?.getScreenCTM();
    if (!el || !m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const px = clampToDomain(DOMAIN.min + (p.x / SIZE) * span);
    const py = clampToDomain(DOMAIN.min + ((SIZE - p.y) / SIZE) * span);
    changePoints([...points, { x: px, y: py, label: adding }]);
  }

  const region = useMemo(() => positiveRegion(w), [w]);
  const line = useMemo(() => boundary(w), [w]);
  const lastIndex = training.last?.index;

  const status = training.converged
    ? `Learned: every point is on the right side, after ${training.epoch} ${training.epoch === 1 ? "pass" : "passes"} and ${training.updates} ${training.updates === 1 ? "correction" : "corrections"}.`
    : gaveUp
      ? `Still wrong about ${wrong} of ${points.length} after ${MAX_EPOCHS} passes. No straight line separates these points, so the rule never settles.`
      : active
        ? `Learning: pass ${training.epoch + 1}.`
        : training.updates === 0 && training.epoch === 0 && training.last === undefined
          ? "Not trained yet. Step through the examples one at a time, or run."
          : `Pass ${training.epoch + 1}, example ${training.index + 1} of ${points.length} next. ${wrong} ${wrong === 1 ? "point is" : "points are"} on the wrong side.`;

  return (
    <section aria-labelledby="nn-pc-title" className="mt-10">
      <h2 id="nn-pc-title" className="text-2xl font-semibold">
        Train a perceptron
      </h2>
      <p className="mt-1 max-w-prose text-[17px]">
        Each point has two coordinates, the unit’s two inputs, and a label: filled for +1, hollow for −1. The shaded side
        of the line is where the unit answers +1. Click the plane to add points.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="flex items-end">
          <label className="flex flex-col gap-1">
            <span className={label}>Data</span>
            <select className={select} value={dataId} onChange={(e) => load(e.target.value)} data-testid="nn-data">
              {dataId === "" && <option value="">Your points</option>}
              {DATASETS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          </label>
          {current && (
            <Info label="About this data" className="mb-1.5 ml-1" testId="nn-data-note">
              {current.note}
            </Info>
          )}
        </div>
        <fieldset className="flex flex-col gap-1">
          <legend className={label}>Clicks add</legend>
          <div className="flex gap-1">
            {([1, -1] as Label[]).map((l) => (
              <label
                key={l}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border px-3 font-sans text-[15px]",
                  adding === l ? "border-primary" : "border-input bg-card",
                )}
              >
                <input type="radio" className="sr-only" name="nn-adding" checked={adding === l} onChange={() => setAdding(l)} />
                <Mark label={l} size={14} />
                {l === 1 ? "+1" : "−1"}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="mt-4 grid gap-6 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="min-w-0">
          <svg
            ref={svg}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="w-full cursor-crosshair rounded-md border border-border bg-card"
            onClick={addAt}
            role="img"
            aria-label={`The plane, with ${points.length} points and ${line ? "the unit’s decision line" : "no decision line yet"}`}
            data-testid="nn-plane"
          >
            {region.length > 2 && (
              <polygon points={region.map((p) => `${sx(p.x)},${sy(p.y)}`).join(" ")} className="fill-primary/10" data-testid="nn-region" />
            )}
            {[0, 1].map((v) => (
              <g key={v} className="stroke-border" strokeWidth="1">
                <line x1={sx(v)} y1="0" x2={sx(v)} y2={SIZE} />
                <line x1="0" y1={sy(v)} x2={SIZE} y2={sy(v)} />
              </g>
            ))}
            <text x={sx(0) + 4} y={sy(0) - 4} className="fill-muted-foreground font-sans text-[11px]">
              0
            </text>
            <text x={sx(1) + 4} y={sy(0) - 4} className="fill-muted-foreground font-sans text-[11px]">
              x = 1
            </text>
            <text x={sx(0) + 4} y={sy(1) - 4} className="fill-muted-foreground font-sans text-[11px]">
              y = 1
            </text>
            {line && (
              <line
                x1={sx(line[0].x)}
                y1={sy(line[0].y)}
                x2={sx(line[1].x)}
                y2={sy(line[1].y)}
                className="stroke-primary"
                strokeWidth="2"
                data-testid="nn-line"
              />
            )}
            {points.map((p, i) => {
              const ok = classify(w, p) === p.label;
              return (
                <g
                  key={i}
                  transform={`translate(${sx(p.x)},${sy(p.y)})`}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    changePoints(points.filter((_, j) => j !== i));
                  }}
                  data-testid="nn-point"
                  data-correct={ok ? "1" : "0"}
                >
                  <title>{`(${fmt(p.x)}, ${fmt(p.y)}), labelled ${p.label === 1 ? "+1" : "−1"}${ok ? "" : ", on the wrong side"}. Click to remove.`}</title>
                  {i === lastIndex && <circle r="13" fill="none" className="stroke-foreground" strokeWidth="1.5" strokeDasharray="3 2" />}
                  {!ok && <circle r="10" fill="none" className="stroke-destructive" strokeWidth="1.5" />}
                  <MarkShape label={p.label} size={11} />
                </g>
              );
            })}
          </svg>
          <p className="mt-1 font-sans text-sm text-muted-foreground">
            Click a point to remove it. A red ring marks a point on the wrong side; a dashed one, the example just seen.
          </p>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <Button variant="outline" onClick={() => setTraining((t) => step(t, points))} disabled={active || finished}>
              Step
            </Button>
            <Button variant="outline" onClick={() => setTraining((t) => epoch(t, points))} disabled={active || finished}>
              One pass
            </Button>
            <Button
              onClick={() => setRunning(!active)}
              disabled={!active && finished}
              data-testid="nn-run"
            >
              {active ? "Pause" : "Run"}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setRunning(false);
                setTraining(start());
              }}
            >
              Reset weights
            </Button>
          </div>

          <p className="font-sans text-[15px]" role="status" data-testid="nn-pc-status">
            {status}
          </p>

          <div>
            <h3 className={label}>The unit</h3>
            <p className="mt-1 font-serif text-lg" data-testid="nn-rule">
              fires when {fmt(w.w1)}·x {signed(w.w2)}·y {signed(w.b)} &gt; 0
            </p>
          </div>

          {training.last && <LastStep training={training} points={points} />}

          <ErrorChart history={training.history} />
        </div>
      </div>

      <details className="group mt-6 max-w-prose">
        <summary className="flex w-fit cursor-pointer list-none items-center gap-2 font-sans text-[15px] [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="text-muted-foreground transition-transform group-open:rotate-90">
            ▸
          </span>
          Points as a list ({points.length})
        </summary>
        <ul className="mt-2 space-y-1 font-sans text-[15px]" data-testid="nn-point-list">
          {points.map((p, i) => (
            <li key={i} className="flex items-center gap-2">
              <Mark label={p.label} size={12} />
              <span>
                ({fmt(p.x)}, {fmt(p.y)}) labelled {p.label === 1 ? "+1" : "−1"}
              </span>
              <Button variant="ghost" className="min-h-8 px-2 text-sm" onClick={() => changePoints(points.filter((_, j) => j !== i))}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const px = Number(x);
            const py = Number(y);
            if (Number.isNaN(px) || Number.isNaN(py)) return;
            changePoints([...points, { x: clampToDomain(px), y: clampToDomain(py), label: adding }]);
          }}
        >
          <label className="flex flex-col gap-1">
            <span className={label}>x</span>
            <Input className="w-24" inputMode="decimal" value={x} onChange={(e) => setX(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={label}>y</span>
            <Input className="w-24" inputMode="decimal" value={y} onChange={(e) => setY(e.target.value)} />
          </label>
          <Button type="submit" variant="outline">
            Add a {adding === 1 ? "+1" : "−1"} point
          </Button>
        </form>
        <p className="mt-1 font-sans text-sm text-muted-foreground">
          Coordinates run from {DOMAIN.min} to {DOMAIN.max}.
        </p>
      </details>
    </section>
  );
}

/** What the last example did to the weights. */
function LastStep({ training, points }: { training: Training; points: Point[] }) {
  const last = training.last!;
  const p = points[last.index];
  if (!p) return null;
  const d = (a: Weights, b: Weights) => ({ w1: b.w1 - a.w1, w2: b.w2 - a.w2, b: b.b - a.b });
  const delta = d(last.before, last.after);
  return (
    <div data-testid="nn-last">
      <h3 className={label}>Last example</h3>
      <p className="mt-1 text-[16px]">
        ({fmt(p.x)}, {fmt(p.y)}) is labelled {p.label === 1 ? "+1" : "−1"}; the unit answered{" "}
        {last.predicted === 1 ? "+1" : "−1"}.{" "}
        {last.correct ? (
          "Right, so nothing changes."
        ) : (
          <>
            Wrong, so it adds {p.label === 1 ? "the point" : "minus the point"} to the weights: w₁ {signed(delta.w1)}, w₂{" "}
            {signed(delta.w2)}, bias {signed(delta.b)}.
          </>
        )}
      </p>
    </div>
  );
}

/** Mistakes in each pass over the data, as bars. */
function ErrorChart({ history }: { history: number[] }) {
  if (history.length === 0) return null;
  const shown = history.slice(-50);
  const max = Math.max(1, ...shown);
  const W = 300;
  const H = 70;
  const bw = W / Math.max(shown.length, 10);
  return (
    <figure>
      <figcaption className={label}>Mistakes in each pass</figcaption>
      <svg
        viewBox={`0 0 ${W} ${H + 14}`}
        className="mt-1 w-full max-w-sm"
        role="img"
        aria-label={`Mistakes per pass: ${history.slice(-10).join(", ")}${history.length > 10 ? " (last ten passes)" : ""}`}
        data-testid="nn-chart"
      >
        <line x1="0" y1={H} x2={W} y2={H} className="stroke-border" />
        {shown.map((e, i) => (
          <rect
            key={i}
            x={i * bw + 1}
            y={H - (e / max) * (H - 4)}
            width={Math.max(1, bw - 2)}
            height={(e / max) * (H - 4)}
            className={e === 0 ? "fill-success" : "fill-muted-foreground"}
          />
        ))}
        <text x="0" y={H + 12} className="fill-muted-foreground font-sans text-[10px]">
          {history.length > 50 ? `last 50 of ${history.length} passes` : `${history.length} ${history.length === 1 ? "pass" : "passes"}`}
        </text>
        <text x={W} y="10" textAnchor="end" className="fill-muted-foreground font-sans text-[10px]">
          most: {max}
        </text>
      </svg>
    </figure>
  );
}

function MarkShape({ label, size }: { label: Label; size: number }) {
  const r = size / 2;
  return label === 1 ? (
    <circle r={r} className="fill-primary stroke-primary" strokeWidth="1.5" />
  ) : (
    <rect x={-r} y={-r} width={size} height={size} className="fill-card stroke-foreground" strokeWidth="1.75" />
  );
}

function Mark({ label, size }: { label: Label; size: number }) {
  return (
    <svg width={size + 4} height={size + 4} viewBox={`${-(size + 4) / 2} ${-(size + 4) / 2} ${size + 4} ${size + 4}`} aria-hidden="true">
      <MarkShape label={label} size={size} />
    </svg>
  );
}
