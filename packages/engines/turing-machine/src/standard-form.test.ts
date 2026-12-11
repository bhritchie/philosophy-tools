import { describe, expect, it } from "vitest";
import {
  Run,
  descriptionNumber,
  numberedLine,
  standardDescription,
  toStandardForm,
  withoutStationaryMoves,
} from "./index";
import { parseTuring } from "./notations/turing";
import { load } from "./test/helpers";

describe("Turing's standard form (§5)", () => {
  const sf = toStandardForm(load("turing-first"));

  it("numbers Turing's first example as he does", () => {
    expect(sf.lines.map((l) => numberedLine(sf, l))).toEqual([
      "q1 S0 S1 R q2",
      "q2 S0 S0 R q3",
      "q3 S0 S2 R q4",
      "q4 S0 S0 R q1",
    ]);
  });

  it("gives the paper's standard description", () => {
    expect(standardDescription(sf)).toBe("DADDCRDAA;DAADDRDAAA;DAAADDCCRDAAAA;DAAAADDRDA;");
  });

  it("gives the paper's description number", () => {
    expect(descriptionNumber(standardDescription(sf))).toBe("31332531173113353111731113322531111731111335317");
  });

  it("splits compound operations into chains of new m-configurations", () => {
    const compact = toStandardForm(load("turing-first-compact"));
    // Numbered in order of first appearance, as Turing does.
    expect(compact.states).toEqual(["b", "b.1", "b.3", "b.2", "b.4"]);
    // b scanning 0: R, R, P1 → three lines through b.1 and b.2
    const fromB0 = compact.lines.find((l) => l.state === "b" && l.read === "0");
    expect(fromB0).toMatchObject({ write: "0", move: "R", next: "b.1" });
    const run = new Run(compact.machine);
    run.runFor(200);
    expect(run.sequence().slice(0, 8)).toBe("01010101");
  });

  it("keeps the scanned symbol and makes no move for an empty operations column", () => {
    const m = parseTuring("a | 0 | | b\nb | 0 | R | b\n");
    const s = toStandardForm({ ...m, input: ["0"] });
    expect(s.lines[0]).toEqual({ state: "a", read: "0", write: "0", move: "N", next: "b" });
  });

  it("turns erase into printing the blank and expands Any over the alphabet", () => {
    const m = parseTuring("a | Any | E, R | a\n  | None | P1 | a\n");
    const s = toStandardForm({ ...m, input: ["0", "1"] });
    expect(s.symbols).toEqual([" ", "0", "1"]);
    expect(s.lines.filter((l) => l.state === "a").map((l) => [l.read, l.write])).toEqual([
      [" ", "1"],
      ["0", " "],
      ["1", " "],
    ]);
  });

  it("names chain states so they never clash with existing ones", () => {
    const m = parseTuring("a | None | P1, R, P1 | a.1\na.1 | None | R | a\n");
    expect(toStandardForm(m).states).toContain("a.1′");
  });

  it("orders symbols blank, 0, 1, then others by first appearance", () => {
    const m = parseTuring("a | None | Px, R, P1, R, P0 | a\n");
    expect(toStandardForm(m).symbols).toEqual([" ", "0", "1", "x"]);
  });

  it("replaces stationary moves for formats that need a move", () => {
    const m = parseTuring("a | None | P1 | b\nb | 1 | R | a\n");
    const lines = withoutStationaryMoves(toStandardForm(m));
    expect(lines.every((l) => l.move !== "N")).toBe(true);
    expect(lines[0]).toMatchObject({ state: "a", write: "1", move: "R", next: "b.back" });
    expect(lines.filter((l) => l.state === "b.back").every((l) => l.move === "L" && l.next === "b")).toBe(true);
  });
});
