import { describe, expect, it } from "vitest";
import { formatFormula, isWellFormed, parseFormula } from "./index";

describe("logic-proof engine: well-formedness", () => {
  it.each([
    ["p", "p"],
    ["¬p", "¬p"],
    ["p ∧ q", "(p ∧ q)"],
    ["p & q | r", "((p ∧ q) ∨ r)"],
    ["p -> q -> r", "(p → (q → r))"],
    ["(p → q) ↔ (¬q → ¬p)", "((p → q) ↔ (¬q → ¬p))"],
    ["~~p1 <-> p1", "(¬¬p1 ↔ p1)"],
    ["!(p | q)", "¬(p ∨ q)"],
  ])("accepts %s", (input, expected) => {
    const result = parseFormula(input);
    expect(result.ok).toBe(true);
    if (result.ok) expect(formatFormula(result.formula)).toBe(expected);
  });

  it.each([
    ["", "Enter a formula", 0],
    ["   ", "Enter a formula", 0],
    ["p ∧", "Unexpected end of formula", 3],
    ["(p ∧ q", 'Expected ")"', 6],
    ["p q", 'Unexpected "q"', 2],
    ["P", 'Unexpected character "P"', 0],
    ["p ↔ q ↔ r", "Chained ↔ is ambiguous; add parentheses", 6],
    [")", 'Unexpected ")"', 0],
  ])("rejects %j with %s at %i", (input, error, position) => {
    expect(parseFormula(input)).toEqual({ ok: false, error, position });
  });

  it("isWellFormed mirrors parseFormula", () => {
    expect(isWellFormed("p → q")).toBe(true);
    expect(isWellFormed("→ q")).toBe(false);
  });
});
