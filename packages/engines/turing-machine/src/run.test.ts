import { describe, expect, it } from "vitest";
import { BLANK, DEFAULT_STEP_LIMIT, Run, makeMachine } from "./index";
import { parseTuring } from "./notations/turing";
import { load, runOf } from "./test/helpers";

describe("Run", () => {
  it("halts immediately when no rule applies", () => {
    const run = new Run(makeMachine({ startState: "a", rules: [] }));
    expect(run.status).toEqual({ kind: "halted", reason: "No rule for state a scanning a blank." });
    expect(run.step()).toBe(false);
    expect(run.nextRule()).toBeUndefined();
  });

  it("reports the scanned symbol when halting", () => {
    const run = new Run({ ...parseTuring("a | 0 | R | a\n"), input: ["0", "1"] });
    run.runFor();
    expect(run.status).toEqual({ kind: "halted", reason: "No rule for state a scanning 1." });
  });

  it("steps back to exactly the previous configuration", () => {
    const run = new Run(load("turing-second"));
    const snapshots: string[] = [];
    for (let i = 0; i < 30; i++) {
      snapshots.push(JSON.stringify([run.contents(), run.head, run.state, run.steps]));
      run.step();
    }
    expect(run.canStepBack).toBe(true);
    for (let i = 29; i >= 0; i--) {
      run.back();
      expect(JSON.stringify([run.contents(), run.head, run.state, run.steps])).toBe(snapshots[i]);
    }
    expect(run.back()).toBe(false);
    expect(run.canStepBack).toBe(false);
  });

  it("steps back out of a halt", () => {
    const run = runOf(load("bb2"));
    expect(run.running).toBe(false);
    run.back();
    expect(run.running).toBe(true);
    expect(run.steps).toBe(5);
  });

  it("stops with an error when the head leaves a one-way tape", () => {
    const run = new Run(parseTuring("a | None | L | a\n"));
    expect(run.step()).toBe(true);
    expect(run.status).toEqual({ kind: "error", message: "The head moved off the left end of the tape." });
    expect(run.step()).toBe(false);
    run.back();
    expect(run.running).toBe(true);
  });

  it("allows the head to go left on a two-way tape", () => {
    const run = new Run({ ...parseTuring("a | | L, P1 | a\n"), tape: "two-way" });
    run.runFor(3);
    expect(run.head).toBe(-3);
    expect(run.min).toBe(-3);
    expect(run.contents()).toBe("111");
  });

  it("respects a step limit", () => {
    const run = new Run(load("turing-first"));
    expect(run.runFor(10)).toBe(10);
    expect(run.running).toBe(true);
    expect(DEFAULT_STEP_LIMIT).toBe(100_000);
  });

  it("reads, slices and counts the tape", () => {
    const run = runOf(load("bb2"));
    expect(run.read(-1)).toBe("1");
    expect(run.slice(-3, 0)).toEqual([BLANK, "1", "1", "1"]);
    expect(run.count()).toBe(4);
    expect(new Run(makeMachine({ startState: "a", rules: [] })).contents()).toBe("");
  });

  it("shows Turing's complete configuration", () => {
    const run = runOf(load("turing-first"), 3);
    expect(run.completeConfiguration()).toEqual({ before: ["0", BLANK, "1"], state: "f", after: [BLANK] });
    const two = runOf({ ...load("bb2") }, 2);
    expect(two.completeConfiguration().state).toBe("A");
  });

  it("applies the most specific matching rule", () => {
    const m = parseTuring(["a | | P9 | h", "  | Any | P8 | h", "  | not 1 | P7 | h", "  | 0 or 1 | P6 | h"].join("\n"));
    const result = (input: string[]) => {
      const run = new Run({ ...m, input });
      run.step();
      return run.read(0);
    };
    expect(result(["0"])).toBe("6");
    expect(result(["x"])).toBe("7");
    expect(result([])).toBe("7");
    const anyOnly = parseTuring("a | | P9 | h\n  | Any | P8 | h\n");
    const run = new Run({ ...anyOnly, input: ["x"] });
    run.step();
    expect(run.read(0)).toBe("8");
  });
});
