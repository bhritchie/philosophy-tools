import { describe, expect, it } from "vitest";
import { BLANK, Run, opInstruction, opsDone } from "./index";
import { parseTuring } from "./notations/turing";
import { load } from "./test/helpers";

describe("stepping one operation at a time", () => {
  it("performs a compound row operation by operation, then changes m-configuration", () => {
    // Compact first example: b scanning 0 does R, R, P1.
    const run = new Run(load("turing-first-compact"));
    run.step(); // None: P0
    expect(run.read(0)).toBe("0");
    expect(run.nextOp()).toEqual({ kind: "move", dir: "R" });
    expect(run.stepOp()).toBe(true);
    expect(run.midStep).toBe(true);
    expect(run.opsDone).toBe(1);
    expect(run.rowScanned).toBe("0");
    expect(run.read()).toBe(BLANK);
    expect(run.head).toBe(1);
    expect(run.steps).toBe(1);
    run.stepOp();
    expect(run.nextOp()).toEqual({ kind: "print", symbol: "1" });
    run.stepOp();
    expect(run.midStep).toBe(false);
    expect(run.steps).toBe(2);
    expect(run.read(2)).toBe("1");
    expect(run.last).toMatchObject({ from: "b", scanned: "0", written: [2] });
    expect(run.last?.rule.ops).toHaveLength(3);
  });

  it("step finishes a row that is part done", () => {
    const run = new Run(load("turing-first-compact"));
    run.step();
    run.stepOp();
    run.step();
    expect(run.steps).toBe(2);
    expect(run.head).toBe(2);
    expect(run.midStep).toBe(false);
  });

  it("back mid-row returns to the start of the row", () => {
    const run = new Run(load("turing-first-compact"));
    run.step();
    run.stepOp();
    run.stepOp();
    run.stepOp();
    run.stepOp(); // next row: R
    expect(run.canStepBack).toBe(true);
    run.back();
    expect(run.midStep).toBe(false);
    expect(run.steps).toBe(2);
    expect(run.head).toBe(2);
    expect(run.contents()).toBe("0_1");
    run.back();
    expect(run.steps).toBe(1);
    expect(run.contents()).toBe("0");
    expect(run.last).toMatchObject({ from: "b", scanned: BLANK, written: [0] });
  });

  it("an empty operations column completes in one stepOp", () => {
    const run = new Run({ ...parseTuring("a | 0 | | b\nb | 0 | R | b\n"), input: ["0"] });
    expect(run.stepOp()).toBe(true);
    expect(run.state).toBe("b");
    expect(run.last?.written).toEqual([]);
  });

  it("does nothing when halted", () => {
    const run = new Run(parseTuring("a | 1 | R | a\n"));
    expect(run.stepOp()).toBe(false);
    expect(run.nextOp()).toBeUndefined();
  });

  it("ends the row when the head leaves a one-way tape", () => {
    const run = new Run(parseTuring("a | None | L, P1 | a\n"));
    run.stepOp();
    expect(run.status.kind).toBe("error");
    expect(run.midStep).toBe(false);
    expect(run.steps).toBe(1);
  });
});

describe("describing operations", () => {
  it("as instructions", () => {
    expect([
      { kind: "print", symbol: "0" },
      { kind: "print", symbol: BLANK },
      { kind: "erase" },
      { kind: "move", dir: "L" },
      { kind: "move", dir: "R" },
      { kind: "move", dir: "N" },
    ].map((op) => opInstruction(op as never))).toEqual([
      "print 0",
      "print a blank",
      "erase",
      "move left",
      "move right",
      "stay",
    ]);
  });

  it("as done", () => {
    expect(opsDone([])).toBe("did nothing");
    expect(
      opsDone([{ kind: "print", symbol: "x" }, { kind: "erase" }, { kind: "move", dir: "L" }, { kind: "move", dir: "R" }, { kind: "move", dir: "N" }]),
    ).toBe("printed x, erased, moved left, moved right, stayed put");
  });
});
