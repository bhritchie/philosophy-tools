import { describe, expect, it } from "vitest";
import { PART_TWO, checkDerivation, normalise, proposition, substitute, usedBy } from "./part2";
import { presets } from "./presets";
import { render } from "./render";

describe("Begriffsschrift Part II", () => {
  it("has propositions 1 to 68 in order, on rising pages", () => {
    expect(PART_TWO.map((p) => p.n)).toEqual(Array.from({ length: 68 }, (_, i) => i + 1));
    for (let i = 1; i < PART_TWO.length; i++) {
      expect((PART_TWO[i] as { page: number }).page).toBeGreaterThanOrEqual((PART_TWO[i - 1] as { page: number }).page);
    }
  });

  it("marks exactly Frege's nine basic judgements as axioms", () => {
    expect(PART_TWO.filter((p) => p.axiom).map((p) => p.n)).toEqual([1, 2, 8, 28, 31, 41, 52, 54, 58]);
  });

  it("agrees with the axiom presets up to the names of letters", () => {
    // The presets use Frege's letters; Part II uses set.mm's order. Compare shapes.
    const shape = (f: string) => normalise(f).replace(/\p{Ll}/gu, "x");
    for (const p of presets.filter((p) => /^bs\d+$/.test(p.id))) {
      const n = Number(p.id.slice(2));
      expect(shape(proposition(n)?.formula ?? ""), `proposition ${n}`).toBe(shape(p.formula));
    }
  });

  it.each(PART_TWO.filter((p) => p.from).map((p) => [p.n, p] as const))(
    "derives proposition %i from earlier propositions by one modus ponens",
    (n, p) => {
      const from = p.from as NonNullable<typeof p.from>;
      expect(from.major).toBeLessThan(n);
      expect(from.minor).toBeLessThan(n);
      const checked = checkDerivation(p);
      expect(checked?.message).toBeUndefined();
      expect(checked?.ok).toBe(true);
    },
  );

  it("renders every proposition in the 1879 notation", () => {
    for (const p of PART_TWO) expect(render(p.formula).ok, `proposition ${p.n}`).toBe(true);
  });

  it("substitutes all rows at once", () => {
    expect(substitute("a → b", [["a", "b"], ["b", "a"]])).toBe("b → a");
    expect(substitute("∀a f(a) → f(c)", [["f(Γ)", "f(Γ) → g(Γ)"]])).toBe("∀a(f(a) → g(a)) → f(c) → g(c)");
    expect(substitute("f(c) → ((c ≡ d) → f(d))", [["f(Γ)", "Γ ≡ c"]])).toBe("c = c → c = d → d = c");
  });

  it("turns an identity of names into an identity of content when a name stands for a content", () => {
    expect(substitute("(c ≡ d) → (f(d) → f(c))", [["c", "∀a f(a)"], ["d", "b"], ["f(Γ)", "Γ"]])).toBe(
      "(∀a f(a) ≡ b) → b → ∀a f(a)",
    );
  });

  it("reports a bad table instead of throwing", () => {
    const bad = { n: 99, page: 1, formula: "a", from: { major: 1, minor: 1, majorTable: [["a", "(("]] as const, minorTable: [] } };
    expect(checkDerivation(bad)?.ok).toBe(false);
    const wrong = { n: 99, page: 1, formula: "a", from: { major: 1, minor: 2, majorTable: [], minorTable: [] } };
    expect(checkDerivation(wrong)?.message).toMatch(/^Expected/);
    expect(checkDerivation({ n: 1, page: 26, formula: "a", axiom: true })).toBeUndefined();
    expect(checkDerivation({ n: 9, page: 1, formula: "a", from: { major: 100, minor: 1, majorTable: [], minorTable: [] } })?.ok).toBe(false);
  });

  it("knows where each proposition is used", () => {
    expect(usedBy(58)).toEqual([59, 60, 61, 62, 67]);
    expect(usedBy(68)).toEqual([]);
  });
});
