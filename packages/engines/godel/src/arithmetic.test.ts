import { describe, expect, it } from "vitest";
import {
  type Formula,
  evaluate,
  formulaTokens,
  freeVariables,
  parseFormula,
  parseTerm,
  sameFormula,
  showFormula,
  showTerm,
  substitute,
  termTokens,
} from "./arithmetic";

function parse(text: string): Formula {
  const p = parseFormula(text);
  if (!p.ok) throw new Error(`${text}: ${p.error}`);
  return p.value;
}

const canon = (text: string) => showFormula(parse(text));

describe("parsing and printing the toy arithmetic", () => {
  it("brackets every binary connective, + and ×, and groups → to the right", () => {
    expect(canon("0 = 0 → S0 = S0 → 0 = 0")).toBe("(0 = 0 → (S0 = S0 → 0 = 0))");
    expect(canon("x + y × z = 0")).toBe("(x + (y × z)) = 0");
    expect(canon("x + y + z = 0")).toBe("((x + y) + z) = 0");
    expect(canon("0=0 & 0=0 | 0=0")).toBe("((0 = 0 ∧ 0 = 0) ∨ 0 = 0)");
    expect(canon("0=0 <-> ~0=0")).toBe("(0 = 0 ↔ ¬0 = 0)");
  });

  it("accepts ASCII aliases and spells quantifiers and primes", () => {
    expect(canon("Ax Ey' x = S y'")).toBe("∀x∃y′ x = Sy′");
    expect(canon("!x=0 /\\ x*y=0 \\/ x·y=0 ⊃ 0=0")).toBe("(((¬x = 0 ∧ (x × y) = 0) ∨ (x × y) = 0) → 0 = 0)");
  });

  it("tells a bracketed term from a bracketed formula", () => {
    expect(canon("(x + y) = z")).toBe("(x + y) = z");
    expect(canon("((x + y) = z)")).toBe("(x + y) = z");
    expect(canon("(0 = 0 → 0 = 0)")).toBe("(0 = 0 → 0 = 0)");
    expect(canon("S(x + y) = d(SS0)")).toBe("S(x + y) = d(SS0)");
  });

  it("parses predicate letters with several arguments", () => {
    expect(canon("P(x) → Q'(x, S0)")).toBe("(P(x) → Q′(x, S0))");
    expect(formulaTokens(parse("Q'(x, y)"))).toEqual(["Q′", "(", "x", ",", "y", ")"]);
  });

  it("spells numerals digit by digit", () => {
    expect(formulaTokens(parse("102 = x"))).toEqual(["1", "0", "2", "=", "x"]);
    expect(canon("007 = 7")).toBe("7 = 7");
  });

  it("reports errors with their column", () => {
    expect(parseFormula("")).toEqual({ ok: false, error: "Type a formula.", column: 1 });
    expect(parseFormula("0 = ")).toMatchObject({ ok: false, error: "The formula is incomplete.", column: 5 });
    expect(parseFormula("0 = 0 )")).toMatchObject({ ok: false, error: "Unexpected “)”.", column: 7 });
    expect(parseFormula("0 # 0")).toMatchObject({ ok: false, error: "“#” is not a symbol of the language.", column: 3 });
    expect(parseFormula("∀0 0 = 0")).toMatchObject({ ok: false, column: 2 });
    expect(parseFormula("'x = 0")).toMatchObject({ ok: false, column: 1 });
    expect(parseFormula("x = = 0")).toMatchObject({ ok: false, column: 5 });
    expect(parseFormula("x")).toMatchObject({ ok: false, error: "Expected “=” here." });
    expect(parseFormula("d x = 0")).toMatchObject({ ok: false, error: "Expected “(” here." });
    expect(parseFormula("¬")).toMatchObject({ ok: false, error: "The formula is incomplete." });
  });

  it("parses terms on their own", () => {
    const t = parseTerm("S(x + 1) × d(0)");
    expect(t.ok && showTerm(t.value)).toBe("(S(x + 1) × d(0))");
    expect(t.ok && termTokens(t.value).length).toBe(13);
    expect(parseTerm("")).toMatchObject({ ok: false });
    expect(parseTerm("x =")).toMatchObject({ ok: false });
  });
});

describe("variables, substitution and evaluation", () => {
  it("finds free variables", () => {
    expect([...freeVariables(parse("∀x x = y ∧ P(z) → ¬x = 0"))].sort()).toEqual(["x", "y", "z"]);
    expect([...freeVariables(parse("∃y x = y + y"))]).toEqual(["x"]);
    expect([...freeVariables(parse("S0 × 0 = d(0)"))]).toEqual([]);
  });

  it("substitutes for free occurrences only", () => {
    const f = parse("x = 0 ∧ ∀x x = x ∨ P(x, S x) ↔ ¬d(x) = x");
    expect(showFormula(substitute(f, "x", { k: "num", n: 12n }))).toBe(
      "(((12 = 0 ∧ ∀x x = x) ∨ P(12, S12)) ↔ ¬d(12) = 12)",
    );
  });

  it("evaluates closed quantifier-free formulas", () => {
    const id = (n: bigint) => n;
    expect(evaluate(parse("S0 + S0 = SS0"), id)).toBe(true);
    expect(evaluate(parse("2 × 3 = 7"), id)).toBe(false);
    expect(evaluate(parse("d(4) = 4 ∧ ¬0 = 1"), id)).toBe(true);
    expect(evaluate(parse("0 = 1 ∨ 1 = 1"), id)).toBe(true);
    expect(evaluate(parse("0 = 1 → 1 = 2"), id)).toBe(true);
    expect(evaluate(parse("0 = 1 ↔ 1 = 2"), id)).toBe(true);
    expect(evaluate(parse("x = 0"), id)).toBeUndefined();
    expect(evaluate(parse("S x = 0"), id)).toBeUndefined();
    expect(evaluate(parse("d(x) = 0"), id)).toBeUndefined();
    expect(evaluate(parse("¬x + 1 = 0"), id)).toBeUndefined();
    expect(evaluate(parse("x = 0 ∧ 0 = 0"), id)).toBeUndefined();
    expect(evaluate(parse("∀x x = x"), id)).toBeUndefined();
  });

  it("compares formulas by their canonical strings", () => {
    expect(sameFormula(parse("0=0->0=0"), parse("(0 = 0 → 0 = 0)"))).toBe(true);
    expect(sameFormula(parse("0=0"), parse("S0=0"))).toBe(false);
  });
});
