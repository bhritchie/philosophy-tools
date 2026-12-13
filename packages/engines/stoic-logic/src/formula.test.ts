import { describe, expect, it } from "vitest";
import {
  ParseError,
  and,
  atom,
  atomsOf,
  cond,
  contradictory,
  english,
  ior,
  key,
  letter,
  not,
  opposes,
  or,
  ordinal,
  parseArgument,
  parseFormula,
  rename,
  sentence,
  subformulas,
  symbolic,
} from "./index";

const p = atom("p");
const q = atom("q");
const r = atom("r");
const day = atom("it is day");
const light = atom("it is light");

describe("parseFormula: English", () => {
  it.each([
    ["it is day", day],
    ["It is day.", day],
    ["if it is day, it is light", cond(day, light)],
    ["If it is day then it is light", cond(day, light)],
    ["if it is day, then it is light", cond(day, light)],
    ["not: it is day", not(day)],
    ["not it is day", not(day)],
    ["it is not the case that it is day", not(day)],
    ["not: not: it is day", not(not(day))],
    ["both it is day and it is light", and(day, light)],
    ["it is day and it is light", and(day, light)],
    ["not both it is day and it is light", not(and(day, light))],
    ["either it is day or it is light", or(day, light)],
    ["either p or q or r", or(p, q, r)],
    ["either p or q or both", ior(p, q)],
    ["p or q or both", ior(p, q)],
    ["if it is day, then if it is day, it is light", cond(day, cond(day, light))],
    ["if both p and q, r", cond(and(p, q), r)],
    ["if p and q, r", cond(and(p, q), r)],
    ["if not p, q", cond(not(p), q)],
    ["both (either p or q) and r", and(or(p, q), r)],
  ])("%s", (text, expected) => {
    expect(key(parseFormula(text))).toBe(key(expected));
  });

  it("keeps a name’s capital but lowers a sentence’s", () => {
    expect(parseFormula("Plato is dead")).toEqual(atom("Plato is dead"));
    expect(parseFormula("The animal went this way")).toEqual(atom("the animal went this way"));
    expect(parseFormula("P")).toEqual(atom("P"));
  });
});

describe("parseFormula: symbols", () => {
  it.each([
    ["p → q", cond(p, q)],
    ["p -> q", cond(p, q)],
    ["p ⊃ q", cond(p, q)],
    ["¬p", not(p)],
    ["~p", not(p)],
    ["!p", not(p)],
    ["p ∧ q", and(p, q)],
    ["p & q & r", and(p, q, r)],
    ["p ⊻ q", or(p, q)],
    ["p ⊕ q", or(p, q)],
    ["p ∨ q", ior(p, q)],
    ["p | q", ior(p, q)],
    ["p → q → r", cond(p, cond(q, r))],
    ["(p → q) → r", cond(cond(p, q), r)],
    ["[p ∧ q] → r", cond(and(p, q), r)],
    ["¬(p ∧ q)", not(and(p, q))],
  ])("%s", (text, expected) => {
    expect(key(parseFormula(text))).toBe(key(expected));
  });
});

describe("parseFormula: errors", () => {
  it.each([
    ["", "Something is missing here."],
    ["p and q or r", "Brackets needed"],
    ["(p ∧ q", "closing bracket"],
    ["if p q", "comma or “then”"],
    ["either p", "needs “or”"],
    ["both p", "needs “and”"],
    ["p )", "Unexpected “)”"],
    ["→ p", "Unexpected “→”"],
    ["and p", "missing before “and”"],
    ["p ∧", "missing"],
  ])("%s", (text, message) => {
    expect(() => parseFormula(text)).toThrow(ParseError);
    expect(() => parseFormula(text)).toThrow(message);
  });

  it("gives the column", () => {
    try {
      parseFormula("p ∧ (q");
    } catch (e) {
      expect((e as ParseError).at).toBe(6);
    }
  });
});

describe("printing", () => {
  it("writes English in the Stoic manner", () => {
    expect(english(cond(day, light))).toBe("if it is day, it is light");
    expect(english(not(day))).toBe("not: it is day");
    expect(english(not(atom("the first")))).toBe("not the first");
    expect(english(not(cond(p, q)))).toBe("not: (if p, q)");
    expect(english(not(not(p)))).toBe("not: not p");
    expect(english(not(and(p, q)))).toBe("not both p and q");
    expect(english(or(p, q, r))).toBe("either p or q or r");
    expect(english(ior(p, q))).toBe("either p or q or both");
    expect(english(cond(cond(p, q), r))).toBe("if (if p, q), r");
    expect(english(cond(p, cond(q, r)))).toBe("if p, then if q, r");
    expect(english(and(or(p, q), r))).toBe("both (either p or q) and r");
  });

  it("writes symbols", () => {
    expect(symbolic(cond(p, cond(q, r)))).toBe("p → (q → r)");
    expect(symbolic(not(and(p, q)))).toBe("¬(p ∧ q)");
    expect(symbolic(or(p, not(q)))).toBe("p ⊻ ¬q");
    expect(symbolic(ior(p, q))).toBe("p ∨ q");
    expect(symbolic(day)).toBe("‘it is day’");
  });

  it("round-trips through English and symbols", () => {
    const fs = [
      cond(and(p, q), r),
      not(or(p, q, r)),
      cond(cond(p, q), cond(q, r)),
      and(not(p), ior(q, r)),
      or(cond(p, q), and(q, r)),
      not(not(cond(p, not(q)))),
    ];
    for (const f of fs) {
      expect(key(parseFormula(english(f)))).toBe(key(f));
      expect(key(parseFormula(symbolic(f).replace(/[‘’]/g, "")))).toBe(key(f));
    }
  });

  it("names ordinals and letters", () => {
    expect(ordinal(0)).toBe("the first");
    expect(ordinal(11)).toBe("the twelfth");
    expect(ordinal(12)).toBe("the 13th");
    expect(letter(0)).toBe("p");
    expect(letter(8)).toBe("p9");
    expect(sentence("the first")).toBe("The first");
  });
});

describe("helpers", () => {
  it("forms contradictories as the Stoics did", () => {
    expect(contradictory(p)).toEqual(not(p));
    expect(contradictory(not(p))).toEqual(p);
    expect(opposes(p, not(p))).toBe(true);
    expect(opposes(not(p), p)).toBe(true);
    expect(opposes(p, not(not(p)))).toBe(false);
    expect(opposes(not(p), not(not(p)))).toBe(true);
  });

  it("lists atoms and subformulas, and renames", () => {
    const f = cond(and(q, p), or(p, r));
    expect(atomsOf([f])).toEqual(["q", "p", "r"]);
    expect(subformulas(not(p)).map(key)).toEqual([key(not(p)), key(p)]);
    expect(subformulas(f)).toHaveLength(7);
    expect(rename(not(ior(p, q)), (n) => n.toUpperCase())).toEqual(not(ior(atom("P"), atom("Q"))));
  });
});

describe("parseArgument", () => {
  it("reads premisses on lines and a conclusion after “therefore”", () => {
    const r = parseArgument("If it is day, it is light\nbut it is day.\ntherefore it is light");
    expect(r).toEqual({ ok: true, argument: { premisses: [cond(day, light), day], conclusion: light } });
  });

  it("reads semicolons and other words for therefore", () => {
    for (const text of ["p → q; p; so q", "p → q; p; ∴ q", "p → q; p; hence, q", "p → q, p ⊢ q", "p → q, p ∴ q", "p → q\np\n⊢ q"]) {
      const r = parseArgument(text);
      expect(r.ok, text).toBe(true);
      if (r.ok) expect(r.argument.premisses).toHaveLength(2);
    }
  });

  it("keeps commas inside brackets", () => {
    const r = parseArgument("¬(p ∧ q), p ⊢ ¬q");
    expect(r.ok && r.argument.premisses).toEqual([not(and(p, q)), p]);
  });

  it("explains what is wrong, with the line", () => {
    expect(parseArgument("p → q\np")).toEqual({
      ok: false,
      error: { line: 2, message: "Add a conclusion on a line starting “therefore” (or ∴)." },
    });
    expect(parseArgument("therefore p")).toEqual({ ok: false, error: { line: 1, message: "Add at least one premiss." } });
    expect(parseArgument("p\ntherefore q\nr")).toEqual({
      ok: false,
      error: { line: 3, message: "Nothing can come after the conclusion." },
    });
    expect(parseArgument("p\ntherefore")).toEqual({
      ok: false,
      error: { line: 2, message: "The conclusion is missing after “therefore”." },
    });
    const bad = parseArgument("p\nif p q\ntherefore q");
    expect(!bad.ok && bad.error.line).toBe(2);
  });
});
