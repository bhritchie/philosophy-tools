import { describe, expect, it } from "vitest";
import {
  EMPTY,
  atom,
  compareByExtension,
  coordinates,
  depth,
  difference,
  equals,
  intersection,
  isMember,
  isSubset,
  numeral,
  orderedPair,
  pair,
  parseSet,
  powerSet,
  product,
  set,
  show,
  successor,
  symmetricDifference,
  union,
  type FiniteSet,
  type Value,
} from "./index";

const a = atom("a");
const b = atom("b");

function parse(text: string): Value {
  const r = parseSet(text);
  if (!r.ok) throw new Error(`${r.error} (column ${r.column})`);
  return r.value;
}
const S = (text: string) => parse(text) as FiniteSet;

describe("extension", () => {
  it("ignores order and repetition", () => {
    expect(equals(S("{a, b, c}"), S("{c, a, b, a}"))).toBe(true);
    expect(show(S("{c, a, b, a}"))).toBe("{a, b, c}");
  });

  it("distinguishes membership from inclusion", () => {
    const aa = S("{{a}}");
    expect(isMember(set(a), aa)).toBe(true);
    expect(isMember(a, aa)).toBe(false);
    expect(isSubset(set(a), S("{a, b}"))).toBe(true);
    expect(isSubset(S("{a, b}"), set(a))).toBe(false);
    expect(isSubset(EMPTY, S("{a}"))).toBe(true);
  });

  it("names a witness when two sets differ", () => {
    expect(compareByExtension(S("{a, b}"), S("{b, a}"))).toEqual({ equal: true });
    const left = compareByExtension(S("{a, b}"), S("{a}"));
    expect(left).toMatchObject({ equal: false, inLeft: true });
    expect(left.equal === false && show(left.witness)).toBe("b");
    const right = compareByExtension(S("{a}"), S("{a, {a}}"));
    expect(right.equal === false && show(right.witness)).toBe("{a}");
    expect(right).toMatchObject({ inLeft: false });
  });

  it("keeps ∅, {∅} and {{∅}} apart", () => {
    const sets = ["∅", "{∅}", "{{∅}}", "{∅, {∅}}"].map(S);
    for (let i = 0; i < sets.length; i++)
      for (let j = 0; j < sets.length; j++) expect(equals(sets[i] as Value, sets[j] as Value)).toBe(i === j);
    expect(sets.map(depth)).toEqual([1, 2, 3, 3]);
    expect(depth(a)).toBe(0);
  });
});

describe("operations", () => {
  const A = S("{a, b, c}");
  const B = S("{b, c, d}");

  it("unions, intersections and complements", () => {
    expect(show(union(A, B))).toBe("{a, b, c, d}");
    expect(show(union())).toBe("∅");
    expect(show(intersection(A, B))).toBe("{b, c}");
    expect(show(intersection(A, B, S("{c}")))).toBe("{c}");
    expect(show(difference(A, B))).toBe("{a}");
    expect(show(symmetricDifference(A, B))).toBe("{a, d}");
  });

  it("power sets have 2ⁿ members", () => {
    expect(show(powerSet(EMPTY))).toBe("{∅}");
    expect(show(powerSet(S("{a, b}")))).toBe("{∅, {a}, {b}, {a, b}}");
    expect(powerSet(A).members).toHaveLength(8);
    expect(() => powerSet(S("{a,b,c,d,e,f,g,h,i,j,k}"))).toThrow(RangeError);
  });
});

describe("pairs", () => {
  it("{a, a} is the singleton {a}", () => {
    expect(show(pair(a, a))).toBe("{a}");
    expect(equals(pair(a, b), pair(b, a))).toBe(true);
  });

  it("Kuratowski pairs remember order", () => {
    expect(show(orderedPair(a, b))).toBe("{{a}, {a, b}}");
    expect(show(orderedPair(b, a))).toBe("{{b}, {a, b}}");
    expect(equals(orderedPair(a, b), orderedPair(b, a))).toBe(false);
    expect(show(orderedPair(a, a))).toBe("{{a}}");
  });

  it("reads coordinates back", () => {
    expect(coordinates(orderedPair(a, b))?.map(show)).toEqual(["a", "b"]);
    expect(coordinates(orderedPair(b, a))?.map(show)).toEqual(["b", "a"]);
    expect(coordinates(orderedPair(a, a))?.map(show)).toEqual(["a", "a"]);
    for (const text of ["a", "{a, b}", "{{a, b}}", "{{a}, {b, c}}", "{{a}, {b}, {c}}", "{a, {a, b}}", "{{a}, b}"])
      expect(coordinates(parse(text)), text).toBeUndefined();
  });

  it("builds a Cartesian product row by row", () => {
    const grid = product(S("{1, 2}"), S("{x, y, z}"));
    expect(grid).toHaveLength(2);
    expect(grid[1]?.map((p) => coordinates(p)?.map(show).join(","))).toEqual(["2,x", "2,y", "2,z"]);
  });
});

describe("numerals", () => {
  it("builds von Neumann numerals by successor", () => {
    expect(show(numeral(0))).toBe("∅");
    expect(show(numeral(2))).toBe("{∅, {∅}}");
    expect(numeral(5).members).toHaveLength(5);
    expect(equals(successor(numeral(3)), numeral(4))).toBe(true);
    expect(() => numeral(-1)).toThrow(RangeError);
    expect(() => numeral(9)).toThrow(RangeError);
  });
});

describe("parseSet", () => {
  it("reads braces, ∅, {} and names", () => {
    expect(show(parse("{}"))).toBe("∅");
    expect(show(parse("  { x1 , {} , ∅ } "))).toBe("{x1, ∅}");
    expect(show(parse("a′"))).toBe("a′");
  });

  it("reports errors with a column", () => {
    expect(parseSet("{a, b")).toEqual({ ok: false, error: "This brace is never closed.", column: 1 });
    expect(parseSet("{a b}")).toMatchObject({ ok: false, error: "Expected a comma or a closing brace.", column: 4 });
    expect(parseSet("{a,}")).toMatchObject({ ok: false, column: 4 });
    expect(parseSet("")).toMatchObject({ ok: false, error: "Expected a set or a name here." });
    expect(parseSet("{a} b")).toMatchObject({ ok: false, error: "Unexpected text after the set.", column: 5 });
    expect(parseSet("(a)")).toMatchObject({ ok: false, column: 1 });
  });
});
