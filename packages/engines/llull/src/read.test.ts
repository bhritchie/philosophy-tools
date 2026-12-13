import { describe, expect, it } from "vitest";
import { ALPHABET, COLUMNS, LETTERS, TRIANGLES, entry, isLetter } from "./alphabet";
import { describeChamber, list, meaning, readChamber, readChord, readLetters } from "./read";

describe("the alphabet", () => {
  it("has nine letters, each with a meaning in all six columns", () => {
    expect(ALPHABET.map((e) => e.letter)).toEqual([...LETTERS]);
    for (const e of ALPHABET) {
      for (const c of COLUMNS) {
        expect(e[c.id].english.trim(), `${e.letter} ${c.id}`).not.toBe("");
        expect(e[c.id].latin.trim(), `${e.letter} ${c.id}`).not.toBe("");
      }
    }
  });

  it("matches the SEP table for B and K", () => {
    expect(COLUMNS.map((c) => entry("B")[c.id].english)).toEqual([
      "goodness", "difference", "whether?", "God", "justice", "avarice",
    ]);
    expect(COLUMNS.map((c) => entry("K")[c.id].english)).toEqual([
      "glory", "minority", "how? and with what?", "instruments", "compassion", "inconstancy",
    ]);
  });

  it("groups the relative principles in three triangles that cover every letter once", () => {
    expect(TRIANGLES.flatMap((t) => t.letters)).toEqual([...LETTERS]);
    expect(TRIANGLES.map((t) => readLetters(t.letters, "relative"))).toEqual([
      "difference, concordance and contrariety",
      "beginning, middle and end",
      "majority, equality and minority",
    ]);
  });

  it("recognises letters", () => {
    expect(isLetter("B")).toBe(true);
    expect(isLetter("J")).toBe(false);
    expect(isLetter("T")).toBe(false);
  });
});

describe("readings", () => {
  it("reads a letter in a column, in English or Latin", () => {
    expect(meaning("F", "absolute")).toBe("wisdom");
    expect(meaning("F", "absolute", true)).toBe("sapientia");
  });

  it("joins words into a list", () => {
    expect(list([])).toBe("");
    expect(list(["a"])).toBe("a");
    expect(list(["a", "b"])).toBe("a and b");
    expect(list(["a", "b", "c"])).toBe("a, b and c");
  });

  it("reads a chord of the first figure both ways", () => {
    expect(readChord("B", "C")).toBe("Goodness is great, and greatness is good.");
  });

  it("reads a pair in any column", () => {
    expect(readLetters(["B", "C"], "question")).toBe("whether? and what?");
  });

  it("reads chambers: before T absolute, after T relative", () => {
    expect(readChamber({ before: ["B", "C"], after: ["D"] })).toEqual({
      absolute: ["goodness", "greatness"],
      relative: ["contrariety"],
    });
    expect(describeChamber({ before: ["B", "C"], after: ["D"] })).toBe("goodness and greatness, with contrariety");
    expect(describeChamber({ before: ["B", "C", "D"], after: [] })).toBe("goodness, greatness and duration");
    expect(describeChamber({ before: [], after: ["B", "C", "D"] })).toBe("difference, concordance and contrariety");
  });
});
