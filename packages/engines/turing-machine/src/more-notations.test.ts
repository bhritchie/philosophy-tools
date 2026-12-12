import { describe, expect, it } from "vitest";
import { detectNotation, notation, printDescription } from "./index";
import { load, runOf } from "./test/helpers";

const parse = (id: Parameters<typeof notation>[0], src: string) => notation(id).parse(src);
const machineOf = (id: Parameters<typeof notation>[0], src: string) => {
  const r = parse(id, src);
  if (!r.machine) throw new Error(JSON.stringify(r.problems));
  return r.machine;
};

const FIRST_SD = "DADDCRDAA;DAADDRDAAA;DAAADDCCRDAAAA;DAAAADDRDA;";
const FIRST_DN = "31332531173113353111731113322531111731111335317";

describe("standard descriptions and description numbers", () => {
  it.each([
    ["S.D.", FIRST_SD],
    ["D.N.", FIRST_DN],
    ["D.N. with spaces and line breaks", "3133253117 3113353111731113322531111731111335317\n"],
  ])("reads Turing's first example from its %s", (_, text) => {
    const m = machineOf("description", text);
    expect(m.startState).toBe("q1");
    expect(m.rules).toHaveLength(4);
    expect(runOf(m, 8).sequence()).toBe("0101");
  });

  it("prints the S.D. and D.N. of Turing's first example as Turing does", () => {
    const m = load("turing-first");
    expect(printDescription(m, "sd")).toEqual({ ok: true, text: FIRST_SD });
    expect(printDescription(m, "dn")).toEqual({ ok: true, text: FIRST_DN });
  });

  it("names symbols after S2 with a symbols: line", () => {
    const printed = printDescription(load("turing-second"), "dn");
    expect(printed.ok && printed.text).toMatch(/^symbols: 0 1 ə x\n\n[1-7]+$/);
    const back = machineOf("description", printed.ok ? printed.text : "");
    expect(runOf(back, 5000).sequence().startsWith("001011011101111")).toBe(true);
  });

  it("calls unnamed symbols S3, S4, …", () => {
    const m = machineOf("description", "DADCCCDCCCCRDA;");
    expect(m.rules[0]?.cond).toEqual({ kind: "symbols", symbols: ["S3"] });
  });

  it.each([
    ["31338", "digits 1 to 7, not 8"],
    ["DADDCRDAA;DAXD;", "not “X”"],
    ["DADDCRDAA;DADDC;", "Instruction 2"],
    ["input: 1", "No description yet"],
    ["tape: sideways\nDADDCRDAA;", "tape must be"],
  ])("explains %j", (src, message) => {
    expect(parse("description", src).problems[0]?.message).toContain(message);
  });
});

describe("quadruples", () => {
  it("splits a write-and-move line into two quadruples", () => {
    const printed = notation("quadruples").print(load("bb2"));
    expect(printed.ok && printed.text).toBe(
      ["A   _ 1 A.1", "A   1 L B", "B   _ 1 B.1", "B   1 R H", "A.1 1 R B", "B.1 1 L A", ""].join("\n"),
    );
  });

  it("runs Boolos and Jeffrey style tables", () => {
    // Write a 1, move right, write another, halt.
    const m = machineOf("quadruples", "q1 _ 1 q1\nq1 1 R q2\nq2 _ 1 q3\n");
    expect(runOf(m).contents()).toBe("11");
    expect(runOf(m).state).toBe("q3");
  });

  it("refuses symbols that look like moves", () => {
    const m = machineOf("quintuples", "a _ L R a\n");
    const printed = notation("quadruples").print(m);
    expect(printed.ok ? "" : printed.reason).toContain("“L”");
  });

  it("explains a row of the wrong length", () => {
    expect(parse("quadruples", "a _ 1\n").problems[0]).toMatchObject({ line: 1, message: expect.stringContaining("four items") });
  });
});

describe("bbchallenge format", () => {
  it.each([
    ["1RB1LB_1LA1RZ", 6, 4],
    ["1RB1RZ_1LB0RC_1LC1LA", 21, 5],
    ["1RB1LB_1LA0LC_1RZ1LD_1RD0RA", 107, 13],
  ])("%s halts after %i steps with %i ones", (text, steps, ones) => {
    const run = runOf(machineOf("bbchallenge", text));
    expect(run.status.kind).toBe("halted");
    expect(run.steps).toBe(steps);
    expect([...run.contents()].filter((c) => c === "1")).toHaveLength(ones);
  });

  it("prints the busy beaver presets in the standard form", () => {
    expect(notation("bbchallenge").print(load("bb3"))).toEqual({ ok: true, text: "1RB1RZ_1LB0RC_1LC1LA\n" });
    expect(notation("bbchallenge").print(load("bb4"))).toEqual({ ok: true, text: "1RB1LB_1LA0LC_1RZ1LD_1RD0RA\n" });
  });

  it("reads undefined transitions and more symbols", () => {
    const m = machineOf("bbchallenge", "1RB2LA1RA_2LA---1LB");
    expect(m.rules).toHaveLength(5);
    expect(notation("bbchallenge").print(m)).toEqual({ ok: true, text: "1RB2LA1RA_2LA---1LB\n" });
  });

  it("refuses symbols other than digits", () => {
    const printed = notation("bbchallenge").print(load("turing-first"));
    expect(printed.ok ? "" : printed.reason).toContain("“0”");
  });

  it.each([
    ["1RB1LB_1LA", "three characters per symbol"],
    ["1RB1LB_1LA1XZ", "“1XZ”"],
    ["1RB2LB_1LA1RZ", "writes 2"],
    ["1RB1LB_1LA1RZ\n1RB", "one line"],
    ["input: 1", "No machine yet"],
  ])("explains %j", (src, message) => {
    expect(parse("bbchallenge", src).problems[0]?.message).toContain(message);
  });
});

describe("detecting the new notations", () => {
  it.each([
    [FIRST_SD, "description"],
    [FIRST_DN, "description"],
    ["symbols: 1\n\n" + FIRST_DN, "description"],
    ["1RB1LB_1LA1RZ", "bbchallenge"],
    ["# BB(2)\n1RB1LB_1LA1RZ\n", "bbchallenge"],
    ["q1 _ 1 q1\nq1 1 R q2\n", "quadruples"],
    ["input: 11\nq1 _ 1 q1\n", "quadruples"],
    ["a _ 1 R b\n", "quintuples"],
  ])("%j is %s", (src, id) => {
    expect(detectNotation(src)).toBe(id);
  });
});
