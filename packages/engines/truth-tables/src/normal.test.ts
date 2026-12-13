import { describe, expect, it } from "vitest";
import { TWO_PLACE_FUNCTIONS, canonicalCNF, canonicalDNF, shortestDNF, twoPlace } from "./normal";
import { compile, rowValues } from "./semantics";
import { print } from "./print";
import type { Formula } from "./syntax";

const bools = (s: string) => s.split("").map((c) => c === "T");

function columnOf(f: Formula, letters: string[]): string {
  const fn = compile(f, letters);
  let out = "";
  for (let r = 0; r < 2 ** letters.length; r++) out += fn(rowValues(r, letters.length)) ? "T" : "F";
  return out;
}

describe("canonical forms", () => {
  it("writes one disjunct per true row", () => {
    expect(print(canonicalDNF(["p", "q"], bools("TFFT")))).toBe("(p ∧ q) ∨ (¬p ∧ ¬q)");
  });

  it("writes one conjunct per false row", () => {
    expect(print(canonicalCNF(["p", "q"], bools("TFFT")))).toBe("(¬p ∨ q) ∧ (p ∨ ¬q)");
  });

  it("uses ⊥ and ⊤ for the empty cases", () => {
    expect(print(canonicalDNF(["p"], bools("FF")))).toBe("⊥");
    expect(print(canonicalCNF(["p"], bools("TT")))).toBe("⊤");
  });

  it("respects false-first row order", () => {
    expect(print(canonicalDNF(["p", "q"], bools("FFFT"), "false-first"))).toBe("p ∧ q");
  });

  it("checks the number of outputs", () => {
    expect(() => canonicalDNF(["p", "q"], bools("TF"))).toThrow(/Expected 4 outputs/);
  });

  it("has the right column for every function of three letters (sampled)", () => {
    const letters = ["p", "q", "r"];
    for (let code = 0; code < 256; code += 7) {
      const col = code.toString(2).padStart(8, "0").replace(/1/g, "T").replace(/0/g, "F");
      expect(columnOf(canonicalDNF(letters, bools(col)), letters)).toBe(col);
      expect(columnOf(canonicalCNF(letters, bools(col)), letters)).toBe(col);
    }
  });
});

describe("shortest DNF", () => {
  it.each([
    [["p", "q"], "TFTT", "¬p ∨ q"],
    [["p", "q"], "TTTF", "p ∨ q"],
    [["p", "q"], "TFFT", "(p ∧ q) ∨ (¬p ∧ ¬q)"],
    [["p", "q"], "TTFF", "p"],
    [["p", "q"], "FFFF", "⊥"],
    [["p", "q"], "TTTT", "⊤"],
    [["p", "q", "r"], "TTTFTFTF", "(p ∧ q) ∨ r"],
    [["p", "q", "r"], "TFTFTFTF", "r"],
  ])("over %j, %s is %s", (letters, col, expected) => {
    expect(print(shortestDNF(letters, bools(col)))).toBe(expected);
  });

  it("is correct and no longer than the canonical form for every function of three letters", () => {
    const letters = ["p", "q", "r"];
    for (let code = 0; code < 256; code++) {
      const col = code.toString(2).padStart(8, "0").replace(/1/g, "T").replace(/0/g, "F");
      const f = shortestDNF(letters, bools(col));
      expect(columnOf(f, letters)).toBe(col);
      expect(print(f).length).toBeLessThanOrEqual(Math.max(print(canonicalDNF(letters, bools(col))).length, 1));
    }
  });

  it("finds the minimum where a greedy cover would not", () => {
    // Majority of three: three two-literal terms.
    expect(print(shortestDNF(["p", "q", "r"], bools("TTTFTFFF")))).toBe("((p ∧ q) ∨ (p ∧ r)) ∨ (q ∧ r)");
  });

  it("handles four letters", () => {
    const letters = ["p", "q", "r", "s"];
    const col = "TFFTFTTFFTTFTFFT"; // parity
    const f = shortestDNF(letters, bools(col));
    expect(columnOf(f, letters)).toBe(col);
  });

  it("refuses more than eight letters", () => {
    const letters = "abcdefghi".split("");
    expect(() => shortestDNF(letters, new Array(512).fill(false))).toThrow(/Too many letters/);
  });
});

describe("two-place functions", () => {
  it("lists all sixteen, each with a formula that has its column", () => {
    expect(TWO_PLACE_FUNCTIONS).toHaveLength(16);
    expect(new Set(TWO_PLACE_FUNCTIONS.map((t) => t.column)).size).toBe(16);
    for (const t of TWO_PLACE_FUNCTIONS) expect(columnOf(t.formula, ["p", "q"])).toBe(t.column);
  });

  it("names a column", () => {
    expect(twoPlace(bools("FTTT"))?.name).toBe("Not both (nand)");
    expect(twoPlace(bools("TTFT"), "false-first")?.name).toBe("Conditional (only if)");
    expect(twoPlace(bools("TF"))).toBeUndefined();
  });
});
