import { describe, expect, it } from "vitest";
import type { Modern } from "./model";
import { parseModern, printModern, printReading, printSegments, readingOf } from "./modern";

function parse(input: string): Modern {
  const r = parseModern(input);
  if (!r.ok) throw new Error(`${r.error.message} (column ${r.error.column})`);
  return r.formula;
}

const P: Modern = { k: "atom", pred: "P", args: [] };
const Q: Modern = { k: "atom", pred: "Q", args: [] };

describe("parseModern", () => {
  it("reads Unicode and ASCII connectives alike", () => {
    const expected = parse("P → Q");
    for (const s of ["P -> Q", "P > Q", "P ⊃ Q", "P => Q"]) expect(parse(s)).toEqual(expected);
    expect(parse("P & Q")).toEqual(parse("P ∧ Q"));
    expect(parse("P /\\ Q")).toEqual(parse("P and Q"));
    expect(parse("P | Q")).toEqual(parse("P ∨ Q"));
    expect(parse("P v Q")).toEqual(parse("P \\/ Q"));
    expect(parse("P or Q")).toEqual({ k: "or", l: P, r: Q });
    expect(parse("P <-> Q")).toEqual(parse("P ↔ Q"));
    expect(parse("P <=> Q")).toEqual(parse("P iff Q"));
    expect(parse("~P")).toEqual(parse("¬P"));
    expect(parse("!P")).toEqual(parse("not P"));
  });

  it("follows the usual precedence: ¬, ∧, ∨, →, ↔", () => {
    expect(parse("¬P ∧ Q ∨ P → Q ↔ P")).toEqual({
      k: "iff",
      l: {
        k: "imp",
        l: { k: "or", l: { k: "and", l: { k: "not", f: P }, r: Q }, r: P },
        r: Q,
      },
      r: P,
    });
  });

  it("groups → to the right and ∧ to the left", () => {
    expect(parse("P → Q → P")).toEqual({ k: "imp", l: P, r: { k: "imp", l: Q, r: P } });
    expect(parse("P ∧ Q ∧ P")).toEqual({ k: "and", l: { k: "and", l: P, r: Q }, r: P });
  });

  it("reads predicates applied to names, with or without brackets", () => {
    expect(parse("Fx")).toEqual({ k: "atom", pred: "F", args: ["x"] });
    expect(parse("Rxy")).toEqual({ k: "atom", pred: "R", args: ["x", "y"] });
    expect(parse("R(x, y)")).toEqual(parse("Rxy"));
    expect(parse("f(c)")).toEqual({ k: "atom", pred: "f", args: ["c"] });
    expect(parse("Fx1")).toEqual({ k: "atom", pred: "F", args: ["x1"] });
  });

  it("reads lower-case letters standing alone as sentence letters, as Frege does in Part I", () => {
    expect(parse("a → (b → a)")).toEqual({
      k: "imp",
      l: { k: "atom", pred: "a", args: [] },
      r: { k: "imp", l: { k: "atom", pred: "b", args: [] }, r: { k: "atom", pred: "a", args: [] } },
    });
  });

  it("reads identity between names with =, ≡ and ≠", () => {
    expect(parse("a = b")).toEqual({ k: "eq", l: "a", r: "b" });
    expect(parse("c ≡ d")).toEqual({ k: "eq", l: "c", r: "d" });
    expect(parse("a ≠ b")).toEqual({ k: "not", f: { k: "eq", l: "a", r: "b" } });
    expect(parse("a != b")).toEqual(parse("a ≠ b"));
  });

  it("reads ≡ between formulas as identity of content", () => {
    expect(parse("P ≡ Q")).toEqual({ k: "same", l: P, r: Q });
    expect(parse("P == Q")).toEqual({ k: "same", l: P, r: Q });
  });

  it("reads quantifiers in several styles", () => {
    const all: Modern = { k: "all", v: "x", f: { k: "atom", pred: "F", args: ["x"] } };
    for (const s of ["∀x Fx", "∀xFx", "∀x.Fx", "∀x: Fx", "(x)Fx", "all x Fx", "forall x Fx"]) expect(parse(s)).toEqual(all);
    const some: Modern = { k: "some", v: "x", f: { k: "atom", pred: "F", args: ["x"] } };
    for (const s of ["∃x Fx", "(∃x)Fx", "(Ex)Fx", "some x Fx", "exists x Fx"]) expect(parse(s)).toEqual(some);
  });

  it("gives a quantifier the narrowest scope", () => {
    expect(parse("∀x Fx → Gx")).toEqual({
      k: "imp",
      l: { k: "all", v: "x", f: { k: "atom", pred: "F", args: ["x"] } },
      r: { k: "atom", pred: "G", args: ["x"] },
    });
  });

  it("quantifies over functions", () => {
    expect(parse("∀F(Fa → Fb)")).toEqual({
      k: "all",
      v: "F",
      f: { k: "imp", l: { k: "atom", pred: "F", args: ["a"] }, r: { k: "atom", pred: "F", args: ["b"] } },
    });
  });

  it("keeps a bracketed sentence letter a sentence letter", () => {
    expect(parse("(p) ∧ q")).toEqual({ k: "and", l: { k: "atom", pred: "p", args: [] }, r: { k: "atom", pred: "q", args: [] } });
  });

  it.each([
    ["", "Type a formula.", 1],
    ["P →", "The formula stops too early.", 4],
    ["(P → Q", "This bracket is never closed.", 1],
    ["P → Q)", "This closing bracket has no matching opening bracket.", 6],
    ["P Q", "Unexpected “Q”. Is an operator missing?", 3],
    ["P # Q", "Unexpected character “#”.", 3],
    ["∀ → P", "A quantifier needs a variable, such as x or F.", 3],
    ["∀x", "Expected a formula after the quantifier.", 3],
    ["¬", "Expected a formula after the negation sign.", 2],
    ["F = a", "Identity holds between names, written with lower-case letters: a = b.", 1],
    ["a = (b)", "Expected a name or an extension {x : …} but found “(”.", 5],
    ["f(c", "Expected a closing bracket before the end.", 4],
    ["→ P", "Unexpected “→”.", 1],
  ])("reports %j clearly", (input, message, column) => {
    expect(parseModern(input)).toEqual({ ok: false, error: { message, column } });
  });
});

describe("printing", () => {
  it.each([
    "a → (b → a)",
    "(c → (b → a)) → ((c → b) → (c → a))",
    "(b → a) → (¬a → ¬b)",
    "¬¬a → a",
    "∀x(Fx → Gx)",
    "∃x(Px ∧ Wx)",
    "∀x Fx → Gx",
    "∀x¬Fx",
    "∀x∀y Rxy",
    "P ∧ (Q ∧ P)",
    "(P ∨ Q) ∨ P",
    "(P ↔ Q) ↔ P",
    "a ≠ b",
    "¬(P → Q)",
    "f(c) → R(a, b1)",
    "∀F(Fa → Fb)",
  ])("prints %s back to something that parses to the same formula", (input) => {
    const f = parse(input);
    expect(parse(printModern(f))).toEqual(f);
    expect(parse(printModern(f, "ascii"))).toEqual(f);
  });

  it("uses as few brackets as the precedence allows", () => {
    expect(printModern(parse("((a) → ((b) → (a)))"))).toBe("a → b → a");
    expect(printModern(parse("(P ∧ Q) ∨ (¬P)"))).toBe("P ∧ Q ∨ ¬P");
  });

  it("prints ASCII", () => {
    expect(printModern(parse("∀x(Fx → ¬Gx ∨ Hx ∧ a ≠ b) ↔ ∃y Fy"), "ascii")).toBe("all x (Fx -> ~Gx v Hx & a != b) <-> some y Fy");
  });

  it("keeps the references of each piece of text", () => {
    const r = readingOf(parse("¬P"));
    const tagged = { ...r, ref: "0", f: { ...(r as Extract<typeof r, { k: "not" }>).f, ref: "0.0" } };
    expect(printSegments(tagged)).toEqual([
      { text: "¬", refs: ["0"] },
      { text: "P", refs: ["0", "0.0"] },
    ]);
  });

  it("marks letters bound by a quantifier", () => {
    const r = readingOf(parse("∀x Rxy"));
    expect(r.k === "all" && r.f.k === "atom" && r.f.args.map((a) => a.bound)).toEqual([true, false]);
  });
});

describe("printing with Frege's letters", () => {
  it("writes bound letters in Gothic", () => {
    const r = parseModern("∀x (Hx → Mx)");
    if (!r.ok) throw new Error();
    expect(printReading(readingOf(r.formula), "frege")).toBe("∀𝔵(H𝔵 → M𝔵)");
  });
});
