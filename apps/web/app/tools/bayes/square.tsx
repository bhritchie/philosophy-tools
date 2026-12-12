import type { CSSProperties } from "react";
import { type Step, formatPercent } from "@philosophy-tools/engine-bayes";

/** Strips thinner than this share of the side are drawn at this width so they stay visible. */
const MIN = 0.008;

function visible(share: number): number {
  if (share <= 0 || share >= 1) return share;
  return Math.min(1 - MIN, Math.max(MIN, share));
}

export type Phase = "sliced" | "conditioned";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  opacity: number;
}

const SIDE = 100;

function boxStyle(b: Box, animate: boolean): CSSProperties {
  return {
    x: `${b.x * SIDE}px`,
    y: `${b.y * SIDE}px`,
    width: `${b.w * SIDE}px`,
    height: `${b.h * SIDE}px`,
    opacity: b.opacity,
    transition: animate ? "x 0.7s ease, y 0.7s ease, width 0.7s ease, height 0.7s ease, opacity 0.5s ease" : "none",
  } as CSSProperties;
}

export interface SquareProps {
  /** P(H) shown when there is no step (no evidence yet). */
  prior: number;
  step?: Step;
  phase: Phase;
  animate: boolean;
  hypothesis: string;
  alternative: string;
  /** What was observed, for the description. */
  observed?: string;
}

/**
 * The unit square of possibilities. H takes a strip as wide as its
 * probability; each strip is cut at the likelihood of what was observed;
 * conditioning throws away the rest and stretches the surviving blocks to
 * fill the square, so their widths are the posterior.
 */
export function Square({ prior, step, phase, animate, hypothesis, alternative, observed }: SquareProps) {
  const conditioned = step !== undefined && phase === "conditioned";
  const p = visible(step ? step.prior : prior);
  const post = step ? visible(step.posterior) : p;
  const eh = step ? visible(step.ifH) : 1;
  const enh = step ? visible(step.ifNotH) : 1;

  const hE: Box = conditioned ? { x: 0, y: 0, w: post, h: 1, opacity: 1 } : { x: 0, y: 0, w: p, h: eh, opacity: 1 };
  const hNotE: Box = conditioned
    ? { x: 0, y: 1, w: post, h: 0, opacity: 0 }
    : { x: 0, y: eh, w: p, h: 1 - eh, opacity: 1 };
  const nE: Box = conditioned
    ? { x: post, y: 0, w: 1 - post, h: 1, opacity: 1 }
    : { x: p, y: 0, w: 1 - p, h: enh, opacity: 1 };
  const nNotE: Box = conditioned
    ? { x: post, y: 1, w: 1 - post, h: 0, opacity: 0 }
    : { x: p, y: enh, w: 1 - p, h: 1 - enh, opacity: 1 };

  const shownP = step ? (conditioned ? step.posterior : step.prior) : prior;
  let description = `A square split into two strips: “${hypothesis}”, ${formatPercent(shownP)} of the width, and “${alternative}”, ${formatPercent(1 - shownP)}.`;
  if (step && !conditioned) {
    description += ` The part of each strip where ${observed ?? "the evidence"} holds is shaded: ${formatPercent(step.ifH)} of the first strip’s height and ${formatPercent(step.ifNotH)} of the second’s.`;
  } else if (step) {
    description += ` Only the cases where ${observed ?? "the evidence"} holds are left, rescaled to fill the square.`;
  }

  return (
    <figure className="w-full max-w-[26rem]">
      <div className="mb-1 flex justify-between gap-4 font-sans text-sm">
        <span className="text-primary">
          <span className="font-semibold">H</span> {formatPercent(shownP)}
        </span>
        <span className="text-right text-rival">
          <span className="font-semibold">¬H</span> {formatPercent(1 - shownP)}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${SIDE} ${SIDE}`}
        role="img"
        aria-label={description}
        data-testid="bayes-square"
        data-phase={step ? phase : "prior"}
        className="block aspect-square w-full rounded-sm border border-border bg-muted"
      >
        <rect className="fill-primary stroke-background" strokeWidth={0.5} style={boxStyle(hE, animate)} />
        <rect className="fill-primary stroke-background" strokeWidth={0.5} fillOpacity={0.2} style={boxStyle(hNotE, animate)} />
        <rect className="fill-rival stroke-background" strokeWidth={0.5} style={boxStyle(nE, animate)} />
        <rect className="fill-rival stroke-background" strokeWidth={0.5} fillOpacity={0.2} style={boxStyle(nNotE, animate)} />
      </svg>
      <figcaption className="mt-2 font-sans text-sm text-muted-foreground">
        Width is probability. {step && !conditioned && "Solid blocks are the cases consistent with the evidence; faded ones are ruled out by it. "}
        {conditioned && "Only the cases consistent with the evidence remain. "}
        Very thin strips are drawn a little wider so you can see them.
      </figcaption>
    </figure>
  );
}

/** A small swatch for legends and running text. */
export function Swatch({ kind, faint = false }: { kind: "h" | "not-h"; faint?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-3 shrink-0 rounded-[2px] align-baseline ${kind === "h" ? "bg-primary" : "bg-rival"} ${faint ? "opacity-20" : ""}`}
    />
  );
}
