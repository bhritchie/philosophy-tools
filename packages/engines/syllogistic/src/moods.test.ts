import { describe, expect, it } from "vitest";
import type { Argument } from "./model";
import { MOODS, findMood, fromMood, nameOf, shapeOf, standardOrder } from "./moods";

describe("moods", () => {
  it("has 24 names, unique by mood and figure", () => {
    expect(MOODS).toHaveLength(24);
    expect(new Set(MOODS.map((m) => m.mood + m.figure)).size).toBe(24);
    expect(MOODS.filter((m) => m.subaltern).map((m) => m.name)).toEqual(["Barbari", "Celaront", "Cesaro", "Camestrop", "Camenop"]);
  });

  it("names agree with the vowels (except the fourth figure’s Bramantip)", () => {
    for (const m of MOODS) {
      const vowels = m.name.toLowerCase().replace(/[^aeiou]/g, "").slice(0, 3).toUpperCase();
      if (m.name !== "Bramantip") expect([m.name, vowels]).toEqual([m.name, m.mood]);
    }
  });

  it("finds moods by name, alias or letters", () => {
    expect(findMood("Ferio")).toEqual({ mood: "EIO", figure: 1 });
    expect(findMood("bamalip")).toEqual({ mood: "AAI", figure: 4 });
    expect(findMood("EIO-3")).toEqual({ mood: "EIO", figure: 3 });
    expect(findMood("aai 4")).toEqual({ mood: "AAI", figure: 4 });
    expect(findMood("Bocardo2")).toBeUndefined();
    expect(nameOf("AAA", 2)).toBeUndefined();
  });

  it("every mood round-trips through its shape", () => {
    for (const m of MOODS) {
      const shape = shapeOf(fromMood(m.mood, m.figure));
      expect(shape).toMatchObject({ ok: true, shape: { mood: m.mood, figure: m.figure, minor: "S", middle: "M", major: "P" } });
    }
  });

  it("finds the major premise when the minor comes first", () => {
    const arg = fromMood("EIO", 1);
    const swapped: Argument = { ...arg, premises: [arg.premises[1], arg.premises[0]] as Argument["premises"] };
    const shape = shapeOf(swapped);
    if (!shape.ok) throw new Error(shape.reason);
    expect(shape.shape).toMatchObject({ mood: "EIO", figure: 1, majorPremise: 1, minorPremise: 0 });
    expect(standardOrder(swapped, shape.shape).premises).toEqual(arg.premises);
  });

  it("explains what isn’t a standard syllogism", () => {
    const base = fromMood("AAA", 1);
    const reason = (a: Argument) => {
      const r = shapeOf(a);
      return r.ok ? "" : r.reason;
    };
    expect(reason({ ...base, premises: [base.premises[0]] as Argument["premises"] })).toMatch(/two premises/);
    expect(reason({ ...base, conclusion: { form: "A", subject: "S", predicate: "S" } })).toMatch(/same term/);
    expect(reason({ ...base, conclusion: { form: "A", subject: "S", predicate: "Q" } })).toMatch(/exactly three terms; this argument has 4/);
    expect(reason({ ...base, conclusion: { form: "A", subject: "M", predicate: "P" } })).toMatch(/middle term/);
  });

  it("uses the labels given", () => {
    const arg = fromMood("AAA", 1, { S: "Greeks", M: "men", P: "mortal" });
    expect(arg.labels).toEqual({ S: "Greeks", M: "men", P: "mortal" });
    expect(() => fromMood("AAX", 1)).toThrow();
  });
});
