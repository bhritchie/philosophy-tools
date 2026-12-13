import { describe, expect, it } from "vitest";
import { LETTERS } from "./alphabet";
import {
  binomial,
  chamberName,
  chambers,
  choose,
  columnOf,
  columns,
  halfSquare,
  normalise,
  pairs,
  parseChamber,
  wheelTriples,
} from "./combinations";

describe("counting", () => {
  it("chooses subsets in lexicographic order", () => {
    expect(choose(["a", "b", "c"], 2)).toEqual([
      ["a", "b"],
      ["a", "c"],
      ["b", "c"],
    ]);
    expect(choose(["a"], 0)).toEqual([[]]);
    expect(choose(["a"], 2)).toEqual([]);
    expect(choose(["a"], -1)).toEqual([]);
  });

  it("computes binomial coefficients", () => {
    expect(binomial(9, 2)).toBe(36);
    expect(binomial(9, 3)).toBe(84);
    expect(binomial(3, 4)).toBe(0);
  });
});

describe("the first and third figures", () => {
  it("has 36 pairs of nine letters, from BC to IK", () => {
    const all = pairs(LETTERS);
    expect(all).toHaveLength(36);
    expect(all[0]).toEqual(["B", "C"]);
    expect(all[35]).toEqual(["I", "K"]);
  });

  it("lays the third figure out as a half-square of columns of 8, 7 … 1", () => {
    const square = halfSquare(LETTERS);
    expect(square.map((c) => c.length)).toEqual([8, 7, 6, 5, 4, 3, 2, 1]);
    expect(square[0]?.map((p) => p.join(""))).toEqual(["BC", "BD", "BE", "BF", "BG", "BH", "BI", "BK"]);
    expect(square.flat()).toEqual(pairs(LETTERS));
  });
});

describe("the fourth figure", () => {
  it("lines up the three rings letter for letter when unturned", () => {
    const triples = wheelTriples(LETTERS, { middle: 0, inner: 0 });
    expect(triples).toHaveLength(9);
    expect(triples[0]).toEqual(["B", "B", "B"]);
    expect(triples[8]).toEqual(["K", "K", "K"]);
  });

  it("brings the next letter under each outer letter when a ring turns one step", () => {
    const triples = wheelTriples(LETTERS, { middle: 1, inner: 2 });
    expect(triples[0]).toEqual(["B", "C", "D"]);
    expect(triples[8]).toEqual(["K", "B", "C"]);
  });

  it("normalises offsets, including negative ones", () => {
    expect(normalise({ middle: -1, inner: 10 }, 9)).toEqual({ middle: 8, inner: 1 });
    expect(wheelTriples(LETTERS, { middle: -1, inner: 0 })[0]).toEqual(["B", "K", "B"]);
  });

  it("generates every column of the table across its 81 settings", () => {
    const found = new Set<string>();
    for (let middle = 0; middle < 9; middle++) {
      for (let inner = 0; inner < 9; inner++) {
        for (const t of wheelTriples(LETTERS, { middle, inner })) {
          const column = columnOf(LETTERS, t);
          if (column) found.add(column.join(""));
        }
      }
    }
    expect(found.size).toBe(84);
    expect([...found].sort()).toEqual(columns(LETTERS).map((c) => c.join("")));
  });

  it("sorts a triple into its column, or says a letter repeats", () => {
    expect(columnOf(LETTERS, ["K", "B", "C"])).toEqual(["B", "C", "K"]);
    expect(columnOf(LETTERS, ["B", "K", "B"])).toBeUndefined();
  });
});

describe("the table", () => {
  it("has 84 columns of three letters", () => {
    const all = columns(LETTERS);
    expect(all).toHaveLength(84);
    expect(all[0]).toEqual(["B", "C", "D"]);
    expect(all[83]).toEqual(["H", "I", "K"]);
  });

  it("reproduces the published first column, chamber by chamber", () => {
    // The leftmost column of the table, top to bottom, as printed in the Art.
    const published = [
      "BCD", "BCTB", "BCTC", "BCTD", "BDTB", "BDTC", "BDTD", "BTBC", "BTBD", "BTCD",
      "CDTB", "CDTC", "CDTD", "CTBC", "CTBD", "CTCD", "DTBC", "DTBD", "DTCD", "TBCD",
    ];
    expect(chambers(LETTERS, ["B", "C", "D"]).map(chamberName)).toEqual(published);
  });

  it("has 20 chambers in every column, 1,680 in all", () => {
    let total = 0;
    for (const column of columns(LETTERS)) {
      const cs = chambers(LETTERS, column);
      expect(cs).toHaveLength(20);
      expect(new Set(cs.map(chamberName)).size).toBe(20);
      total += cs.length;
    }
    expect(total).toBe(1680);
  });

  it("orders a column's letters before making its chambers", () => {
    expect(chambers(LETTERS, ["K", "B", "E"]).map(chamberName)[0]).toBe("BEK");
  });

  it("parses a chamber name back", () => {
    expect(parseChamber(LETTERS, ["B", "C", "D"], "BCTD")).toEqual({ before: ["B", "C"], after: ["D"] });
    expect(parseChamber(LETTERS, ["B", "C", "D"], "TBCD")).toEqual({ before: [], after: ["B", "C", "D"] });
    expect(parseChamber(LETTERS, ["B", "C", "D"], "BETC")).toBeUndefined();
  });
});
