import { describe, expect, it } from "vitest";
import { DEFAULT_PRESET, preset, presets } from "./presets";
import { odds, run, update, updateMany } from "./update";

function posteriorOf(id: string): number {
  const p = preset(id);
  if (!p) throw new Error(id);
  const r = run(p.scenario);
  expect(r.error).toBeUndefined();
  return r.posterior;
}

describe("update", () => {
  it("works the screening example: 1% prior, 90% / 9% test", () => {
    const r = update(0.01, { ifH: 0.9, ifNotH: 0.09, observed: true });
    if (!r.ok) throw new Error(r.error);
    expect(r.step.jointH).toBeCloseTo(0.009, 12);
    expect(r.step.jointNotH).toBeCloseTo(0.0891, 12);
    expect(r.step.total).toBeCloseTo(0.0981, 12);
    expect(r.step.posterior).toBeCloseTo(0.009 / 0.0981, 12);
    expect(r.step.bayesFactor).toBeCloseTo(10, 12);
    expect(r.step.decibans).toBeCloseTo(10, 12);
    expect(r.step.priorOdds).toBeCloseTo(1 / 99, 12);
    // Odds form: posterior odds = prior odds × Bayes factor.
    expect(r.step.posteriorOdds).toBeCloseTo(r.step.priorOdds * r.step.bayesFactor, 12);
  });

  it("conditions on ¬E when the evidence was observed not to happen", () => {
    const r = update(0.01, { ifH: 0.9, ifNotH: 0.09, observed: false });
    if (!r.ok) throw new Error(r.error);
    expect(r.step.ifH).toBeCloseTo(0.1, 12);
    expect(r.step.ifNotH).toBeCloseTo(0.91, 12);
    expect(r.step.posterior).toBeCloseTo(0.001 / (0.001 + 0.99 * 0.91), 12);
    expect(r.step.decibans).toBeLessThan(0);
  });

  it("never moves a dogmatic prior of 0 or 1", () => {
    for (const prior of [0, 1]) {
      const r = update(prior, { ifH: 0.2, ifNotH: 0.9, observed: true });
      if (!r.ok) throw new Error(r.error);
      expect(r.step.posterior).toBe(prior);
    }
    const certain = update(1, { ifH: 0.5, ifNotH: 0.5, observed: true });
    expect(certain.ok && certain.step.priorOdds).toBe(Number.POSITIVE_INFINITY);
  });

  it("treats evidence only H allows as conclusive", () => {
    const r = update(0.3, { ifH: 0.5, ifNotH: 0, observed: true });
    if (!r.ok) throw new Error(r.error);
    expect(r.step.posterior).toBe(1);
    expect(r.step.bayesFactor).toBe(Number.POSITIVE_INFINITY);
    expect(r.step.posteriorOdds).toBe(Number.POSITIVE_INFINITY);
  });

  it("refuses evidence that is impossible on every open hypothesis", () => {
    const r = update(0, { ifH: 0.5, ifNotH: 0, observed: true });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toMatch(/impossible/);
    expect(update(0.5, { ifH: 0, ifNotH: 0, observed: true }).ok).toBe(false);
  });

  it("refuses numbers that aren't probabilities", () => {
    expect(update(1.2, { ifH: 0.5, ifNotH: 0.5, observed: true }).ok).toBe(false);
    expect(update(Number.NaN, { ifH: 0.5, ifNotH: 0.5, observed: true }).ok).toBe(false);
    expect(update(0.5, { ifH: -0.1, ifNotH: 0.5, observed: true }).ok).toBe(false);
    expect(update(0.5, { ifH: 0.5, ifNotH: 2, observed: true }).ok).toBe(false);
  });

  it("gives odds of a certainty as infinite", () => {
    expect(odds(1)).toBe(Number.POSITIVE_INFINITY);
    expect(odds(0.75)).toBe(3);
  });
});

describe("run", () => {
  it("chains posteriors into priors", () => {
    const r = run(preset("test-again")!.scenario);
    expect(r.steps).toHaveLength(2);
    expect(r.steps[1]!.prior).toBe(r.steps[0]!.posterior);
  });

  it("stops at an impossible step and reports which", () => {
    const r = run({
      prior: 0.5,
      evidence: [
        { label: "a", ifH: 1, ifNotH: 0, observed: true },
        { label: "b", ifH: 0, ifNotH: 0.5, observed: true },
      ],
    });
    expect(r.steps).toHaveLength(1);
    expect(r.posterior).toBe(1);
    expect(r.error?.index).toBe(1);
  });

  it("with no evidence leaves the prior alone", () => {
    expect(run({ prior: 0.2, evidence: [] })).toEqual({ steps: [], posterior: 0.2 });
  });

  it("ends in the same place whatever the order of evidence", () => {
    const { scenario } = preset("coin")!;
    const forward = run(scenario).posterior;
    const orders = [
      [0, 1, 2],
      [1, 0, 2],
      [2, 1, 0],
      [1, 2, 0],
    ];
    for (const order of orders) {
      const evidence = order.map((i) => scenario.evidence[i]!);
      expect(run({ prior: scenario.prior, evidence }).posterior).toBeCloseTo(forward, 12);
    }
    // Two heads and a tail: likelihood ratio (3/2)² × (1/2) = 9/8 on even odds.
    expect(forward).toBeCloseTo(9 / 17, 12);
  });
});

describe("updateMany", () => {
  it("solves Monty Hall: you pick door 1, the host opens door 3", () => {
    const post = updateMany([1 / 3, 1 / 3, 1 / 3], [1 / 2, 1, 0])!;
    expect(post[0]).toBeCloseTo(1 / 3, 12);
    expect(post[1]).toBeCloseTo(2 / 3, 12);
    expect(post[2]).toBe(0);
  });

  it("agrees with the two-hypothesis update", () => {
    const r = update(0.15, { ifH: 0.8, ifNotH: 0.2, observed: true });
    expect(updateMany([0.15, 0.85], [0.8, 0.2])![0]).toBeCloseTo(r.ok ? r.step.posterior : -1, 12);
  });

  it("is undefined for impossible evidence and throws on mismatched lists", () => {
    expect(updateMany([0.5, 0.5], [0, 0])).toBeUndefined();
    expect(() => updateMany([1], [0.5, 0.5])).toThrow();
  });
});

describe("presets", () => {
  it("have unique ids and include the default", () => {
    const ids = presets.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(preset(DEFAULT_PRESET)).toBeDefined();
    expect(preset("nope")).toBeUndefined();
  });

  it("screening: about 9%", () => {
    expect(posteriorOf("screening")).toBeCloseTo(0.0917, 4);
  });

  it("test again: about 50% after a second positive", () => {
    expect(posteriorOf("test-again")).toBeCloseTo(0.5025, 4);
  });

  it("Casscells et al.: about 2%, not 95%", () => {
    expect(posteriorOf("casscells")).toBeCloseTo(0.001 / (0.001 + 0.999 * 0.05), 12);
    expect(posteriorOf("casscells")).toBeCloseTo(0.0196, 4);
  });

  it("Gigerenzer & Hoffrage mammography: 7.8%", () => {
    expect(posteriorOf("mammography")).toBeCloseTo(0.078, 3);
  });

  it("the cab: 12/29, about 41%", () => {
    expect(posteriorOf("cab")).toBeCloseTo(12 / 29, 12);
  });

  it("librarian or farmer: 1 in 6", () => {
    expect(posteriorOf("librarian")).toBeCloseTo(1 / 6, 12);
  });

  it("every preset runs without error and cites a real URL when it has a source", () => {
    for (const p of presets) {
      expect(run(p.scenario).error, p.id).toBeUndefined();
      if (p.source) expect(p.source.url).toMatch(/^https:\/\//);
    }
  });
});
