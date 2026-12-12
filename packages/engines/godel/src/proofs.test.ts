import { describe, expect, it } from "vitest";
import { parseFormula } from "./arithmetic";
import { GODEL_1931, NAGEL_NEWMAN, PRIME_POWERS, TWO_DIGIT } from "./codings";
import { encode } from "./numbering";
import { PROOF_PRESETS, axiom, checkProof, proofNumber } from "./proofs";

function f(text: string) {
  const p = parseFormula(text);
  if (!p.ok) throw new Error(p.error);
  return p.value;
}

const identity = PROOF_PRESETS.find((p) => p.id === "identity")?.lines ?? [];

describe("axioms", () => {
  it("recognises each schema", () => {
    expect(axiom(f("0 = 0 → (S0 = 0 → 0 = 0)"))).toBe("A1");
    expect(axiom(f("(P(x) → (Q(x) → R(x))) → ((P(x) → Q(x)) → (P(x) → R(x)))"))).toBe("A2");
    expect(axiom(f("(¬P(x) → ¬Q(x)) → (Q(x) → P(x))"))).toBe("A3");
    expect(axiom(f("S(x + 0) = S(x + 0)"))).toBe("Refl");
  });

  it("rejects near misses", () => {
    expect(axiom(f("0 = 0 → (S0 = 0 → S0 = 0)"))).toBeUndefined();
    expect(axiom(f("(P(x) → (Q(x) → R(x))) → ((P(x) → Q(x)) → (P(x) → Q(x)))"))).toBeUndefined();
    expect(axiom(f("(¬P(x) → ¬Q(x)) → (P(x) → Q(x))"))).toBeUndefined();
    expect(axiom(f("x = y"))).toBeUndefined();
    expect(axiom(f("¬0 = 0"))).toBeUndefined();
  });
});

describe("checking proofs", () => {
  it("justifies the classic five-line proof", () => {
    const proof = checkProof(identity);
    expect(proof.valid).toBe(true);
    expect(proof.lines.map((l) => l.justification)).toEqual([
      { rule: "A1" },
      { rule: "A2" },
      { rule: "MP", from: [1, 2] },
      { rule: "A1" },
      { rule: "MP", from: [4, 3] },
    ]);
    expect(proof.lines[4]?.text).toBe("(0 = 0 → 0 = 0)");
  });

  it("checks every preset", () => {
    for (const p of PROOF_PRESETS) expect(checkProof(p.lines).valid, p.id).toBe(true);
  });

  it("flags lines that are unjustified or do not parse", () => {
    const proof = checkProof(["0 = 0", "S0 = 0", "0 = "]);
    expect(proof.valid).toBe(false);
    expect(proof.lines[1]?.error).toBe("Not an axiom, and it does not follow from earlier lines by modus ponens.");
    expect(proof.lines[2]?.error).toMatch(/^Column 5:/);
    expect(checkProof([]).valid).toBe(false);
  });

  it("uses modus ponens only from earlier lines", () => {
    expect(checkProof(["0 = 0 → 0 = 0", "0 = 0"]).valid).toBe(false);
  });
});

describe("numbering proofs", () => {
  it("joins two-digit line numbers with 00", () => {
    const lines = ["0 = 0", "0 = 0 → (S0 = S0 → 0 = 0)", "S0 = S0 → 0 = 0"];
    const proof = checkProof(lines, TWO_DIGIT);
    const n = proofNumber(proof, TWO_DIGIT);
    const parts = lines.map((l) => {
      const e = encode(l, TWO_DIGIT);
      return e.ok ? String(e.number) : "";
    });
    expect(n).toEqual({ kind: "exact", number: BigInt(parts.join("00")) });
  });

  it("gives prime-power proofs as their structure and size", () => {
    const one = proofNumber(checkProof(["0 = 0"], PRIME_POWERS), PRIME_POWERS);
    // 2^(2^16 × 3^8 × 5^16): about 6.561 × 10^19 × log10(2) digits.
    expect(one.kind).toBe("structure");
    if (one.kind !== "structure") return;
    expect(one.exponents).toEqual([{ prime: 2, exponent: 65_610_000_000_000_000_000n }]);
    expect(one.log10Digits).toBeCloseTo(Math.log10(65_610_000_000_000_000_000 * Math.log10(2)), 8);
    const five = proofNumber(checkProof(identity, PRIME_POWERS), PRIME_POWERS);
    expect(five.kind === "structure" && five.exponents.map((e) => e.prime)).toEqual([2, 3, 5, 7, 11]);
    expect(five.kind === "structure" && Math.floor(five.log10Digits)).toBe(1000);
  });

  it("explains when a proof cannot be numbered", () => {
    expect(proofNumber(checkProof(["0 = 0"]), PRIME_POWERS)).toEqual({ kind: "none", error: "Line 1 is not a formula." });
    expect(proofNumber(checkProof(["1 = 1"], NAGEL_NEWMAN), NAGEL_NEWMAN)).toMatchObject({ kind: "none", error: expect.stringMatching(/^Line 1: /) });
    expect(proofNumber(checkProof([], GODEL_1931), GODEL_1931)).toEqual({ kind: "none", error: "The proof has no lines." });
  });
});
