import { describe, expect, it } from "vitest";
import {
  DATASETS,
  DOMAIN,
  MAX_EPOCHS,
  type Point,
  ZERO,
  activation,
  boundary,
  clampToDomain,
  classify,
  dataset,
  epoch,
  mistakes,
  positiveRegion,
  start,
  step,
  train,
} from "./perceptron";

const data = (id: string) => dataset(id)!.points;

describe("the perceptron rule", () => {
  it("answers −1 on the line and +1 above it", () => {
    expect(classify(ZERO, { x: 1, y: 1 })).toBe(-1);
    expect(classify({ w1: 1, w2: 1, b: -1.5 }, { x: 1, y: 1 })).toBe(1);
    expect(activation({ w1: 2, w2: 3, b: 1 }, { x: 1, y: 1 })).toBe(6);
  });

  it("leaves the weights alone after a right answer", () => {
    const t = step(start(), data("and"));
    expect(t.last?.correct).toBe(true);
    expect(t.weights).toEqual(ZERO);
    expect(t.index).toBe(1);
  });

  it("moves the weights towards a misclassified example", () => {
    let t = start();
    for (let i = 0; i < 4; i++) t = step(t, data("and"));
    // (1,1) is +1 but zero weights say −1: w ← w + (1,1), b ← b + 1.
    expect(t.last).toMatchObject({ index: 3, predicted: -1, correct: false });
    expect(t.weights).toEqual({ w1: 1, w2: 1, b: 1 });
    expect(t.epoch).toBe(1);
    expect(t.history).toEqual([1]);
    expect(t.updates).toBe(1);
  });

  it("scales the change by the learning rate", () => {
    let t = start();
    for (let i = 0; i < 4; i++) t = step(t, data("and"), 0.5);
    expect(t.weights).toEqual({ w1: 0.5, w2: 0.5, b: 0.5 });
  });

  it("learns and and or, then stops", () => {
    for (const id of ["and", "or", "clusters"]) {
      const t = train(start(), data(id));
      expect(t.converged, id).toBe(true);
      expect(mistakes(t.weights, data(id)), id).toBe(0);
      expect(t.history.at(-1), id).toBe(0);
      // A converged run doesn't move.
      expect(step(t, data(id))).toBe(t);
      expect(epoch(t, data(id))).toBe(t);
    }
  });

  it("never settles on exclusive or", () => {
    const t = train(start(), data("xor"));
    expect(t.converged).toBe(false);
    expect(t.epoch).toBe(MAX_EPOCHS);
    expect(t.history.every((e) => e > 0)).toBe(true);
    expect(mistakes(t.weights, data("xor"))).toBeGreaterThan(0);
  });

  it("finishes a pass from the middle of one", () => {
    const t = epoch(step(start(), data("clusters")), data("clusters"));
    expect(t.index).toBe(0);
    expect(t.epoch).toBe(1);
  });

  it("does nothing without data", () => {
    const t = start();
    expect(step(t, [])).toBe(t);
    expect(epoch(t, [])).toBe(t);
    expect(train(t, [])).toBe(t);
  });
});

describe("drawing the boundary", () => {
  it("has no line for zero weights, and no positive region when the bias isn’t positive", () => {
    expect(boundary(ZERO)).toBeUndefined();
    expect(positiveRegion(ZERO)).toEqual([]);
    expect(positiveRegion({ w1: 0, w2: 0, b: 1 })).toHaveLength(4);
  });

  it("cuts the square along x + y = 1", () => {
    const w = { w1: 1, w2: 1, b: -1 };
    const [a, b] = boundary(w)!;
    expect(a.x + a.y).toBeCloseTo(1);
    expect(b.x + b.y).toBeCloseTo(1);
    const region = positiveRegion(w);
    expect(region.length).toBeGreaterThanOrEqual(3);
    for (const p of region) expect(activation(w, p)).toBeGreaterThanOrEqual(-1e-9);
    expect(region).toContainEqual({ x: DOMAIN.max, y: DOMAIN.max });
  });

  it("draws vertical and horizontal lines", () => {
    const v = boundary({ w1: 1, w2: 0, b: -0.5 })!;
    expect(v[0].x).toBeCloseTo(0.5);
    expect(v[1].x).toBeCloseTo(0.5);
    const h = boundary({ w1: 0, w2: 2, b: -1 })!;
    expect(h[0].y).toBeCloseTo(0.5);
  });

  it("has no line when it misses the square", () => {
    expect(boundary({ w1: 1, w2: 0, b: -10 })).toBeUndefined();
  });

  it("does not count a corner twice", () => {
    // x + y = 0 passes through... no corner; x − y = 0 passes through two corners.
    const d = boundary({ w1: 1, w2: -1, b: 0 })!;
    expect(d[0]).not.toEqual(d[1]);
  });
});

describe("datasets", () => {
  it("are labelled ±1 and lie in the plane", () => {
    for (const d of DATASETS) {
      expect(d.points.length, d.id).toBeGreaterThan(0);
      for (const p of d.points as Point[]) {
        expect([1, -1]).toContain(p.label);
        expect(p.x).toBeGreaterThanOrEqual(DOMAIN.min);
        expect(p.y).toBeLessThanOrEqual(DOMAIN.max);
      }
    }
    expect(dataset("nope")).toBeUndefined();
  });

  it("clamps and rounds coordinates", () => {
    expect(clampToDomain(9)).toBe(DOMAIN.max);
    expect(clampToDomain(-9)).toBe(DOMAIN.min);
    expect(clampToDomain(0.123)).toBe(0.12);
  });
});
