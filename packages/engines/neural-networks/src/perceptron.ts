/**
 * Rosenblatt's perceptron (1958), in the single-unit form his learning rule is usually taught in: a threshold
 * unit with adjustable weights that learns from its mistakes. Points live on a plane; the unit answers +1
 * when w₁x + w₂y + b > 0 and −1 otherwise.
 */

export type Label = 1 | -1;

export interface Point {
  x: number;
  y: number;
  label: Label;
}

export interface Weights {
  w1: number;
  w2: number;
  b: number;
}

/** The plane shown and drawn on. Points outside it are clamped in. */
export const DOMAIN = { min: -0.5, max: 1.5 } as const;

/** How many passes over the data Run makes before giving up. */
export const MAX_EPOCHS = 100;

export const ZERO: Weights = { w1: 0, w2: 0, b: 0 };

export function activation(w: Weights, p: { x: number; y: number }): number {
  return w.w1 * p.x + w.w2 * p.y + w.b;
}

export function classify(w: Weights, p: { x: number; y: number }): Label {
  return activation(w, p) > 0 ? 1 : -1;
}

export function mistakes(w: Weights, points: readonly Point[]): number {
  return points.filter((p) => classify(w, p) !== p.label).length;
}

/** The learning state: weights, where in the data it is, and what has happened so far. */
export interface Training {
  weights: Weights;
  /** The next example to look at. */
  index: number;
  /** Completed passes over the data. */
  epoch: number;
  /** Mistakes so far in the current pass. */
  errorsThisEpoch: number;
  /** Mistakes in each completed pass. */
  history: number[];
  /** Weight changes made so far. */
  updates: number;
  /** True once a whole pass makes no mistake. */
  converged: boolean;
  /** The last example looked at, and what happened. */
  last?: StepResult;
}

export interface StepResult {
  index: number;
  predicted: Label;
  correct: boolean;
  before: Weights;
  after: Weights;
}

export function start(weights: Weights = ZERO): Training {
  return { weights, index: 0, epoch: 0, errorsThisEpoch: 0, history: [], updates: 0, converged: false };
}

/**
 * Looks at one example. If the unit gets it wrong, the rule moves the weights towards the right answer:
 * w ← w + rate · label · x, and the bias by rate · label. A right answer changes nothing.
 */
export function step(t: Training, points: readonly Point[], rate = 1): Training {
  if (points.length === 0 || t.converged) return t;
  const index = t.index % points.length;
  const p = points[index] as Point;
  const predicted = classify(t.weights, p);
  const correct = predicted === p.label;
  const before = t.weights;
  const after = correct
    ? before
    : {
        w1: before.w1 + rate * p.label * p.x,
        w2: before.w2 + rate * p.label * p.y,
        b: before.b + rate * p.label,
      };
  const errorsThisEpoch = t.errorsThisEpoch + (correct ? 0 : 1);
  const endOfEpoch = index === points.length - 1;
  return {
    weights: after,
    index: endOfEpoch ? 0 : index + 1,
    epoch: endOfEpoch ? t.epoch + 1 : t.epoch,
    errorsThisEpoch: endOfEpoch ? 0 : errorsThisEpoch,
    history: endOfEpoch ? [...t.history, errorsThisEpoch] : t.history,
    updates: t.updates + (correct ? 0 : 1),
    converged: endOfEpoch && errorsThisEpoch === 0,
    last: { index, predicted, correct, before, after },
  };
}

/** Finishes the current pass (or makes a whole one, at the start of a pass). */
export function epoch(t: Training, points: readonly Point[], rate = 1): Training {
  if (points.length === 0 || t.converged) return t;
  let next = step(t, points, rate);
  while (next.index !== 0) next = step(next, points, rate);
  return next;
}

/** Trains until a pass makes no mistake, or until MAX_EPOCHS passes. */
export function train(t: Training, points: readonly Point[], rate = 1, maxEpochs = MAX_EPOCHS): Training {
  let next = t;
  while (!next.converged && next.epoch < maxEpochs && points.length > 0) next = epoch(next, points, rate);
  return next;
}

type XY = { x: number; y: number };

/**
 * The part of the square [min, max]² where the unit answers +1, as a polygon (possibly empty), found by
 * clipping the square against the half-plane w₁x + w₂y + b > 0.
 */
export function positiveRegion(w: Weights, min: number = DOMAIN.min, max: number = DOMAIN.max): XY[] {
  const square: XY[] = [
    { x: min, y: min },
    { x: max, y: min },
    { x: max, y: max },
    { x: min, y: max },
  ];
  const out: XY[] = [];
  for (let i = 0; i < square.length; i++) {
    const a = square[i] as XY;
    const b = square[(i + 1) % square.length] as XY;
    const fa = activation(w, a);
    const fb = activation(w, b);
    if (fa > 0) out.push(a);
    if (fa > 0 !== fb > 0) {
      const s = fa / (fa - fb);
      out.push({ x: a.x + s * (b.x - a.x), y: a.y + s * (b.y - a.y) });
    }
  }
  return out;
}

/** Where the line w₁x + w₂y + b = 0 crosses the square, or undefined if it misses it or there is no line. */
export function boundary(w: Weights, min: number = DOMAIN.min, max: number = DOMAIN.max): [XY, XY] | undefined {
  if (w.w1 === 0 && w.w2 === 0) return undefined;
  const hits: XY[] = [];
  const add = (p: XY) => {
    if (p.x < min - 1e-9 || p.x > max + 1e-9 || p.y < min - 1e-9 || p.y > max + 1e-9) return;
    if (hits.some((h) => Math.abs(h.x - p.x) < 1e-9 && Math.abs(h.y - p.y) < 1e-9)) return;
    hits.push(p);
  };
  if (w.w2 !== 0) {
    add({ x: min, y: -(w.w1 * min + w.b) / w.w2 });
    add({ x: max, y: -(w.w1 * max + w.b) / w.w2 });
  }
  if (w.w1 !== 0) {
    add({ x: -(w.w2 * min + w.b) / w.w1, y: min });
    add({ x: -(w.w2 * max + w.b) / w.w1, y: max });
  }
  return hits.length >= 2 ? [hits[0] as XY, hits[1] as XY] : undefined;
}

export interface Dataset {
  id: string;
  title: string;
  points: Point[];
  note: string;
}

const P = (x: number, y: number, label: Label): Point => ({ x, y, label });

/** A small deterministic pseudo-random generator, so presets look scattered but never change. */
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function cluster(cx: number, cy: number, n: number, spread: number, label: Label, seed: number): Point[] {
  const r = lcg(seed);
  return Array.from({ length: n }, () => P(round(cx + (r() - 0.5) * spread), round(cy + (r() - 0.5) * spread), label));
}

export function round(v: number): number {
  return Math.round(v * 100) / 100;
}

export const DATASETS: readonly Dataset[] = [
  {
    id: "and",
    title: "And",
    points: [P(0, 0, -1), P(0, 1, -1), P(1, 0, -1), P(1, 1, 1)],
    note: "The four rows of a truth table as points: a corner is +1 when both inputs are 1. One line separates it from the rest, so the perceptron finds one.",
  },
  {
    id: "or",
    title: "Or",
    points: [P(0, 0, -1), P(0, 1, 1), P(1, 0, 1), P(1, 1, 1)],
    note: "Three corners against one. Learnable, like and.",
  },
  {
    id: "clusters",
    title: "Two clusters",
    points: [...cluster(0.2, 0.25, 8, 0.5, -1, 7), ...cluster(0.95, 0.9, 8, 0.5, 1, 11)],
    note: "Two groups that a straight line can separate. The perceptron convergence theorem (Rosenblatt and Novikoff, 1962) says the rule then finds such a line after finitely many mistakes.",
  },
  {
    id: "xor",
    title: "Exclusive or",
    points: [P(0, 0, -1), P(0, 1, 1), P(1, 0, 1), P(1, 1, -1)],
    note: "Opposite corners belong together. No straight line separates them, so the rule never settles: it keeps correcting one mistake by making another.",
  },
];

export function dataset(id: string): Dataset | undefined {
  return DATASETS.find((d) => d.id === id);
}

/** Clamps a coordinate into the plane and rounds it to two places. */
export function clampToDomain(v: number): number {
  return round(Math.min(DOMAIN.max, Math.max(DOMAIN.min, v)));
}
