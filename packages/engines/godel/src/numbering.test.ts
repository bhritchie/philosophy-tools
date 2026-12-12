import { describe, expect, it } from "vitest";
import { CODINGS, GODEL_1931, NAGEL_NEWMAN, PRIME_POWERS, TWO_DIGIT, coding } from "./codings";
import {
  MAX_DIGITS,
  type Decoded,
  decode,
  diag,
  digitCount,
  encode,
  factorConsecutive,
  log10,
  pack,
  readNumber,
} from "./numbering";
import { FORMULA_PRESETS, presetsFor } from "./presets";
import { isSmallPrime, prime } from "./primes";

function number(text: string, c = PRIME_POWERS): bigint {
  const e = encode(text, c);
  if (!e.ok) throw new Error(e.error);
  return e.number;
}

function only(d: Decoded) {
  if (!d.ok) throw new Error(d.error);
  expect(d.lines).toHaveLength(1);
  return d.lines[0];
}

describe("primes", () => {
  it("lists them in order", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 99].map(prime)).toEqual([2, 3, 5, 7, 11, 13, 17, 541]);
    expect([1, 2, 9, 17, 289, 541, 1001].map(isSmallPrime)).toEqual([false, true, false, true, false, true, false]);
  });
});

describe("encoding", () => {
  it("gives Nagel and Newman’s number for 0 = 0", () => {
    expect(number("0 = 0", NAGEL_NEWMAN)).toBe(243_000_000n);
    expect(number("0 = 0", NAGEL_NEWMAN)).toBe(2n ** 6n * 3n ** 5n * 5n ** 6n);
  });

  it("codes 0 = 0 in this tool’s two codings", () => {
    expect(number("0 = 0")).toBe(2n ** 16n * 3n ** 8n * 5n ** 16n);
    expect(number("0 = 0", TWO_DIGIT)).toBe(251725n);
  });

  it("codes Gödel’s x₂(0) with x₂ = 17²", () => {
    const e = encode("x2(0)", GODEL_1931);
    expect(e.ok && e.text).toBe("x₂(0)");
    expect(e.ok && e.positions.map((p) => [p.symbol, p.code, p.prime])).toEqual([
      ["x₂", 289, 2],
      ["(", 11, 3],
      ["0", 1, 5],
      [")", 13, 7],
    ]);
    expect(number("x2(0)", GODEL_1931)).toBe(2n ** 289n * 3n ** 11n * 5n * 7n ** 13n);
    expect(digitCount(number("x2(0)", GODEL_1931))).toBe(104);
    expect(digitCount(number("~(x₂(0))", GODEL_1931))).toBe(250);
  });

  it("gives Gödel’s variables p to the power of their type, from 17", () => {
    expect(GODEL_1931.code("x₁")).toBe(17);
    expect(GODEL_1931.code("u₁")).toBe(29);
    expect(GODEL_1931.code("y₂")).toBe(361);
    expect(GODEL_1931.code("z₃")).toBe(23 ** 3);
    expect(GODEL_1931.code("w₁")).toEqual({ error: "“w₁” is not a sign of system P." });
  });

  it("spells variables as a letter and primes in the finite alphabet", () => {
    const e = encode("x'' = y", TWO_DIGIT);
    expect(e.ok && e.positions.map((p) => p.symbol)).toEqual(["x", "′", "′", "=", "y"]);
    expect(e.ok && e.number).toBe(3538381736n);
  });

  it("gives Nagel and Newman’s variables and predicate letters primes above 12 and their cubes", () => {
    expect(NAGEL_NEWMAN.code("x")).toBe(13);
    expect(NAGEL_NEWMAN.code("z")).toBe(19);
    expect(NAGEL_NEWMAN.code("x′")).toBe(23);
    expect(NAGEL_NEWMAN.code("P")).toBe(13 ** 3);
    expect(NAGEL_NEWMAN.code("Q′")).toBe(29 ** 3);
  });

  it("refuses signs Nagel and Newman do not have, and says what to write instead", () => {
    expect(encode("∀x x = x", NAGEL_NEWMAN)).toMatchObject({ ok: false, error: expect.stringContaining("¬∃x¬") });
    expect(encode("0 = 0 ∧ 0 = 0", NAGEL_NEWMAN)).toMatchObject({ ok: false, error: expect.stringContaining("∧") });
    expect(encode("1 = 1", NAGEL_NEWMAN)).toMatchObject({ ok: false, error: expect.stringContaining("only 0") });
    expect(encode("d(0) = 0", NAGEL_NEWMAN)).toMatchObject({ ok: false, error: expect.stringContaining("diagonal") });
    expect(encode("0 = 0 ↔ 0 = 0", NAGEL_NEWMAN)).toMatchObject({ ok: false, error: expect.stringContaining("↔") });
  });

  it("reports parse errors in either language", () => {
    expect(encode("0 =", PRIME_POWERS)).toMatchObject({ ok: false, column: 4 });
    expect(encode("x2(0", GODEL_1931)).toMatchObject({ ok: false, error: "Expected “)” here." });
    expect(encode("0 = 0", GODEL_1931)).toMatchObject({ ok: false });
  });

  it("packs nothing as 1 or 0", () => {
    expect(pack([], PRIME_POWERS)).toBe(1n);
    expect(pack([], TWO_DIGIT)).toBe(0n);
  });
});

describe("reading numbers", () => {
  it("reads digits with separators, and products of powers", () => {
    expect(readNumber(" 243,000 000 ")).toEqual({ ok: true, value: 243_000_000n });
    expect(readNumber("2^6 × 3^5 × 5^6")).toEqual({ ok: true, value: 243_000_000n });
    expect(readNumber("2^6*3^5·5")).toEqual({ ok: true, value: 2n ** 6n * 3n ** 5n * 5n });
  });

  it("refuses what is not a number", () => {
    expect(readNumber("")).toMatchObject({ ok: false });
    expect(readNumber("12a")).toMatchObject({ ok: false });
    expect(readNumber("2^x × 3")).toMatchObject({ ok: false, error: "“2^x” is not a power like 2^6." });
    expect(readNumber("2^999999999")).toMatchObject({ ok: false });
    expect(readNumber("1".repeat(MAX_DIGITS + 1))).toMatchObject({ ok: false });
    expect(readNumber("10^300000")).toMatchObject({ ok: false });
  });
});

describe("factoring", () => {
  it("factors into consecutive primes, with large exponents", () => {
    expect(factorConsecutive(2n ** 289n * 3n ** 11n * 5n * 7n ** 13n)).toEqual({
      ok: true,
      factors: [
        { prime: 2, exponent: 289 },
        { prime: 3, exponent: 11 },
        { prime: 5, exponent: 1 },
        { prime: 7, exponent: 13 },
      ],
    });
    expect(factorConsecutive(2n ** 83521n)).toEqual({ ok: true, factors: [{ prime: 2, exponent: 83521 }] });
    expect(factorConsecutive(1n)).toEqual({ ok: true, factors: [] });
  });

  it("finds gaps and odd numbers", () => {
    expect(factorConsecutive(10n)).toMatchObject({ ok: false, error: expect.stringContaining("not divisible by 3") });
    expect(factorConsecutive(2n * 3n * 7n)).toMatchObject({
      ok: false,
      factors: [
        { prime: 2, exponent: 1 },
        { prime: 3, exponent: 1 },
      ],
    });
    expect(factorConsecutive(20n)).toMatchObject({ ok: false, error: expect.stringContaining("position 2") });
    expect(factorConsecutive(9n)).toMatchObject({ ok: false, error: expect.stringContaining("odd") });
    expect(factorConsecutive(0n)).toMatchObject({ ok: false });
  });
});

describe("decoding", () => {
  it("reads a number back into the formula, in every coding", () => {
    for (const c of CODINGS)
      for (const p of presetsFor(c.id)) {
        const n = number(p.formula, c);
        const reading = only(decode(n, c));
        expect(reading?.kind, `${c.id} ${p.id}`).toBe("formula");
        expect(reading?.text).toBe(encode(p.formula, c).ok && (encode(p.formula, c) as { text: string }).text);
      }
  });

  it("gives each position’s symbol, code and prime", () => {
    const d = decode(243_000_000n, NAGEL_NEWMAN);
    expect(d.positions).toEqual([
      { symbol: "0", code: 6, prime: 2 },
      { symbol: "=", code: 5, prime: 3 },
      { symbol: "0", code: 6, prime: 5 },
    ]);
  });

  it("recognises terms, ill-formed strings and the empty string", () => {
    expect(only(decode(2n ** 12n * 3n ** 16n, PRIME_POWERS))).toMatchObject({ kind: "term", text: "S0" });
    expect(only(decode(2n ** 2n * 3n, PRIME_POWERS))).toMatchObject({ kind: "string", text: "∧ ¬" });
    expect(only(decode(1n, PRIME_POWERS))).toMatchObject({ kind: "string", why: expect.stringContaining("empty") });
    expect(only(decode(0n, TWO_DIGIT))).toMatchObject({ kind: "string", text: "" });
  });

  it("says when a string parses but is not in the strict form", () => {
    // 0 = 0 → 0 = 0 without its brackets.
    const n = pack([16, 8, 16, 4, 16, 8, 16], PRIME_POWERS);
    expect(only(decode(n, PRIME_POWERS))).toMatchObject({
      kind: "string",
      why: "It is not a formula in the strict form the coding uses, which would be (0 = 0 → 0 = 0).",
    });
    // The numeral 07.
    expect(only(decode(pack([25, 32, 17, 32], TWO_DIGIT), TWO_DIGIT))).toMatchObject({ kind: "string" });
    expect(only(decode(pack([25, 32, 17, 32], TWO_DIGIT), TWO_DIGIT))?.text).toBe("07 = 7");
    expect(only(decode(pack([16, 8], PRIME_POWERS), PRIME_POWERS))).toMatchObject({ kind: "string", why: expect.stringContaining("not a formula") });
  });

  it("refuses numbers that are not codes", () => {
    expect(decode(10n, PRIME_POWERS)).toMatchObject({ ok: false, error: expect.stringContaining("gap") });
    expect(decode(2n ** 33n, PRIME_POWERS)).toMatchObject({ ok: false, error: "Not a code: the exponent of 2 is 33, which is not the code of any symbol." });
    expect(decode(123n, TWO_DIGIT)).toMatchObject({ ok: false, error: expect.stringContaining("odd number of digits") });
    expect(decode(1799n, TWO_DIGIT)).toMatchObject({ ok: false, error: expect.stringContaining("99 (digits 3–4)") });
    expect(decode(2n ** 14n, NAGEL_NEWMAN)).toMatchObject({ ok: false });
    expect(decode(2n ** 15n, GODEL_1931)).toMatchObject({ ok: false });
  });

  it("decodes Gödel’s higher-type variables and Nagel and Newman’s letters", () => {
    expect(GODEL_1931.symbol(19 ** 3)).toBe("y₃");
    expect(GODEL_1931.symbol(37)).toBeUndefined();
    expect(GODEL_1931.symbol(17 * 19)).toBeUndefined();
    expect(NAGEL_NEWMAN.symbol(23)).toBe("x′");
    expect(NAGEL_NEWMAN.symbol(17 ** 3)).toBe("Q");
    expect(NAGEL_NEWMAN.symbol(17 ** 2)).toBeUndefined();
    expect(only(decode(number("P(x, Sz) ∨ ¬∃y y = 0", NAGEL_NEWMAN), NAGEL_NEWMAN))).toMatchObject({
      kind: "formula",
      text: "(P(x, Sz) ∨ ¬∃y y = 0)",
    });
  });

  it("says when a string of system P signs is not a formula", () => {
    const n = pack([289, 11, 1], GODEL_1931);
    expect(only(decode(n, GODEL_1931))).toMatchObject({ kind: "string", text: "x₂(0", why: expect.stringContaining("not a formula") });
  });

  it("splits two-digit proofs at 00", () => {
    const d = decode(BigInt("251725" + "00" + "21251721" + "25"), TWO_DIGIT);
    expect(d.ok && d.lines.map((l) => [l.kind, l.text])).toEqual([
      ["formula", "0 = 0"],
      ["formula", "S0 = S0"],
    ]);
  });
});

describe("the diagonal function", () => {
  it("puts a formula’s own numeral in for x", () => {
    const n = number("x = 0", TWO_DIGIT);
    expect(n).toBe(351725n);
    expect(diag(n, TWO_DIGIT)).toBe(number("351725 = 0", TWO_DIGIT));
  });

  it("is 0 on numbers that are not formulas", () => {
    expect(diag(12n, PRIME_POWERS)).toBe(0n);
    expect(diag(number("S0 = 0") / 2n ** 12n, PRIME_POWERS)).toBe(0n);
    expect(diag(BigInt("251725002517250"), TWO_DIGIT)).toBe(0n);
  });
});

describe("helpers", () => {
  it("looks codings up by id", () => {
    expect(coding("two-digit")).toBe(TWO_DIGIT);
    expect(coding("nope")).toBeUndefined();
  });

  it("counts digits and takes logs of big numbers", () => {
    expect(digitCount(10n ** 50n)).toBe(51);
    expect(digitCount(-12n)).toBe(2);
    expect(log10(10n ** 50n)).toBeCloseTo(50, 10);
    expect(log10(2n ** 1000n)).toBeCloseTo(1000 * Math.log10(2), 8);
  });

  it("has presets for every coding", () => {
    for (const c of CODINGS) expect(presetsFor(c.id).length, c.id).toBeGreaterThan(0);
    expect(FORMULA_PRESETS.length).toBeGreaterThan(5);
  });
});
