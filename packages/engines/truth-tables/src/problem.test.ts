import { describe, expect, it } from "vitest";
import { parseProblem } from "./problem";

function ok(text: string) {
  const r = parseProblem(text);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r;
}

function errors(text: string) {
  const r = parseProblem(text);
  if (r.ok) throw new Error("Expected errors");
  return r.errors;
}

describe("parseProblem", () => {
  it("reads one formula per line, skipping blank lines", () => {
    const r = ok("p → q\n\n  ¬q → ¬p  \n");
    expect(r.argument).toBe(false);
    expect(r.items.map((i) => [i.source, i.role])).toEqual([
      ["p → q", "formula"],
      ["¬q → ¬p", "formula"],
    ]);
  });

  it("splits at commas outside brackets", () => {
    const r = ok("p, (q ∧ r), s");
    expect(r.items.map((i) => i.source)).toEqual(["p", "(q ∧ r)", "s"]);
  });

  it.each(["∴ q", "therefore q", "Therefore q", "/∴ q", ":. q", "hence q"])("reads %j as a conclusion", (last) => {
    const r = ok(`p → q\np\n${last}`);
    expect(r.argument).toBe(true);
    expect(r.items.map((i) => i.role)).toEqual(["premise", "premise", "conclusion"]);
    expect(r.items[2]?.source).toBe("q");
  });

  it("allows an argument with no premises", () => {
    const r = ok("∴ p ∨ ¬p");
    expect(r.items).toHaveLength(1);
    expect(r.items[0]?.role).toBe("conclusion");
  });

  it.each(["p → q, p ⊨ q", "p → q, p ⊢ q", "p → q, p |= q", "p → q, p |- q"])("reads the sequent %j", (s) => {
    const r = ok(s);
    expect(r.argument).toBe(true);
    expect(r.items.map((i) => [i.source, i.role])).toEqual([
      ["p → q", "premise"],
      ["p", "premise"],
      ["q", "conclusion"],
    ]);
  });

  it("reads a sequent with no premises", () => {
    const r = ok("⊨ p ∨ ¬p");
    expect(r.items.map((i) => i.role)).toEqual(["conclusion"]);
  });

  it("reports errors with line and column", () => {
    expect(errors("p → q\np ∧")).toEqual([{ line: 2, column: 4, message: "The formula is incomplete" }]);
    expect(errors("p, q ∧")).toEqual([{ line: 1, column: 7, message: "The formula is incomplete" }]);
    expect(errors("  p ∧")).toEqual([{ line: 1, column: 6, message: "The formula is incomplete" }]);
    expect(errors("∴ q ∧")).toEqual([{ line: 1, column: 6, message: "The formula is incomplete" }]);
    expect(errors("p ⊨ q ∧")).toEqual([{ line: 1, column: 8, message: "The formula is incomplete" }]);
    expect(errors("p ∧ ⊨ q")).toEqual([{ line: 1, column: 4, message: "The formula is incomplete" }]);
  });

  it("rejects misplaced or doubled conclusions", () => {
    expect(errors("∴ q\np")[0]?.message).toBe("The conclusion (∴) goes on the last line");
    expect(errors("p\n∴ q, r")[0]?.message).toBe("An argument has one conclusion");
    expect(errors("p ⊨ q, r")[0]?.message).toBe("An argument has one conclusion");
    expect(errors("p ⊨ q ⊨ r")[0]?.message).toBe("Use one turnstile only");
    expect(errors("p ⊨ q\nr")[0]).toEqual({ line: 2, column: 1, message: "Write a sequent on a line of its own" });
  });

  it("reports empty input and missing formulas", () => {
    expect(errors("")).toEqual([{ line: 1, column: 1, message: "Type a formula" }]);
    expect(errors("p,,q")[0]).toEqual({ line: 1, column: 3, message: "A formula is missing here" });
    expect(errors("p ⊨")[0]?.message).toBe("A formula is missing here");
  });

  it("returns what did parse alongside the errors", () => {
    const r = parseProblem("p\nq ∧");
    expect(r.ok).toBe(false);
    expect(r.items.map((i) => i.source)).toEqual(["p"]);
  });
});
