import { describe, expect, it } from "vitest";
import { countOnes, initialState, isHalted, readSymbol, run, step } from "./index";

describe("turing-machine engine (2-state busy beaver)", () => {
  it("starts in state A on a blank tape", () => {
    const m = initialState();
    expect(m.state).toBe("A");
    expect(m.head).toBe(0);
    expect(readSymbol(m)).toBe(0);
  });

  it("first step writes 1, moves right and enters B", () => {
    const m = step(initialState());
    expect(m.tape[0]).toBe(1);
    expect(m.head).toBe(1);
    expect(m.state).toBe("B");
    expect(m.steps).toBe(1);
  });

  it("halts after 6 steps with four 1s on the tape", () => {
    const m = run(initialState());
    expect(isHalted(m)).toBe(true);
    expect(m.steps).toBe(6);
    expect(countOnes(m)).toBe(4);
  });

  it("does nothing when stepping a halted machine", () => {
    const halted = run(initialState());
    expect(step(halted)).toBe(halted);
  });

  it("respects maxSteps", () => {
    const m = run(initialState(), 3);
    expect(m.steps).toBe(3);
    expect(isHalted(m)).toBe(false);
  });

  it("does not mutate the previous state", () => {
    const first = initialState();
    step(first);
    expect(first.tape).toEqual({});
    expect(first.steps).toBe(0);
  });
});
