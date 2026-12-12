import { describe, expect, it } from "vitest";
import { type Frege, type Profile, preorder } from "./model";
import { parseModern, printReading } from "./modern";
import { presets } from "./presets";
import { lower, raiseLiteral, raiseTidy, sameReading } from "./translate";

function lowered(input: string, profile: Profile = "1879") {
  const r = parseModern(input);
  if (!r.ok) throw new Error(r.error.message);
  return lower(r.formula, true, profile);
}

/** A compact picture of a Frege tree: cond(sup, sub), not(x), all v(x). */
function shape(n: Frege): string {
  switch (n.k) {
    case "atom":
      return n.args.length ? `${n.pred.bound ? "𝔊" : ""}${n.pred.name}(${n.args.map((a) => (a.bound ? `𝔊${a.name}` : a.name)).join(",")})` : n.pred.name;
    case "ident":
      return [n.l, n.r].map((t) => (t.k === "letter" ? t.letter.name : t.k === "vr" ? `vr ${t.v}(${shape(t.body)})` : `tv(${shape(t.body)})`)).join(n.sign);
    case "not":
      return `not(${shape(n.body)})`;
    case "all":
      return `all ${n.v}(${shape(n.body)})`;
    case "cond":
      return `cond(${shape(n.sup)}, ${shape(n.sub)})`;
  }
}

describe("lower", () => {
  it("puts the consequent above (supercomponent) and the antecedent below (subcomponent)", () => {
    expect(shape(lowered("b → a").judgement.content)).toBe("cond(a, b)");
  });

  it.each([
    ["a ∧ b", "not(cond(not(b), a))", "and"],
    ["a ∨ b", "cond(b, not(a))", "or"],
    ["∃x Fx", "not(all x(not(F(𝔊x))))", "some"],
    ["a ≠ b", "not(a≡b)", "neq"],
  ] as const)("rewrites %s with Frege's primitives", (input, expected, rule) => {
    const { judgement, rewrites } = lowered(input);
    expect(shape(judgement.content)).toBe(expected);
    expect(rewrites).toEqual([{ rule, count: 1 }]);
  });

  it("rewrites the biconditional as two conditions joined by “and”", () => {
    const { judgement, rewrites } = lowered("a ↔ b");
    expect(shape(judgement.content)).toBe("not(cond(not(cond(a, b)), cond(b, a)))");
    expect(rewrites).toEqual([
      { rule: "iff", count: 1 },
      { rule: "and", count: 1 },
    ]);
  });

  it("counts repeated rewrites", () => {
    expect(lowered("a ∧ b ∧ c").rewrites).toEqual([{ rule: "and", count: 2 }]);
    expect(lowered("a → b").rewrites).toEqual([]);
  });

  it("marks bound letters, including function letters bound by a concavity", () => {
    expect(shape(lowered("∀F(Fa → Gx)").judgement.content)).toBe("all F(cond(G(x), 𝔊F(a)))");
  });

  it("gives every node a dotted path id", () => {
    const ids = preorder(lowered("¬(a → ∀x Fx)").judgement.content).map((n) => n.id);
    expect(ids).toEqual(["0", "0.0", "0.0.0", "0.0.0.0", "0.0.1"]);
  });

  it("can present a content without asserting it", () => {
    const r = parseModern("a");
    expect(r.ok && lower(r.formula, false).judgement.asserted).toBe(false);
  });
});

describe("raising Frege back to modern notation", () => {
  it("reads literally with only →, ¬ and ∀", () => {
    expect(printReading(raiseLiteral(lowered("∃x(Px ∧ Wx)").judgement.content))).toBe("¬∀x¬¬(Px → ¬Wx)");
  });

  it.each([
    ["∃x(Px ∧ Wx)"],
    ["a ∧ b"],
    ["a ↔ b"],
    ["∀x(Mx → Px) ∧ ∀x(Sx → Mx) → ∀x(Sx → Px)"],
    ["¬(a ∧ b)"],
    ["(b → a) → ¬a → ¬b"],
    ["∃F Fa"],
  ])("tidies %s back to itself", (input) => {
    expect(printReading(raiseTidy(lowered(input).judgement.content))).toBe(printReading(raiseTidy(lowered(printReading(raiseTidy(lowered(input).judgement.content))).judgement.content)));
    const r = parseModern(input);
    expect(r.ok && printReading(raiseTidy(lower(r.formula).judgement.content))).toBe(input.replace(/\s+/g, " "));
  });

  it("leaves “if not A, then B” as a condition rather than guessing a disjunction", () => {
    expect(printReading(raiseTidy(lowered("a ∨ b").judgement.content))).toBe("¬a → b");
  });

  it("only recognises ↔ when the two conditions are converses", () => {
    expect(printReading(raiseTidy(lowered("(a → b) ∧ (b → c)").judgement.content))).toBe("(a → b) ∧ (b → c)");
    expect(printReading(raiseTidy(lowered("(a → b) ∧ (b → a)").judgement.content))).toBe("a ↔ b");
  });

  it("keeps each piece of the reading tied to its Frege node", () => {
    const tidy = raiseTidy(lowered("a ∧ b").judgement.content);
    expect(tidy.ref).toBe("0");
    expect(tidy.k === "and" && [tidy.l.ref, tidy.r.ref]).toEqual(["0.0.1", "0.0.0.0"]);
  });

  it("lowers every preset, and the tidy reading lowers to the same diagram", () => {
    for (const p of presets) {
      const first = lowered(p.formula, p.profile).judgement.content;
      const again = lowered(printReading(raiseTidy(first)), p.profile).judgement.content;
      expect(shape(again), p.id).toBe(shape(first));
    }
  });
});

describe("sameReading", () => {
  const read = (s: string) => raiseLiteral(lowered(s).judgement.content);
  it("compares structure and letters", () => {
    expect(sameReading(read("∀x(Fx → a = b)"), read("∀x(Fx → a = b)"))).toBe(true);
    expect(sameReading(read("∀x Fx"), read("∀y Fy"))).toBe(false);
    expect(sameReading(read("Fx"), read("Fy"))).toBe(false);
    expect(sameReading(read("Rxy"), read("Rx"))).toBe(false);
    expect(sameReading(read("a = b"), read("a = c"))).toBe(false);
    expect(sameReading(read("¬a"), read("a"))).toBe(false);
  });
});

describe("identity of content between contents", () => {
  it("draws ≡ between formulas as an identity whose sides are diagrams (proposition 68)", () => {
    const { judgement, rewrites } = lowered("(∀a f(a) ≡ b) → (b → f(c))");
    const cond = judgement.content as Extract<Frege, { k: "cond" }>;
    const ident = cond.sub as Extract<Frege, { k: "ident" }>;
    expect(ident.k).toBe("ident");
    expect(ident.sign).toBe("≡");
    expect([ident.l.k, ident.r.k]).toEqual(["truth", "truth"]);
    expect(rewrites).toEqual([]);
    expect(printReading(raiseTidy(judgement.content))).toBe("(∀a f(a) ≡ b) → b → f(c)");
    expect(printReading(raiseLiteral(judgement.content))).toBe("(∀a f(a) ≡ b) → b → f(c)");
  });

  it("uses = in Grundgesetze", () => {
    const ident = lowered("P ≡ Q", "1893").judgement.content as Extract<Frege, { k: "ident" }>;
    expect(ident.sign).toBe("=");
    expect(printReading(raiseTidy(ident))).toBe("P ↔ Q");
  });
});
