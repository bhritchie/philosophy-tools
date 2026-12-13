import { describe, expect, it } from "vitest";
import { formatDecibans, formatNumber, formatOdds, formatPercent, naturalFrequencies, parseProbability } from "./format";
import { validateScenario } from "./scenario";
import { preset } from "./presets";

describe("parseProbability", () => {
  it.each([
    ["5%", 0.05],
    ["5 %", 0.05],
    ["0.05", 0.05],
    [".05", 0.05],
    ["1/20", 0.05],
    ["1 / 1000", 0.001],
    ["1 in 1,000", 0.001],
    ["1 IN 4", 0.25],
    ["5", 0.05],
    ["100", 1],
    ["1", 1],
    ["0", 0],
    ["  9.6% ", 0.096],
  ])("reads %s", (text, p) => {
    expect(parseProbability(text)).toBeCloseTo(p, 12);
  });

  it.each(["", "abc", "150%", "101", "3/2", "1/0", "-5%", "5%%", "1e-3"])("rejects %j", (text) => {
    expect(parseProbability(text)).toBeUndefined();
  });
});

describe("formatPercent", () => {
  it.each([
    [0, "0%"],
    [1, "100%"],
    [0.0917, "9.2%"],
    [0.5, "50%"],
    [12 / 29, "41.4%"],
    [0.0196, "2%"],
    [0.001, "0.1%"],
    [0.00123, "0.12%"],
    [0.000004, "<0.001%"],
    [0.995, "99.5%"],
    [0.99917, "99.917%"],
    [0.9999999, ">99.999%"],
    [-0.1, "0%"],
    [1.1, "100%"],
  ])("%d → %s", (p, s) => {
    expect(formatPercent(p)).toBe(s);
  });

  it("never rounds a non-certainty to 0% or 100%", () => {
    for (const p of [1e-9, 1e-6, 0.00001, 0.99999, 0.999999, 1 - 1e-12]) {
      expect(formatPercent(p)).not.toMatch(/^(0|100)%$/);
    }
  });
});

describe("formatNumber, formatOdds and formatDecibans", () => {
  it("formats plain numbers", () => {
    expect(formatNumber(Number.POSITIVE_INFINITY)).toBe("∞");
    expect(formatNumber(1234.4)).toBe("1,234");
    expect(formatNumber(99)).toBe("99");
    expect(formatNumber(10)).toBe("10");
    expect(formatNumber(12.34)).toBe("12.3");
    expect(formatNumber(3.333)).toBe("3.3");
    expect(formatNumber(0.0123)).toBe("0.012");
  });

  it("formats odds as ratios", () => {
    expect(formatOdds(1 / 99)).toBe("1 : 99");
    expect(formatOdds(3)).toBe("3 : 1");
    expect(formatOdds(1)).toBe("1 : 1");
    expect(formatOdds(0)).toBe("0 : 1");
    expect(formatOdds(Number.POSITIVE_INFINITY)).toBe("1 : 0");
  });

  it("formats decibans with a sign", () => {
    expect(formatDecibans(10)).toBe("+10 dB");
    expect(formatDecibans(-3.0103)).toBe("−3 dB");
    expect(formatDecibans(6.0206)).toBe("+6 dB");
    expect(formatDecibans(1.76)).toBe("+1.8 dB");
    expect(formatDecibans(0.01)).toBe("0 dB");
    expect(formatDecibans(Number.POSITIVE_INFINITY)).toBe("+∞ dB");
    expect(formatDecibans(Number.NEGATIVE_INFINITY)).toBe("−∞ dB");
  });
});

describe("naturalFrequencies", () => {
  it("finds an exact population when there is one", () => {
    expect(naturalFrequencies(0.01, 0.9, 0.09)).toEqual({
      population: 10_000,
      h: 100,
      hAndE: 90,
      notH: 9900,
      notHAndE: 891,
      approximate: false,
    });
    expect(naturalFrequencies(0.15, 0.8, 0.2)).toEqual({
      population: 100,
      h: 15,
      hAndE: 12,
      notH: 85,
      notHAndE: 17,
      approximate: false,
    });
  });

  it("rounds when no small population is exact, and says so", () => {
    const f = naturalFrequencies(0.001, 1, 0.05);
    expect(f).toEqual({ population: 1000, h: 1, hAndE: 1, notH: 999, notHAndE: 50, approximate: true });
  });

  it("grows the population until the H group shows the evidence", () => {
    const f = naturalFrequencies(0.00001234, 0.5, 0.1);
    expect(f.hAndE).toBeGreaterThanOrEqual(1);
    expect(f.approximate).toBe(true);
    expect(f.h + f.notH).toBe(f.population);
  });

  it("copes with a zero prior", () => {
    const f = naturalFrequencies(0, 0.5, 0.1);
    expect(f.h).toBe(0);
    expect(f.notHAndE).toBe(10);
  });
});

describe("validateScenario", () => {
  const good = preset("test-again")!.scenario;

  it("accepts a well-formed scenario and returns a clean copy", () => {
    const v = validateScenario({ ...good, extra: 1 });
    expect(v).toEqual(good);
    expect(v).not.toBe(good);
  });

  it.each([
    ["not an object", 5],
    ["null", null],
    ["missing hypothesis", { ...good, hypothesis: undefined }],
    ["long label", { ...good, alternative: "x".repeat(201) }],
    ["bad prior", { ...good, prior: 2 }],
    ["prior as text", { ...good, prior: "0.5" }],
    ["evidence not a list", { ...good, evidence: {} }],
    ["too much evidence", { ...good, evidence: Array(13).fill(good.evidence[0]) }],
    ["evidence item not an object", { ...good, evidence: [3] }],
    ["evidence without label", { ...good, evidence: [{ ifH: 0.5, ifNotH: 0.5, observed: true }] }],
    ["bad likelihood", { ...good, evidence: [{ label: "a", ifH: 1.5, ifNotH: 0.5, observed: true }] }],
    ["bad second likelihood", { ...good, evidence: [{ label: "a", ifH: 0.5, ifNotH: "x", observed: true }] }],
    ["observed not boolean", { ...good, evidence: [{ label: "a", ifH: 0.5, ifNotH: 0.5, observed: 1 }] }],
  ])("rejects %s", (_, data) => {
    expect(validateScenario(data)).toBeUndefined();
  });
});
