import { describe, expect, it } from "vitest";
import { MAX_PREMISSES, PRESETS, type Step, analyse, countThemata, leaves, parseArgument, symbolic } from "./index";

function arg(text: string) {
  const a = parseArgument(text);
  if (!a.ok) throw new Error(a.error.message);
  return a.argument;
}

function outline(s: Step): string {
  const seq = `${s.premisses.map(symbolic).join(", ")} ⊢ ${symbolic(s.conclusion)}`;
  if (s.rule === "indemonstrable") return `${seq} [${s.number}]`;
  if (s.rule === "thema1") return `${seq} [thema1: ${outline(s.from)}]`;
  return `${seq} [${s.rule}: ${outline(s.left)}; ${outline(s.right)}]`;
}

const preset = (id: string) => arg(PRESETS.find((p) => p.id === id)?.text ?? "");

describe("analyse", () => {
  it("finds an indemonstrable with no themata", () => {
    const a = analyse(arg("p → q, p ⊢ q"));
    expect(a.found && a.themata).toBe(0);
  });

  it("joins a chain with the third thema", () => {
    const a = analyse(arg("p → q, q → r, p ⊢ r"));
    expect(a.found).toBe(true);
    if (!a.found) return;
    expect(a.step.rule).toBe("thema3");
    expect(leaves(a.step).map((l) => l.number)).toEqual([1, 1]);
  });

  it("uses a premiss twice with the second thema", () => {
    const a = analyse(preset("duplicated"));
    expect(a.found && a.step.rule).toBe("thema2");
  });

  it("analyses a second then a third indemonstrable", () => {
    const a = analyse(preset("second-third"));
    expect(a.found).toBe(true);
    if (a.found) expect(leaves(a.step).map((l) => l.number).sort()).toEqual([2, 3]);
  });

  it("follows Chrysippus’ dog through two fifth indemonstrables", () => {
    const a = analyse(preset("dog"));
    expect(a.found).toBe(true);
    if (!a.found) return;
    expect(leaves(a.step).map((l) => l.number)).toEqual([5, 5]);
    expect(leaves(a.step).every((l) => l.number === 5)).toBe(true);
    expect(leaves(a.step)[0]?.extended).toBe(true);
  });

  it("needs the first thema for a conditional and its contrary", () => {
    const a = analyse(preset("first-thema"));
    expect(a.found).toBe(true);
    if (!a.found) return;
    expect(a.step.rule).toBe("thema1");
    expect(outline(a.step)).toContain("thema1");
  });

  it("reasons by cases with an exclusive disjunction", () => {
    const a = analyse(arg("p ⊻ q, p → r, q → r ⊢ r"));
    expect(a.found).toBe(true);
    if (a.found) expect(countThemata(a.step)).toBe(a.themata);
  });

  it("uses the fourth thema when a step uses old and new premisses", () => {
    const a = analyse(arg("p ⊻ q, p → r, q → r ⊢ r"));
    expect(a.found && outline(a.step)).toContain("thema4");
  });

  it("does a long chain quickly", () => {
    const start = Date.now();
    const a = analyse(arg("p → q, q → r, r → s, s → t, t → u, p ⊢ u"));
    expect(a.found && a.themata).toBe(4);
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it("does not find conditional proof, which the Stoics lacked", () => {
    expect(analyse(arg("p → q, q → r ⊢ p → r"))).toEqual({ found: false, reason: "not-found" });
  });

  it("rejects a one-premiss argument", () => {
    expect(analyse(arg("p ∧ q ⊢ p"))).toEqual({ found: false, reason: "one-premiss" });
    expect(analyse(arg("p\np\ntherefore p"))).toEqual({ found: false, reason: "one-premiss" });
  });

  it("gives up on large inputs", () => {
    const many = Array.from({ length: MAX_PREMISSES + 1 }, (_, i) => `p${i}`).join(", ");
    expect(analyse(arg(`${many} ⊢ q`))).toEqual({ found: false, reason: "too-big" });
    const start = Date.now();
    const hard = analyse(arg("p→q, q→r, r→s, s→t, t→u, u→v ⊢ p → v"));
    expect(hard.found).toBe(false);
    expect(Date.now() - start).toBeLessThan(2000);
  });

  it("does not analyse an invalid argument", () => {
    expect(analyse(arg("p → q, q ⊢ p")).found).toBe(false);
  });

  it("finds every preset that should be a syllogism", () => {
    const syllogisms = ["first", "second", "third", "fourth", "fifth", "negated-antecedent", "duplicated", "chain", "second-third", "dog", "first-thema", "symbols"];
    for (const id of syllogisms) expect(analyse(preset(id)).found, id).toBe(true);
  });
});
