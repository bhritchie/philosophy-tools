import { Fragment, type ReactNode, useEffect, useId, useState } from "react";
import {
  type VennExpr,
  type VennStep,
  parseVenn,
  regions,
  showVenn,
  steps,
} from "@philosophy-tools/engine-naive-set-theory";
import { Button, cn } from "@philosophy-tools/ui";
import { type Fill, Venn, type VennLayer, label } from "./parts";

/*
 * Three ways to show the order of operations in a Venn diagram, mocked up
 * side by side so one can be chosen: a strip of small diagrams (A), layered
 * hatching on one diagram (B), and a step-through animation (C).
 */

function parse(expression: string): { expr: VennExpr; sets: 2 | 3; list: VennStep[] } {
  const parsed = parseVenn(expression);
  if (!parsed.ok) throw new Error(`Bad figure expression ${expression}: ${parsed.error}`);
  return { expr: parsed.expr, sets: parsed.sets as 2 | 3, list: steps(parsed.expr) };
}

/** The step in words, e.g. "Keep only what A and B ∪ C share". */
export function sayStep(step: VennStep): ReactNode {
  const [x, y] = step.operands.map((o) => (
    <span key={showVenn(o)} className="font-serif whitespace-nowrap">
      {showVenn(o)}
    </span>
  ));
  switch (step.expr.op) {
    case "union":
      return <>Join {x} and {y}</>;
    case "intersection":
      return <>Keep only what {x} and {y} share</>;
    case "difference":
      return <>Take {y} away from {x}</>;
    case "symmetric":
      return <>Keep what is in just one of {x} and {y}</>;
    default:
      return <>Take everything outside {x}</>;
  }
}

/** A small key square drawn in the same fill as the diagram. */
function Swatch({ fill }: { fill: Fill }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 18 18" className="inline-block h-[1.05em] w-[1.05em] align-[-0.15em]" aria-hidden="true">
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width={6} height={6} patternTransform={`rotate(${fill === "hatch2" ? -45 : 45})`}>
          <line x1={0} y1={0} x2={0} y2={6} className={fill === "hatch2" ? "stroke-foreground/55" : "stroke-primary"} strokeWidth={1.8} />
        </pattern>
      </defs>
      <rect
        x={1}
        y={1}
        width={16}
        height={16}
        rx={3}
        className={cn("stroke-border", fill === "solid" && "fill-primary/30", fill === "strong" && "fill-primary/55")}
        fill={fill.startsWith("hatch") ? `url(#${id})` : undefined}
      />
    </svg>
  );
}

/** The layers for one step: its result underneath, its operands hatched on top. */
function stepLayers(step: VennStep, sets: number, visible = true): VennLayer[] {
  const fills: Fill[] = ["hatch", "hatch2"];
  return [
    { regions: regions(step.expr, sets), fill: "solid", visible },
    ...step.operands.map((o, i) => ({ regions: regions(o, sets), fill: fills[i] as Fill, visible })),
  ];
}

function Equals() {
  return (
    <span className="py-2 text-center text-3xl text-primary" aria-hidden="true">
      =
    </span>
  );
}

// ------------------------------------------------------------------ A: step strip

function Strip({ expression }: { expression: string }) {
  const { sets, list } = parse(expression);
  return (
    <ol className="flex flex-wrap items-start justify-center gap-x-1 gap-y-4 sm:gap-x-2" aria-label={`Working out ${showVenn(parse(expression).expr)}`}>
      {list.map((step, i) => {
        const last = i === list.length - 1;
        return (
          <Fragment key={i}>
            {i > 0 && (
              <li aria-hidden="true" className="self-center pb-10 font-sans text-xl text-muted-foreground">
                →
              </li>
            )}
            <li className={cn("flex w-[7.5rem] flex-col sm:w-[10.5rem] items-center gap-1 rounded-md p-1.5", last && "bg-muted")}>
              <Venn
                sets={sets}
                layers={[{ regions: regions(step.expr, sets), fill: last ? "strong" : "solid" }]}
                title={`Step ${i + 1}: ${showVenn(step.expr)}`}
              />
              <span className="text-center text-[1rem] leading-tight">
                <span className="font-sans text-sm text-muted-foreground">{i + 1}.</span> {showVenn(step.expr)}
              </span>
              <span className="text-center font-sans text-[14px] leading-snug text-muted-foreground">{sayStep(step)}</span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}

export function StepStrips({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex flex-col items-center gap-2" data-testid="steps-strip">
      <Strip expression={left} />
      <Equals />
      <Strip expression={right} />
    </div>
  );
}

// ------------------------------------------------------------------ B: layered shading

function Layered({ expression }: { expression: string }) {
  const { expr, sets, list } = parse(expression);
  const last = list.at(-1) as VennStep;
  return (
    <div className="flex flex-col items-center gap-2">
      <Venn sets={sets} layers={stepLayers(last, sets)} title={`Venn diagram of ${showVenn(expr)}, built from its last step`} />
      <span className="text-[1.1rem]">{showVenn(expr)}</span>
      <ul className="space-y-0.5 font-sans text-[14px] text-muted-foreground">
        {last.operands.map((o, i) => (
          <li key={i}>
            <Swatch fill={i === 0 ? "hatch" : "hatch2"} /> <span className="font-serif text-foreground">{showVenn(o)}</span>
          </li>
        ))}
        <li>
          <Swatch fill="solid" /> {sayStep(last)}
        </li>
      </ul>
    </div>
  );
}

export function LayeredPair({ left, right }: { left: string; right: string }) {
  return (
    <div className="grid items-start gap-4 sm:grid-cols-[1fr_auto_1fr]" data-testid="steps-layered">
      <Layered expression={left} />
      <div className="self-center">
        <Equals />
      </div>
      <Layered expression={right} />
    </div>
  );
}

// ------------------------------------------------------------------ C: step-through

function Stepped({ expression, at }: { expression: string; at: number }) {
  const { expr, sets, list } = parse(expression);
  // at = 0 shows the bare circles; at = k shows step k (clamped to this side's last step).
  const current = Math.min(at, list.length);
  const layers = list.flatMap((step, i) => stepLayers(step, sets, i === current - 1));
  const step = list[current - 1];
  return (
    <div className="flex flex-col items-center gap-2">
      <Venn
        sets={sets}
        layers={layers}
        title={step ? `Step ${current} of ${list.length}: ${showVenn(step.expr)}` : `The circles for ${showVenn(expr)}`}
        description={step ? undefined : "nothing yet"}
      />
      <span className="text-[1.1rem]">{showVenn(expr)}</span>
      <p className="min-h-12 max-w-[20rem] text-center font-sans text-[15px]" aria-live="polite">
        {step ? (
          <>
            <span className="font-semibold text-primary">
              Step {current} of {list.length}.
            </span>{" "}
            {sayStep(step)}.
            {at > list.length && <span className="text-muted-foreground"> Done.</span>}
          </>
        ) : (
          <span className="text-muted-foreground">Press Next to start.</span>
        )}
      </p>
    </div>
  );
}

export function StepThrough({ left, right }: { left: string; right: string }) {
  const most = Math.max(parse(left).list.length, parse(right).list.length);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Playing stops by itself at the last step.
  const running = playing && at < most;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setAt((t) => t + 1), at === 0 ? 300 : 1600);
    return () => clearTimeout(timer);
  }, [running, at]);

  return (
    <div className="space-y-4" data-testid="steps-through">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Steps">
        <Button
          variant="outline"
          onClick={() => {
            setPlaying(false);
            setAt((t) => Math.max(0, t - 1));
          }}
          disabled={at === 0}
        >
          Back
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setPlaying(false);
            setAt((t) => Math.min(most, t + 1));
          }}
          disabled={at >= most}
        >
          Next
        </Button>
        <Button
          onClick={() => {
            if (running) setPlaying(false);
            else {
              if (at >= most) setAt(0);
              setPlaying(true);
            }
          }}
        >
          {running ? "Pause" : at >= most ? "Play again" : "Play"}
        </Button>
        <span className={cn(label, "ml-1")}>
          Step {at} of {most}
        </span>
      </div>
      <div className="grid items-start gap-4 sm:grid-cols-[1fr_auto_1fr]">
        <Stepped expression={left} at={at} />
        <div className="self-center">
          <Equals />
        </div>
        <Stepped expression={right} at={at} />
      </div>
      <p className="font-sans text-[14px] text-muted-foreground">
        <Swatch fill="hatch" /> first input · <Swatch fill="hatch2" /> second input · <Swatch fill="solid" /> what the
        step produces
      </p>
    </div>
  );
}
