import { Fragment, type ReactNode } from "react";
import {
  type VennExpr,
  type VennStep,
  parseVenn,
  regions,
  showVenn,
  steps,
} from "@philosophy-tools/engine-naive-set-theory";
import { cn } from "@philosophy-tools/ui";
import { Venn } from "./parts";

/*
 * Step strips: an expression worked out one operation at a time, a small
 * Venn diagram per step, the last one emphasised. Use them where a figure
 * introduces how operations combine (Brendan's choice, Dec 2026).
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

function Equals() {
  return (
    <span className="py-2 text-center text-3xl text-primary" aria-hidden="true">
      =
    </span>
  );
}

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
