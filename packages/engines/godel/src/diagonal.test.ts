import { describe, expect, it } from "vitest";
import { NAGEL_NEWMAN, PRIME_POWERS, TWO_DIGIT } from "./codings";
import { PROPERTY_PRESETS, walkthrough } from "./diagonal";
import { decode, diag } from "./numbering";

describe("the diagonal lemma walkthrough", () => {
  it("builds D = P(d(b̄)) and checks that diag(b) is D’s number, in both codings", () => {
    for (const coding of [PRIME_POWERS, TWO_DIGIT])
      for (const preset of PROPERTY_PRESETS) {
        const w = walkthrough(preset.formula, coding);
        expect(w.ok, `${coding.id} ${preset.id}`).toBe(true);
        if (!w.ok) continue;
        expect(w.diagOfB).toBe(w.d.number);
        expect(w.preset?.id).toBe(preset.id);
      }
  });

  it("shows each stage for x = 0 in two-digit codes", () => {
    const w = walkthrough("x = 0", TWO_DIGIT);
    if (!w.ok) throw new Error(w.error);
    expect(w.property).toMatchObject({ text: "x = 0", number: 351725n });
    expect(w.selfApplied).toMatchObject({ text: "351725 = 0", number: diag(351725n, TWO_DIGIT) });
    expect(w.b).toMatchObject({ text: "d(x) = 0", number: 241835191725n });
    expect(w.d).toMatchObject({ text: "d(241835191725) = 0" });
    expect(w.truth).toBe(false);
  });

  it("decides whether D is true where it can", () => {
    const truth = (formula: string, coding = PRIME_POWERS) => {
      const w = walkthrough(formula, coding);
      return w.ok ? w.truth : "error";
    };
    // Every prime-power code is even (2 divides it), so D is true.
    expect(truth("∃y x = y + y")).toBe(true);
    expect(truth("∃y x = S(y + y)")).toBe(false);
    expect(truth("∃y x = 1001 + y")).toBe(true);
    expect(truth("¬x = 0")).toBe(true);
    expect(truth("x = 0")).toBe(false);
    expect(truth("P(x)")).toBeUndefined();
    // Not a preset, but quantifier-free: evaluated directly.
    expect(truth("¬x = 1 ∧ ¬x = 2", TWO_DIGIT)).toBe(true);
  });

  it("D says that its own number has the property", () => {
    const w = walkthrough("P(x)", TWO_DIGIT);
    if (!w.ok) throw new Error(w.error);
    const back = decode(w.diagOfB, TWO_DIGIT);
    expect(back.ok && back.lines[0]?.text).toBe(w.d.text);
    expect(w.d.text).toBe(`P(d(${w.b.number}))`);
  });

  it("refuses properties with the wrong free variables, and codings without d", () => {
    expect(walkthrough("0 = 0", PRIME_POWERS)).toMatchObject({ ok: false, error: expect.stringContaining("needs x free") });
    expect(walkthrough("x = y", PRIME_POWERS)).toMatchObject({ ok: false, error: expect.stringContaining("x, y") });
    expect(walkthrough("y = 0", PRIME_POWERS)).toMatchObject({ ok: false });
    expect(walkthrough("x = ", PRIME_POWERS)).toMatchObject({ ok: false, column: 5 });
    expect(walkthrough("x = 0", NAGEL_NEWMAN)).toMatchObject({ ok: false, error: expect.stringContaining("Nagel and Newman") });
  });
});
