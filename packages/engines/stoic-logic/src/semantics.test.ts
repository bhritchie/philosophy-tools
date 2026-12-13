import { describe, expect, it } from "vitest";
import { MAX_ATOMS, and, atom, cond, evaluate, ior, not, or, parseArgument, redundantPremisses, truthTableValidity } from "./index";

const p = atom("p");
const q = atom("q");
const r = atom("r");

function arg(text: string) {
  const a = parseArgument(text);
  if (!a.ok) throw new Error(a.error.message);
  return a.argument;
}

describe("evaluate", () => {
  it("reads the Stoic disjunction as exactly one true", () => {
    expect(evaluate(or(p, q), { p: true, q: true })).toBe(false);
    expect(evaluate(or(p, q), { p: true, q: false })).toBe(true);
    expect(evaluate(or(p, q, r), { p: false, q: false, r: false })).toBe(false);
    expect(evaluate(or(p, q, r), { p: false, q: true, r: false })).toBe(true);
    expect(evaluate(ior(p, q), { p: true, q: true })).toBe(true);
    expect(evaluate(ior(p, q), {})).toBe(false);
  });

  it("reads the conditional as Philo did", () => {
    expect(evaluate(cond(p, q), { p: true, q: false })).toBe(false);
    expect(evaluate(cond(p, q), { p: false, q: false })).toBe(true);
    expect(evaluate(and(p, not(q)), { p: true })).toBe(true);
  });
});

describe("truthTableValidity", () => {
  it("accepts the indemonstrables", () => {
    expect(truthTableValidity(arg("p → q, ¬q ⊢ ¬p"))).toEqual({ valid: true });
    expect(truthTableValidity(arg("p ⊻ q, p ⊢ ¬q"))).toEqual({ valid: true });
  });

  it("gives a counterexample", () => {
    expect(truthTableValidity(arg("p → q, q ⊢ p"))).toEqual({ valid: false, counterexample: { p: false, q: true } });
  });

  it("shows that the fourth needs exclusive disjunction", () => {
    expect(truthTableValidity(arg("p ∨ q, p ⊢ ¬q")).valid).toBe(false);
  });

  it("refuses very large tables", () => {
    const atoms = Array.from({ length: MAX_ATOMS + 1 }, (_, i) => `a${i}`).join(" ∧ ");
    expect(truthTableValidity(arg(`${atoms} ⊢ a0`)).valid).toBeUndefined();
  });
});

describe("redundantPremisses", () => {
  it("finds an idle premiss", () => {
    expect(redundantPremisses(arg("If it is day, it is light\nit is day\nvirtue benefits\ntherefore it is light"))).toEqual([2]);
    expect(redundantPremisses(arg("p → q, p ⊢ q"))).toEqual([]);
    expect(redundantPremisses(arg("p ⊢ p"))).toEqual([]);
  });
});
