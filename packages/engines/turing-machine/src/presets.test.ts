import { describe, expect, it } from "vitest";
import { DEFAULT_PRESET, alphabetOf, checkMachine, notations, preset, presets, Run } from "./index";
import { load, runOf } from "./test/helpers";

describe("presets", () => {
  it("default is Turing's first example", () => {
    expect(DEFAULT_PRESET).toBe("turing-first");
    expect(preset(DEFAULT_PRESET)?.notation).toBe("turing");
    expect(preset("nope")).toBeUndefined();
  });

  it.each(presets.map((p) => [p.id]))("%s parses without problems", (id) => {
    expect(checkMachine(load(id))).toEqual([]);
  });

  it("Turing's first example computes 0101… forever", () => {
    const run = runOf(load("turing-first"), 8);
    expect(run.running).toBe(true);
    expect(run.sequence()).toBe("0101");
    expect(run.contents()).toBe("0_1_0_1");
  });

  it("the compact version computes the same sequence", () => {
    expect(runOf(load("turing-first-compact"), 40).sequence().slice(0, 10)).toBe("0101010101");
  });

  it("Turing's second example computes 001011011101111…", () => {
    const run = runOf(load("turing-second"), 1000);
    expect(run.running).toBe(true);
    expect(run.sequence().startsWith("001011011101111")).toBe(true);
  });

  it.each([
    ["binary-increment", "1100", "done"],
    ["unary-addition", "11111", "done"],
    ["unary-doubling", "111111", "done"],
  ])("%s computes %s", (id, out, state) => {
    const run = runOf(load(id));
    expect(run.status.kind).toBe("halted");
    expect(run.contents()).toBe(out);
    expect(run.state).toBe(state);
  });

  it.each([
    ["10101", "accept"],
    ["0110", "accept"],
    ["", "accept"],
    ["1011", "reject"],
    ["10", "reject"],
  ])("palindrome on %s ends in %s", (input, state) => {
    const m = { ...load("palindrome"), input: [...input] };
    expect(runOf(m).state).toBe(state);
  });

  it.each([
    ["bb2", 6, 4],
    ["bb3", 21, 5],
    ["bb4", 107, 13],
  ])("%s halts after %i steps with %i ones", (id, steps, ones) => {
    const run = runOf(load(id));
    expect(run.status.kind).toBe("halted");
    expect(run.steps).toBe(steps);
    expect(run.count("1")).toBe(ones);
  });

  describe.each(presets.map((p) => [p.id]))("%s translates", (id) => {
    const m = load(id);
    const reference = runOf(m, 2000);
    it.each(notations.map((n) => [n.id]))("to %s and back with the same tape", (nid) => {
      const n = notations.find((x) => x.id === nid);
      const printed = n?.print(m);
      // bbchallenge's format only has digits for symbols, with 0 for the blank.
      if (nid === "bbchallenge" && alphabetOf(m).some((s) => !/^[ 1-9]$/.test(s))) {
        expect(printed?.ok).toBe(false);
        return;
      }
      expect(printed?.ok).toBe(true);
      if (!printed?.ok) return;
      const back = n?.parse(printed.text);
      expect(back?.problems).toEqual([]);
      const run = new Run(back?.machine as never);
      // Translations via standard form take more steps; compare at halt, or by
      // running long enough for a non-halting machine to pass the same point.
      run.runFor(reference.running ? 20_000 : 100_000);
      // Marks on E-squares come and go, so a running machine is compared by
      // the figures it has printed (or the whole tape, without F/E squares).
      const output = (r: Run) => (m.figureSquares ? r.sequence() : r.contents());
      if (reference.running) expect(output(run).startsWith(output(reference))).toBe(true);
      else {
        expect(run.contents()).toBe(reference.contents());
        // These two number the states (q1, q2, … or A, B, …) instead of naming them.
        if (nid !== "description" && nid !== "bbchallenge") expect(run.state).toBe(reference.state);
        else expect(run.status.kind).toBe(reference.status.kind);
      }
    });
  });
});
