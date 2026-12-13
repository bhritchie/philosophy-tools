import { describe, expect, it } from "vitest";
import { formula, parse, same } from "./syntax";
import { print } from "./print";

const read = (s: string) => print(formula(s));
const error = (s: string) => {
  const r = parse(s);
  if (r.ok) throw new Error(`Expected an error for ${s}`);
  return r.error;
};

describe("parse: symbols", () => {
  it.each([
    ["¬p ∧ q", "¬p ∧ q"],
    ["~p & q", "¬p ∧ q"],
    ["-p . q", "¬p ∧ q"],
    ["!p ^ q", "¬p ∧ q"],
    ["p · q", "p ∧ q"],
    ["p /\\ q", "p ∧ q"],
    ["p ∨ q", "p ∨ q"],
    ["p v q", "p ∨ q"],
    ["pvq", "p ∨ q"],
    ["p | q", "p ∨ q"],
    ["p \\/ q", "p ∨ q"],
    ["p → q", "p → q"],
    ["p ⊃ q", "p → q"],
    ["p -> q", "p → q"],
    ["p => q", "p → q"],
    ["p > q", "p → q"],
    ["p ↔ q", "p ↔ q"],
    ["p ≡ q", "p ↔ q"],
    ["p <-> q", "p ↔ q"],
    ["p <=> q", "p ↔ q"],
    ["p ⊕ q", "p ⊕ q"],
    ["p xor q", "p ⊕ q"],
    ["p ↑ q", "p ↑ q"],
    ["p nand q", "p ↑ q"],
    ["p ↓ q", "p ↓ q"],
    ["p NOR q", "p ↓ q"],
    ["not p and q or r", "(¬p ∧ q) ∨ r"],
    ["p implies q iff r", "(p → q) ↔ r"],
    ["⊤ ∧ ⊥", "⊤ ∧ ⊥"],
    ["true or false", "⊤ ∨ ⊥"],
  ])("%s reads as %s", (input, expected) => {
    expect(read(input)).toBe(expected);
  });

  it("reads letters with numbers, subscripts and primes", () => {
    expect(read("p1 ∧ q₂ ∧ r' ∧ s′")).toBe("((p₁ ∧ q₂) ∧ r′) ∧ s′");
    expect(formula("p1")).toEqual({ kind: "atom", name: "p1" });
    expect(formula("p₁")).toEqual({ kind: "atom", name: "p1" });
  });

  it("accepts capitals and treats v as a letter where a formula is expected", () => {
    expect(read("P ∧ Q")).toBe("P ∧ Q");
    expect(read("v ∧ w")).toBe("v ∧ w");
    expect(read("v v w")).toBe("v ∨ w");
  });

  it("accepts square and curly brackets", () => {
    expect(read("[p ∧ (q ∨ r)] → {s}")).toBe("(p ∧ (q ∨ r)) → s");
  });
});

describe("parse: grouping", () => {
  it.each([
    ["p ∧ q ∨ r", "(p ∧ q) ∨ r"],
    ["p ∨ q ∧ r", "p ∨ (q ∧ r)"],
    ["p ∨ q → r", "(p ∨ q) → r"],
    ["p → q → r", "p → (q → r)"],
    ["p → q ↔ r", "(p → q) ↔ r"],
    ["¬p → q", "¬p → q"],
    ["¬(p → q)", "¬(p → q)"],
    ["¬¬p", "¬¬p"],
    ["p ∧ q ∧ r", "(p ∧ q) ∧ r"],
    ["p ⊕ q ⊕ r", "(p ⊕ q) ⊕ r"],
    ["p ∨ q ⊕ r", "(p ∨ q) ⊕ r"],
    ["p ⊕ q → r", "(p ⊕ q) → r"],
  ])("%s reads as %s", (input, expected) => {
    expect(read(input)).toBe(expected);
  });
});

describe("parse: errors", () => {
  it.each([
    ["", "Type a formula", 1],
    ["   ", "Type a formula", 1],
    ["p ∧", "The formula is incomplete", 4],
    ["p q", "Expected a connective before “q”", 3],
    ["pq", "Expected a connective before “q”", 2],
    ["p ∧ ∧ q", "Expected a formula before “∧”", 5],
    ["(p ∧ q", "The bracket at column 1 is never closed", 7],
    ["p ∧ q)", "“)” has no matching opening bracket", 6],
    ["(p ∧ q]", "“]” doesn’t match the “(” at column 1", 7],
    ["()", "Expected a formula before “)”", 2],
    ["p ↔ q ↔ r", "Add brackets to show how a chain of ↔ groups", 7],
    ["p ↑ q ↑ r", "Add brackets to show how ↑ and ↑ group", 7],
    ["p ↑ q ↓ r", "Add brackets to show how ↑ and ↓ group", 7],
    ["p ⊕ q ↓ r", "Add brackets to show how ⊕ and ↓ group", 7],
    ["p # q", "“#” is not a symbol this tool knows", 3],
    ["2", "A number must follow a sentence letter, as in p1", 1],
    ["p, q", "“,” can’t appear inside a formula", 2],
    ["p ∧ q (r)", "Expected a connective before “(”", 7],
    ["p ¬q", "Expected a connective before “¬”", 3],
    ["p ⊤", "Expected a connective before “⊤”", 3],
  ])("%j: %s at column %i", (input, message, column) => {
    expect(error(input)).toEqual({ message, column });
  });

  it("counts columns in characters, not code units", () => {
    expect(error("𝑝 ∧ q").column).toBe(1);
  });
});

describe("formula and same", () => {
  it("throws on a bad formula", () => {
    expect(() => formula("p ∧")).toThrow(/incomplete/);
  });

  it("compares structurally", () => {
    expect(same(formula("p ∧ ¬q"), formula("(p & ~q)"))).toBe(true);
    expect(same(formula("p ∧ q"), formula("q ∧ p"))).toBe(false);
    expect(same(formula("⊤"), formula("⊥"))).toBe(false);
    expect(same(formula("p"), formula("q"))).toBe(false);
    expect(same(formula("¬p"), formula("p"))).toBe(false);
    expect(same(formula("⊤"), formula("true"))).toBe(true);
  });
});
