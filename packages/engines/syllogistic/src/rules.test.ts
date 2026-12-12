import { describe, expect, it } from "vitest";
import { PROFILES } from "./model";
import { allCombinations, fromMood, shapeOf } from "./moods";
import { checkRules, distributes } from "./rules";
import { check } from "./semantics";

describe("the traditional rules agree with the model search", () => {
  it.each(PROFILES)("on every mood and figure, %s", (profile) => {
    for (const { mood, figure } of allCombinations()) {
      const arg = fromMood(mood, figure);
      const shape = shapeOf(arg);
      if (!shape.ok) throw new Error(shape.reason);
      const rulesOk = checkRules(arg, shape.shape, profile).every((r) => r.ok);
      expect([mood, figure, rulesOk]).toEqual([mood, figure, check(arg, profile).valid]);
    }
  });
});

describe("rules", () => {
  it("distribution", () => {
    const p = (form: "A" | "E" | "I" | "O") => ({ form, subject: "S", predicate: "P" });
    expect([distributes(p("A"), "S"), distributes(p("A"), "P")]).toEqual([true, false]);
    expect([distributes(p("E"), "S"), distributes(p("E"), "P")]).toEqual([true, true]);
    expect([distributes(p("I"), "S"), distributes(p("I"), "P")]).toEqual([false, false]);
    expect([distributes(p("O"), "S"), distributes(p("O"), "P")]).toEqual([false, true]);
  });

  it("names the broken rule", () => {
    const arg = fromMood("AAA", 2);
    const shape = shapeOf(arg);
    if (!shape.ok) throw new Error();
    const broken = checkRules(arg, shape.shape, "nonempty").filter((r) => !r.ok);
    expect(broken.map((r) => r.fallacy)).toEqual(["Undistributed middle"]);
  });

  it("the existential fallacy only counts on the modern reading", () => {
    const arg = fromMood("AAI", 3);
    const shape = shapeOf(arg);
    if (!shape.ok) throw new Error();
    const rule = (p: "modern" | "nonempty") => checkRules(arg, shape.shape, p).find((r) => r.id === "existential");
    expect(rule("modern")).toMatchObject({ ok: false, applies: true });
    expect(rule("nonempty")).toMatchObject({ ok: true, applies: false });
  });
});
