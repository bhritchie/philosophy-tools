import { describe, expect, it } from "vitest";
import { NOTATIONS, displayLetter, notation, pieces, print } from "./print";
import { formula } from "./syntax";

describe("print", () => {
  const f = formula("¬(p ∧ q) ↔ (¬p ∨ ¬q)");

  it("prints modern symbols with every inner binary bracketed", () => {
    expect(print(f)).toBe("¬(p ∧ q) ↔ (¬p ∨ ¬q)");
  });

  it("prints classic symbols", () => {
    expect(print(f, "classic")).toBe("~(p · q) ≡ (~p ∨ ~q)");
    expect(print(formula("p → q"), "classic")).toBe("p ⊃ q");
  });

  it("prints Polish notation", () => {
    expect(print(f, "polish")).toBe("ENKpqANpNq");
    expect(print(formula("(p → q) → ((q → r) → (p → r))"), "polish")).toBe("CCpqCCqrCpr");
    expect(print(formula("(p ⊕ q) ∧ (p ↑ q) ∧ (p ↓ q) ∧ ⊤ ∧ ⊥"), "polish")).toBe("KKKKJpqDpqXpqVO");
  });

  it("prints constants and the other connectives", () => {
    expect(print(formula("(p ⊕ q) ∨ (p ↑ q) ∨ (p ↓ q) ∨ ⊤ ∨ ⊥"))).toBe("((((p ⊕ q) ∨ (p ↑ q)) ∨ (p ↓ q)) ∨ ⊤) ∨ ⊥");
    expect(print(formula("p ⊃ ⊥"), "classic")).toBe("p ⊃ ⊥");
  });

  it("shows numbered letters with subscripts", () => {
    expect(displayLetter("p12")).toBe("p₁₂");
    expect(print(formula("p1 ∧ q′"))).toBe("p₁ ∧ q′");
  });

  it("falls back to modern for an unknown notation", () => {
    expect(notation("x" as never).id).toBe("modern");
    expect(NOTATIONS.map((n) => n.id)).toEqual(["modern", "classic", "polish"]);
  });
});

describe("pieces", () => {
  it("ties each symbol to its node, brackets to none", () => {
    const f = formula("¬p → (q ∧ r)");
    const ps = pieces(f);
    expect(ps.map((p) => p.text)).toEqual(["¬", "p", "→", "(", "q", "∧", "r", ")"]);
    expect(ps.map((p) => p.role)).toEqual(["connective", "letter", "connective", "bracket", "letter", "connective", "letter", "bracket"]);
    expect(ps[2]?.node).toBe(f);
    expect(ps[3]?.node).toBeUndefined();
  });

  it("gives the main connective first in Polish", () => {
    const f = formula("p ∧ q");
    expect(pieces(f, "polish")[0]?.node).toBe(f);
  });
});
