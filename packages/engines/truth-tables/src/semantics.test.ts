import { describe, expect, it } from "vitest";
import { type Item, parseProblem } from "./problem";
import { analyse, compareLetters, compile, evaluate, lettersOf, nodeValues, rowValues, subformulas } from "./semantics";
import { formula } from "./syntax";
import { print } from "./print";

function items(text: string): Item[] {
  const r = parseProblem(text);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.items;
}

function analysis(text: string, order: "true-first" | "false-first" = "true-first") {
  const r = analyse(items(text), order);
  if (!r.ok) throw new Error(r.reason);
  return r.analysis;
}

const column = (c: Uint8Array) => [...c].map((v) => (v ? "T" : "F")).join("");

describe("letters", () => {
  it("sorts alphabetically, lower case first, then numbers, then primes", () => {
    expect(lettersOf([formula("r ∧ q1 ∧ Q ∧ q ∧ q10 ∧ q2 ∧ q′ ∧ a")])).toEqual(["a", "q", "q′", "q1", "q2", "q10", "Q", "r"]);
    expect(compareLetters("p", "p")).toBe(0);
  });

  it("ignores constants", () => {
    expect(lettersOf([formula("⊤ → ⊥")])).toEqual([]);
  });
});

describe("rows", () => {
  it("lists rows true-first with the first letter changing slowest", () => {
    expect([0, 1, 2, 3].map((r) => rowValues(r, 2))).toEqual([
      [true, true],
      [true, false],
      [false, true],
      [false, false],
    ]);
  });

  it("can list rows false-first", () => {
    expect([0, 1, 2, 3].map((r) => rowValues(r, 2, "false-first"))).toEqual([
      [false, false],
      [false, true],
      [true, false],
      [true, true],
    ]);
  });
});

describe("evaluate", () => {
  const v = { p: true, q: false };
  it.each([
    ["p ∧ q", false],
    ["p ∨ q", true],
    ["p → q", false],
    ["q → p", true],
    ["p ↔ q", false],
    ["p ⊕ q", true],
    ["p ↑ q", true],
    ["p ↓ q", false],
    ["¬q", true],
    ["⊤", true],
    ["⊥", false],
  ])("%s is %s when p is true and q false", (f, expected) => {
    expect(evaluate(formula(f), v)).toBe(expected);
    expect(compile(formula(f), ["p", "q"])([true, false])).toBe(expected);
  });

  it("refuses a letter with no value", () => {
    expect(() => evaluate(formula("r"), v)).toThrow(/No value for r/);
    expect(() => compile(formula("r"), ["p"])).toThrow(/No value for r/);
  });

  it("gives the value of every node", () => {
    const f = formula("¬(p ∧ q)");
    const values = nodeValues(f, v);
    expect(values.get(f)).toBe(true);
    expect(values.size).toBe(4);
  });
});

describe("subformulas", () => {
  it("lists subformulas inside first, each once", () => {
    const subs = subformulas(formula("(p ∧ q) → (p ∧ q)"), (g) => print(g));
    expect(subs.map((g) => print(g))).toEqual(["p", "q", "p ∧ q", "(p ∧ q) → (p ∧ q)"]);
  });
});

describe("analyse: single formulas", () => {
  it.each([
    ["p ∨ ¬p", "tautology", 2],
    ["p ∧ ¬p", "contradiction", 0],
    ["p → q", "contingent", 3],
    ["((p → q) → p) → p", "tautology", 4],
    ["q → (p → q)", "tautology", 4],
    ["⊤", "tautology", 1],
    ["⊥", "contradiction", 0],
  ])("%s is a %s, true in %i rows", (f, status, trueRows) => {
    const a = analysis(f);
    expect(a.verdicts[0]).toEqual({ status, trueRows });
  });

  it("builds the column true-first by default", () => {
    expect(column(analysis("p → q").columns[0] as Uint8Array)).toBe("TFTT");
    expect(column(analysis("p → q", "false-first").columns[0] as Uint8Array)).toBe("TTFT");
  });

  it("has one row for a formula with no letters", () => {
    expect(analysis("⊤ ∧ ⊥").rows).toBe(1);
  });
});

describe("analyse: sets and equivalence", () => {
  it("finds De Morgan’s equivalence", () => {
    expect(analysis("¬(p ∧ q)\n¬p ∨ ¬q").equivalent).toEqual([[0, 1]]);
  });

  it("groups equivalent formulas and leaves the rest out", () => {
    expect(analysis("p → q\n¬q → ¬p\nq → p\n¬p ∨ q").equivalent).toEqual([[0, 1, 3]]);
  });

  it("finds an inconsistent set", () => {
    const a = analysis("p → q\nq → r\np\n¬r");
    expect(a.allTrueRows).toEqual([]);
    expect(a.contradictory).toEqual([]);
  });

  it("finds the rows where a consistent set is true", () => {
    const a = analysis("p ∨ q\n¬p ∨ ¬q");
    expect(a.allTrueRows).toEqual([1, 2]);
  });

  it("finds pairs that can’t both be true", () => {
    expect(analysis("p\n¬p\nq").contradictory).toEqual([[0, 1]]);
  });
});

describe("analyse: arguments", () => {
  it.each([
    ["p → q\np\n∴ q", true, []],
    ["p → q\n¬q\n∴ ¬p", true, []],
    ["p ∨ q\n¬p\n∴ q", true, []],
    ["p → q\nq → r\n∴ p → r", true, []],
    ["p ∨ q\np → r\nq → r\n∴ r", true, []],
    ["p\n¬p\n∴ q", true, []],
    ["∴ p ∨ ¬p", true, []],
    ["p → q\nq\n∴ p", false, [2]],
    ["p → q\n¬p\n∴ ¬q", false, [2]],
    ["p ∨ q, p ⊨ ¬q", false, [0]],
  ])("%j valid: %s, counterexamples %j", (text, valid, counterexamples) => {
    expect(analysis(text).argument).toEqual({ valid, counterexamples });
  });

  it("has no argument verdict without a conclusion", () => {
    expect(analysis("p\nq").argument).toBeUndefined();
  });
});

describe("analyse: limits", () => {
  it("handles 16 letters", () => {
    const letters = "abcdefghijklmnop".split("");
    const a = analysis(letters.join(" ∨ "));
    expect(a.rows).toBe(65536);
    expect(a.verdicts[0]?.trueRows).toBe(65535);
  });

  it("refuses 17 letters", () => {
    const r = analyse(items("abcdefghijklmnopq".split("").join(" ∧ ")));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe("17 sentence letters would need 131,072 rows; the limit is 16 letters.");
      expect(r.letters).toHaveLength(17);
    }
  });
});
