import { describe, expect, it } from "vitest";
import { DEFAULT_EXAMPLE, EXAMPLES, example } from "./examples";
import { parseProblem } from "./problem";
import { analyse } from "./semantics";

describe("examples", () => {
  it("all parse, with unique ids", () => {
    expect(new Set(EXAMPLES.map((e) => e.id)).size).toBe(EXAMPLES.length);
    for (const e of EXAMPLES) expect(parseProblem(e.text).ok, e.id).toBe(true);
  });

  it("are filed under the right verdict", () => {
    for (const e of EXAMPLES) {
      const p = parseProblem(e.text);
      if (!p.ok) continue;
      const r = analyse(p.items);
      if (!r.ok) throw new Error(r.reason);
      if (e.group === "Valid arguments") expect(r.analysis.argument?.valid, e.id).toBe(true);
      if (e.group === "Invalid arguments") expect(r.analysis.argument?.valid, e.id).toBe(false);
      if (e.group === "Equivalences") expect(r.analysis.equivalent.length, e.id).toBeGreaterThan(0);
    }
  });

  it("finds the default", () => {
    expect(example(DEFAULT_EXAMPLE)?.title).toBe("Modus ponens");
    expect(example("nope")).toBeUndefined();
  });
});
