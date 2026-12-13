import { describe, expect, it } from "vitest";
import { PRESETS, check, parseArgument } from "./index";

function report(text: string) {
  const a = parseArgument(text);
  if (!a.ok) throw new Error(a.error.message);
  return check(a.argument);
}

describe("check", () => {
  it("writes the argument as a mode and a mode-argument", () => {
    const r = report("If Plato is alive, Plato breathes\nPlato is alive\ntherefore Plato breathes");
    expect(r.verdict).toBe("indemonstrable");
    expect(r.mode).toEqual(["If the first, the second", "the first", "therefore the second"]);
    expect(r.modeArgument).toEqual(["If Plato is alive, Plato breathes", "but the first", "therefore the second"]);
    expect(r.symbols).toBe("p → q, p ⊢ q");
    expect(r.conditional).toBe("If both (if Plato is alive, Plato breathes) and Plato is alive, Plato breathes");
    expect(r.atoms).toEqual([
      { name: "Plato is alive", ordinal: "the first", letter: "p" },
      { name: "Plato breathes", ordinal: "the second", letter: "q" },
    ]);
  });

  it("gives each preset its expected verdict", () => {
    const expected: Record<string, string> = {
      first: "indemonstrable",
      second: "indemonstrable",
      third: "indemonstrable",
      fourth: "indemonstrable",
      fifth: "indemonstrable",
      "negated-antecedent": "indemonstrable",
      duplicated: "syllogism",
      chain: "syllogism",
      "second-third": "syllogism",
      dog: "syllogism",
      "first-thema": "syllogism",
      "one-premiss": "valid-unanalysed",
      redundant: "redundant",
      affirming: "invalid",
      symbols: "indemonstrable",
    };
    for (const p of PRESETS) expect(report(p.text).verdict, p.id).toBe(expected[p.id]);
  });

  it("gives a counterexample for an invalid argument", () => {
    const r = report("If it is day, it is light\nit is light\ntherefore it is day");
    expect(r.counterexample).toEqual({ "it is day": false, "it is light": true });
  });

  it("uses the single premiss as the conditional’s antecedent", () => {
    expect(report("p ∧ q ⊢ p").conditional).toBe("If both p and q, p");
  });

  it("says when a table is too big", () => {
    const atoms = Array.from({ length: 13 }, (_, i) => `a${i}`);
    expect(report(`${atoms.join(" ∧ ")}, b ⊢ a0`).verdict).toBe("unknown");
  });
});
