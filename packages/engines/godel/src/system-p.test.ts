import { describe, expect, it } from "vitest";
import { parseP, pTokens, signType, subscript } from "./system-p";

const tokens = (text: string) => {
  const p = parseP(text);
  if (!p.ok) throw new Error(p.error);
  return pTokens(p.value);
};

describe("Gödel’s system P", () => {
  it("parses the four kinds of formula and prints Gödel’s brackets", () => {
    expect(tokens("x2(0)").join("")).toBe("x₂(0)");
    expect(tokens("~(x2(ff0))").join("")).toBe("~(x₂(ff0))");
    expect(tokens("(x2(0)) | (~(x2(0)))").join("")).toBe("(x₂(0))∨(~(x₂(0)))");
    expect(tokens("x1 P (x2(fx1))").join("")).toBe("x₁Π(x₂(fx₁))");
    expect(tokens("y₃(x₂)").join("")).toBe("y₃(x₂)");
    expect(tokens("¬(u2(0))")).toEqual(["~", "(", "u₂", "(", "0", ")", ")"]);
  });

  it("checks types", () => {
    expect(parseP("x2(y2)")).toMatchObject({ ok: false, error: "x₂ is of type 2, so it applies to a sign of type 1, not of type 2." });
    expect(parseP("x1(0)")).toMatchObject({ ok: false, error: expect.stringContaining("type 2 or more") });
    expect(parseP("0(0)")).toMatchObject({ ok: false });
    expect(parseP("x3(fx2)")).toMatchObject({ ok: false, error: "f can only stand before 0 or a variable of type 1." });
  });

  it("insists on Gödel’s brackets and reports errors", () => {
    expect(parseP("~x2(0)")).toMatchObject({ ok: false, error: expect.stringContaining("Gödel brackets") });
    expect(parseP("(x2(0)) x2(0)")).toMatchObject({ ok: false, error: expect.stringContaining("∨") });
    expect(parseP("")).toMatchObject({ ok: false, error: "Type a formula." });
    expect(parseP("x(0)")).toMatchObject({ ok: false, error: expect.stringContaining("type as a subscript") });
    expect(parseP("x10(0)")).toMatchObject({ ok: false, error: "This tool handles types up to 9." });
    expect(parseP("x2(0) )")).toMatchObject({ ok: false, error: "Unexpected “)”." });
    expect(parseP("x2(")).toMatchObject({ ok: false, error: "The formula is incomplete." });
    expect(parseP("x2(()")).toMatchObject({ ok: false, error: expect.stringContaining("found “(”") });
    expect(parseP("x2 = 0")).toMatchObject({ ok: false, error: "“=” is not a sign of system P.", column: 4 });
  });

  it("knows the types of signs and writes subscripts", () => {
    expect(signType({ fs: 2, base: "0" })).toBe(1);
    expect(signType({ fs: 0, base: { letter: "x", type: 4 } })).toBe(4);
    expect(subscript(12)).toBe("₁₂");
  });
});
