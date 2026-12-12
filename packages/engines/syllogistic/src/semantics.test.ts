import { describe, expect, it } from "vitest";
import { type Argument, PROFILES, type Profile } from "./model";
import { MOODS, allCombinations, fromMood } from "./moods";
import { asSets, check, existenceNeeded, holds, models } from "./semantics";

const validMoods = (profile: Profile) =>
  allCombinations()
    .filter(({ mood, figure }) => check(fromMood(mood, figure), profile).valid)
    .map(({ mood, figure }) => `${mood}${figure}`);

describe("validity by profile", () => {
  it("modern: the 15 unconditionally valid moods", () => {
    const valid = validMoods("modern");
    expect(valid).toHaveLength(15);
    const names = MOODS.filter((m) => valid.includes(`${m.mood}${m.figure}`)).map((m) => m.name);
    expect(names.sort()).toEqual(
      ["Barbara", "Celarent", "Darii", "Ferio", "Cesare", "Camestres", "Festino", "Baroco", "Disamis", "Datisi", "Bocardo", "Ferison", "Camenes", "Dimaris", "Fresison"].sort(),
    );
  });

  it.each(["nonempty", "medieval"] as Profile[])("%s: exactly the 24 named moods", (profile) => {
    const valid = validMoods(profile);
    expect(valid.sort()).toEqual(MOODS.map((m) => `${m.mood}${m.figure}`).sort());
  });
});

describe("existence needed on the modern reading", () => {
  const needs: [string, string][] = [
    ["Barbari", "S"],
    ["Celaront", "S"],
    ["Cesaro", "S"],
    ["Camestrop", "S"],
    ["Darapti", "M"],
    ["Felapton", "M"],
    ["Bramantip", "P"],
    ["Camenop", "S"],
    ["Fesapo", "M"],
  ];
  it.each(needs)("%s needs %s", (name, term) => {
    const m = MOODS.find((x) => x.name === name);
    if (!m) throw new Error(name);
    expect(existenceNeeded(fromMood(m.mood, m.figure))).toEqual([[term]]);
  });

  it("nothing for a mood valid already, or one invalid on every reading", () => {
    expect(existenceNeeded(fromMood("AAA", 1))).toEqual([]);
    expect(existenceNeeded(fromMood("AAA", 2))).toEqual([]);
  });
});

describe("truth conditions", () => {
  const empty = { terms: ["S", "P"], inhabited: [true, false, false, false] };
  it("modern: with S empty, A and E are true, I and O false", () => {
    const at = (form: "A" | "E" | "I" | "O", profile: Profile) => holds({ form, subject: "S", predicate: "P" }, empty, profile);
    expect([at("A", "modern"), at("E", "modern"), at("I", "modern"), at("O", "modern")]).toEqual([true, true, false, false]);
    expect([at("A", "medieval"), at("E", "medieval"), at("I", "medieval"), at("O", "medieval")]).toEqual([false, true, false, true]);
  });

  it("models come smallest first, the empty universe last", () => {
    const first = [...models(["S"])].map((m) => m.inhabited.filter(Boolean).length);
    expect(first).toEqual([1, 1, 2, 0]);
  });
});

describe("counterexamples", () => {
  it("are as small as possible, and shown as sets", () => {
    const v = check(fromMood("AAA", 2), "nonempty");
    expect(v.valid).toBe(false);
    if (v.valid) return;
    const sets = asSets(v.counterexample);
    expect(sets.members.M?.length).toBeGreaterThan(0);
    // All P are M, all S are M, but not all S are P.
    expect(sets.members.S?.some((x) => !sets.members.P?.includes(x))).toBe(true);
  });

  it("refuses more than four terms", () => {
    const arg: Argument = {
      premises: [
        { form: "A", subject: "a", predicate: "b" },
        { form: "A", subject: "c", predicate: "d" },
      ],
      conclusion: { form: "A", subject: "a", predicate: "e" },
      labels: {},
    };
    expect(() => check(arg, "modern")).toThrow(/At most 4/);
  });

  it("handles a four-term sorites", () => {
    const arg: Argument = {
      premises: [
        { form: "A", subject: "a", predicate: "b" },
        { form: "A", subject: "b", predicate: "c" },
        { form: "A", subject: "c", predicate: "d" },
      ],
      conclusion: { form: "A", subject: "a", predicate: "d" },
      labels: {},
    };
    for (const p of PROFILES) expect(check(arg, p).valid).toBe(true);
  });
});
