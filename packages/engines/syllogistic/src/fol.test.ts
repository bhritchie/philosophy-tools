import { describe, expect, it } from "vitest";
import { type Form, FORMS, PROFILES } from "./model";
import { fromMood } from "./moods";
import { FolError, checkFol, folToLetters, parseFolLines, parseFormula, printFol, printFormula, recognise } from "./fol";
import { check } from "./semantics";

describe("printing", () => {
  it("modern", () => {
    expect(FORMS.map((f) => printFormula(f, "S", "P", "modern"))).toEqual([
      "∀x(Sx → Px)",
      "∀x(Sx → ¬Px)",
      "∃x(Sx ∧ Px)",
      "∃x(Sx ∧ ¬Px)",
    ]);
  });

  it("medieval adds import to A and takes it from O", () => {
    expect(printFormula("A", "S", "P", "medieval")).toBe("∃x Sx ∧ ∀x(Sx → Px)");
    expect(printFormula("O", "S", "P", "medieval")).toBe("¬∃x Sx ∨ ∃x(Sx ∧ ¬Px)");
  });

  it("ASCII and LaTeX", () => {
    expect(printFormula("E", "S", "P", "modern", "ascii")).toBe("all x (Sx -> ~Px)");
    expect(printFormula("A", "S", "P", "medieval", "latex")).toBe("\\exists x\\,Sx \\land \\forall x\\,(Sx \\to Px)");
  });

  it("non-empty terms become premises", () => {
    const out = printFol(fromMood("AAI", 3, { S: "horses", M: "unicorns", P: "horned" }), "nonempty");
    expect(out.premises).toEqual(["∀x(Mx → Px)", "∀x(Mx → Sx)"]);
    expect(out.assumptions).toEqual(["∃x Mx", "∃x Px", "∃x Sx"]);
    expect(out.conclusion).toBe("∃x(Sx ∧ Px)");
  });
});

describe("parsing", () => {
  it.each([
    "∀x(Sx → Px)",
    "all x (Sx -> Px)",
    "forall x. (S(x) => P(x))",
    "\\forall x\\,(Sx \\to Px)",
    "~some x (Sx & ~Px)",
    "¬∃x(Sx ∧ ¬Px)",
    "∀y(¬Py → ¬Sy)",
    "all x (~Sx v Px)",
  ])("%s is an A proposition", (text) => {
    const matches = recognise(parseFormula(text), "modern");
    expect(matches).toContainEqual({ form: "A", subject: "S", predicate: "P" });
  });

  it("precedence: a quantifier takes the narrowest scope, → groups right", () => {
    expect(parseFormula("∀x Fx → Gx".replace("Gx", "∃y Gy"))).toMatchObject({ k: "imp", a: { k: "all" } });
    expect(parseFormula("∃x Ax → ∃x Bx → ∃x Cx")).toMatchObject({ k: "imp", b: { k: "imp" } });
    expect(parseFormula("∃x(Ax ∧ Bx ∨ Cx)")).toMatchObject({ k: "some", a: { k: "or", a: { k: "and" } } });
    expect(parseFormula("∃x(Ax ↔ Bx)")).toMatchObject({ a: { k: "iff" } });
  });

  it.each([
    ["∀x Rxy", /relates 2 things/],
    ["∀x(Fx → Ga)", /a is a name/],
    ["Fx", /free/],
    ["∀x(Fx", /never closed/],
    ["∀x Fx)", /never opened/],
    ["∀x Fx Gx", /operator/],
    ["∀x", /ends too soon/],
    ["∀ Fx", /needs a variable/],
    ["P", /needs a variable/],
    ["∀x(Fx → )", /Expected a formula/],
    ["∀x(Fx # Gx)", /Unexpected “#”/],
  ])("%s is an error", (text, message) => {
    expect(() => parseFormula(text)).toThrow(message);
  });

  it("errors carry a column", () => {
    try {
      parseFormula("∀x(Fx → Ga)");
    } catch (e) {
      expect(e).toBeInstanceOf(FolError);
      expect((e as FolError).column).toBe(10);
    }
  });
});

describe("recognising", () => {
  it.each(PROFILES)("every form prints and is recognised again, %s", (profile) => {
    for (const form of FORMS) {
      const f = parseFormula(printFormula(form, "S", "P", profile));
      expect(recognise(f, profile)).toContainEqual({ form, subject: "S", predicate: "P" });
    }
  });

  it("E and I convert", () => {
    expect(recognise(parseFormula("∃x(Sx ∧ Px)"), "modern")).toEqual([
      { form: "I", subject: "P", predicate: "S" },
      { form: "I", subject: "S", predicate: "P" },
    ]);
  });

  it("the modern A is not the medieval A", () => {
    const f = parseFormula("∀x(Sx → Px)");
    expect(recognise(f, "medieval").filter((m) => m.form === "A")).toEqual([]);
  });

  it("says when nothing matches", () => {
    expect(recognise(parseFormula("∀x(Sx ∨ Px)"), "modern")).toEqual([]);
    expect(recognise(parseFormula("∃x Sx"), "modern")).toEqual([]);
  });

  it("refuses more than four predicates", () => {
    expect(() => recognise(parseFormula("∃x(Ax ∧ Bx ∧ Cx ∧ Dx ∧ Ex)"), "modern")).toThrow(/At most 4/);
  });
});

describe("arguments in predicate logic", () => {
  it("agrees with the modern profile on every mood", () => {
    const forms: Form[] = [...FORMS];
    for (const a of forms) {
      for (const figure of [1, 2, 3, 4] as const) {
        const arg = fromMood(`${a}A${a}`, figure);
        const fol = printFol(arg, "modern");
        const verdict = checkFol(fol.premises.map(parseFormula), parseFormula(fol.conclusion));
        expect(verdict.valid).toBe(check(arg, "modern").valid);
      }
    }
  });

  it("reads lines, finds the conclusion and converts to letters", () => {
    const lines = parseFolLines("∀x(Mx → Px)\n\n∀x(Sx → Mx)\n∀x(Sx → Px)");
    expect(lines.map((l) => [l.line, l.conclusion])).toEqual([
      [1, false],
      [3, false],
      [4, true],
    ]);
    const ok = lines.flatMap((l) => (l.result.ok ? [{ formula: l.result.formula, text: l.text }] : []));
    expect(folToLetters(ok)).toBe("MaP\nSaM\n∴ SaP");
    expect(checkFol(ok.slice(0, 2).map((l) => l.formula), ok[2]!.formula)).toEqual({ valid: true });
  });

  it("marks errors per line and accepts ∴", () => {
    const lines = parseFolLines("∀x Rxy\n∴ ∃x Fx");
    expect(lines[0]?.result.ok).toBe(false);
    expect(lines[1]).toMatchObject({ conclusion: true, text: "∃x Fx" });
  });

  it("no categorical reading, no letters", () => {
    const lines = parseFolLines("∀x(Sx ∨ Px)\n∃x Sx");
    const ok = lines.flatMap((l) => (l.result.ok ? [{ formula: l.result.formula, text: l.text }] : []));
    expect(folToLetters(ok)).toBeUndefined();
    expect(checkFol([ok[0]!.formula], ok[1]!.formula).valid).toBe(false);
  });
});
