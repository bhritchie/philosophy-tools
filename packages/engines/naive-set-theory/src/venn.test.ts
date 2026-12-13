import { describe, expect, it } from "vitest";
import { describeRegion, hasse, parseVenn, regions, sameRegions, showVenn, steps, type VennExpr } from "./index";

function parse(text: string): { expr: VennExpr; sets: number } {
  const r = parseVenn(text);
  if (!r.ok) throw new Error(`${r.error} (column ${r.column})`);
  return r;
}
const shade = (text: string) => {
  const { expr, sets } = parse(text);
  return regions(expr, sets);
};

describe("parseVenn", () => {
  it("shades the basic operations on two circles", () => {
    // Regions: 0 outside, 1 only A, 2 only B, 3 both.
    expect(shade("A ∪ B")).toEqual([1, 2, 3]);
    expect(shade("A ∩ B")).toEqual([3]);
    expect(shade("A − B")).toEqual([1]);
    expect(shade("A △ B")).toEqual([1, 2]);
    expect(shade("A′")).toEqual([0, 2]);
    expect(shade("E")).toEqual([0, 1, 2, 3]);
    expect(shade("∅")).toEqual([]);
  });

  it("accepts ASCII stand-ins and lower case", () => {
    expect(shade("a | b")).toEqual(shade("A ∪ B"));
    expect(shade("A & B")).toEqual(shade("A ∩ B"));
    expect(shade("A - B")).toEqual(shade("A \\ B"));
    expect(shade("A ^ B")).toEqual(shade("A △ B"));
    expect(shade("(A | B)'")).toEqual([0]);
  });

  it("uses three circles when C appears", () => {
    expect(parse("A ∩ (B ∪ C)").sets).toBe(3);
    expect(shade("A ∩ (B ∪ C)")).toEqual([3, 5, 7]);
    expect(parse("A ∪ B").sets).toBe(2);
  });

  it("chains one operation left to right", () => {
    expect(shade("A ∪ B ∪ C")).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(shade("A − B − C")).toEqual([1]);
  });

  it("asks for brackets when operations mix", () => {
    expect(parseVenn("A ∪ B ∩ C")).toEqual({
      ok: false,
      error: "Add brackets: ∪ and ∩ together could be read two ways.",
      column: 7,
    });
  });

  it("reports other errors with a column", () => {
    expect(parseVenn("A ∪ (B")).toMatchObject({ ok: false, error: "This bracket is never closed.", column: 5 });
    expect(parseVenn("A ∪ D")).toMatchObject({ ok: false, column: 5 });
    expect(parseVenn("A B")).toMatchObject({ ok: false, column: 3 });
    expect(parseVenn("A)")).toMatchObject({ ok: false, column: 2 });
    expect(parseVenn("")).toMatchObject({ ok: false, column: 1 });
    expect(parseVenn("A ∪")).toMatchObject({ ok: false, column: 4 });
    expect(parseVenn("(A ∪")).toMatchObject({ ok: false });
  });
});

describe("laws", () => {
  const same = (x: string, y: string) => sameRegions(parse(x).expr, parse(y).expr);

  it("distributive laws hold", () => {
    expect(same("A ∩ (B ∪ C)", "(A ∩ B) ∪ (A ∩ C)")).toBe(true);
    expect(same("A ∪ (B ∩ C)", "(A ∪ B) ∩ (A ∪ C)")).toBe(true);
  });

  it("De Morgan's laws hold", () => {
    expect(same("(A ∪ B)′", "A′ ∩ B′")).toBe(true);
    expect(same("(A ∩ B)′", "A′ ∪ B′")).toBe(true);
  });

  it("difference is not associative", () => {
    expect(same("(A − B) − C", "A − (B − C)")).toBe(false);
  });
});

describe("showVenn", () => {
  it("prints with book symbols and needed brackets only", () => {
    for (const [input, out] of [
      ["a|b", "A ∪ B"],
      ["A ∪ B ∪ C", "A ∪ B ∪ C"],
      ["A ∪ (B ∪ C)", "A ∪ (B ∪ C)"],
      ["(A & B) | (A & C)", "(A ∩ B) ∪ (A ∩ C)"],
      ["(A | B)'", "(A ∪ B)′"],
      ["A''", "A′′"],
      ["E - ∅", "E − ∅"],
    ] as const) {
      expect(showVenn(parse(input).expr)).toBe(out);
    }
  });
});

describe("describeRegion", () => {
  it("names regions in words", () => {
    expect(describeRegion(0, 2)).toBe("outside A, B");
    expect(describeRegion(3, 2)).toBe("in A, B");
    expect(describeRegion(5, 3)).toBe("in A and C, not B");
  });
});

describe("hasse", () => {
  it("lays out the power set of three letters as a cube", () => {
    const { nodes, edges } = hasse(["a", "b", "c"]);
    expect(nodes).toHaveLength(8);
    expect(edges).toHaveLength(12);
    const bottom = nodes.find((n) => n.mask === 0);
    const top = nodes.find((n) => n.mask === 7);
    expect(bottom).toMatchObject({ y: 1, x: 0.5, members: [] });
    expect(top).toMatchObject({ y: 0, members: ["a", "b", "c"] });
  });

  it("handles the empty set and refuses big ones", () => {
    expect(hasse([])).toEqual({ nodes: [{ mask: 0, members: [], x: 0.5, y: 0.5 }], edges: [] });
    expect(() => hasse(["a", "b", "c", "d", "e", "f"])).toThrow(RangeError);
  });
});

describe("steps", () => {
  const list = (text: string) => steps(parse(text).expr).map((s) => [showVenn(s.expr), s.operands.map(showVenn)]);

  it("works inner brackets first, the whole expression last", () => {
    expect(list("A ∩ (B ∪ C)")).toEqual([
      ["B ∪ C", ["B", "C"]],
      ["A ∩ (B ∪ C)", ["A", "B ∪ C"]],
    ]);
    expect(list("(A ∩ B) ∪ (A ∩ C)")).toEqual([
      ["A ∩ B", ["A", "B"]],
      ["A ∩ C", ["A", "C"]],
      ["(A ∩ B) ∪ (A ∩ C)", ["A ∩ B", "A ∩ C"]],
    ]);
  });

  it("counts complements and skips bare names", () => {
    expect(list("(A ∪ B)′")).toEqual([
      ["A ∪ B", ["A", "B"]],
      ["(A ∪ B)′", ["A ∪ B"]],
    ]);
    expect(list("A")).toEqual([]);
    expect(list("E − ∅")).toEqual([["E − ∅", ["E", "∅"]]]);
  });
});
