import { describe, expect, it } from "vitest";
import {
  ASCII_ALIASES,
  BLANK,
  Run,
  checkMachine,
  detectNotation,
  fromFraktur,
  makeMachine,
  notation,
  toFraktur,
  turingRows,
} from "./index";
import { load, runOf } from "./test/helpers";

const parse = (id: Parameters<typeof notation>[0], src: string) => notation(id).parse(src);
const errorOf = (id: Parameters<typeof notation>[0], src: string) => parse(id, src).problems[0];

describe("Turing's typography", () => {
  it("maps ASCII names to Fraktur and back", () => {
    expect(toFraktur("b")).toBe("𝔟");
    expect(toFraktur("pe2'")).toBe("𝔭𝔢2'");
    expect(toFraktur("CHIRZ")).toBe("ℭℌℑℜℨ");
    expect(fromFraktur("𝔟𝔬ℭ")).toBe("boC");
    expect(fromFraktur("q1")).toBe("q1");
    expect(ASCII_ALIASES.length).toBeGreaterThan(3);
  });
});

describe("Turing's table", () => {
  it("accepts Fraktur names, @ for ə and _ for blank", () => {
    const m = parse("turing", "𝔟 | _ | P@, R | 𝔟\n").machine;
    expect(m?.rules[0]).toMatchObject({ state: "b", cond: { kind: "symbols", symbols: [BLANK] }, next: "b" });
    expect(m?.rules[0]?.ops[0]).toEqual({ kind: "print", symbol: "ə" });
  });

  it("parses conditions, glosses and operations", () => {
    const m = parse(
      "turing",
      ["a | Any (0 or 1) | PNone, N | a", "  | not x or y | P_ | a", "  | 0 or 1 | E, L | a", "  |  |  | a"].join("\n"),
    ).machine;
    expect(m?.rules.map((r) => r.cond)).toEqual([
      { kind: "any" },
      { kind: "not", symbols: ["x", "y"] },
      { kind: "symbols", symbols: ["0", "1"] },
      { kind: "else" },
    ]);
    expect(m?.rules[0]?.ops).toEqual([{ kind: "erase" }, { kind: "move", dir: "N" }]);
    expect(m?.rules[3]?.ops).toEqual([]);
  });

  it("reads headers", () => {
    const m = parse("turing", "start: c\ninput: 1_@\ntape: two-way\nsquares: plain\nb | None | R | c\nc | None | R | b\n").machine;
    expect(m).toMatchObject({ startState: "c", input: ["1", BLANK, "ə"], tape: "two-way", figureSquares: false });
    expect(notation("turing").print(m as never)).toEqual({
      ok: true,
      text: "start: c\ninput: 1_ə\ntape: two-way\nsquares: plain\n\nb | None | R | c\nc | None | R | b\n",
    });
  });

  it.each([
    ["b | None | R\n", 1, "Expected 4 columns"],
    [" | None | R | b\n", 1, "first row needs an m-configuration"],
    ["b | None | Q | b\n", 1, "Unknown operation “Q”"],
    ["b | None | R | \n", 1, "Missing m-configuration"],
    ["b | 0 1 | R | b\n", 1, "not a single symbol"],
    ["b | None | P | b\n", 1, "Unknown operation"],
    ["b | None | R | c d\n", 1, "not a valid m-configuration"],
    ["tape: sideways\n", 1, "one-way or two-way"],
    ["squares: odd\n", 1, "F/E or plain"],
    ["what\n", 1, "Expected a row"],
    ["# only a comment\n", undefined, "No rules yet"],
  ])("rejects %j", (src, line, message) => {
    const e = errorOf("turing", src);
    expect(e?.line).toBe(line);
    expect(e?.message).toContain(message);
  });

  it("renders rows in Turing's typography", () => {
    const rows = turingRows(load("turing-second"));
    expect(rows[0]).toMatchObject({ state: "𝔟", symbol: "", operations: "Pə, R, Pə, R, P0, R, R, P0, L, L", next: "𝔬" });
    expect(rows[2]).toMatchObject({ state: "", symbol: "0", operations: "", next: "𝔮" });
    expect(rows.map((r) => r.symbol)).toContain("Any");
    expect(rows.map((r) => r.symbol)).toContain("None");
  });

  it("prints conditions back", () => {
    const src = "a | not x | R | a\n  | 0 or 1 | L | a\n  | Any | N | a\n";
    const printed = notation("turing").print(parse("turing", src).machine as never);
    expect(printed.ok && printed.text).toContain("not x");
    expect(printed.ok && printed.text).toContain("0 or 1");
  });

  it("refuses symbols and names it can't write", () => {
    const pipe = makeMachine({ startState: "a", rules: [{ state: "a", cond: { kind: "symbols", symbols: ["|"] }, ops: [], next: "a" }] });
    expect(notation("turing").print(pipe)).toEqual({ ok: false, reason: "The symbol “|” can’t be written here: “|” separates columns." });
    const spaced = makeMachine({ startState: "a b", rules: [] });
    expect(notation("turing").print(spaced).ok).toBe(false);
  });
});

describe("quintuples", () => {
  it("parses headers and rules", () => {
    const m = parse("quintuples", "# comment\nstart: b\ninput: 1_1\ntape: one-way\nsquares: F/E\na 1 _ l b\nb _ 1 N a\n").machine;
    expect(m).toMatchObject({ startState: "b", input: ["1", BLANK, "1"], tape: "one-way", figureSquares: true });
    expect(m?.rules[0]?.ops).toEqual([{ kind: "erase" }, { kind: "move", dir: "L" }]);
  });

  it("allows # as a symbol", () => {
    expect(parse("quintuples", "a # # R a\n").machine?.rules[0]?.cond).toEqual({ kind: "symbols", symbols: ["#"] });
  });

  it.each([
    ["a 1 1 R\n", "five items"],
    ["a 1 1 X b\n", "Move must be L, R or N"],
    ["tape: loop\n", "one-way or two-way"],
    ["", "No rules yet"],
  ])("rejects %j", (src, message) => {
    expect(errorOf("quintuples", src)?.message).toContain(message);
  });

  it("prints the start state's rules first", () => {
    const m = parse("quintuples", "start: b\na 1 1 R b\nb 1 1 R a\n").machine;
    const out = notation("quintuples").print(m as never);
    expect(out.ok && out.text).toBe("b 1 1 R a\na 1 1 R b\n");
  });

  it("refuses an underscore that isn't the blank", () => {
    const m = makeMachine({ startState: "a", rules: [{ state: "a", cond: { kind: "symbols", symbols: ["_x"] }, ops: [], next: "a" }] });
    expect(notation("quintuples").print(m).ok).toBe(false);
  });
});

describe("transition grid", () => {
  it("parses cells and empty cells", () => {
    const m = parse("grid", "state | _ | 1\nA | 1R B | -\nB | LL A |\n").machine;
    expect(m?.rules).toHaveLength(2);
    expect(m?.rules[1]?.ops[0]).toEqual({ kind: "print", symbol: "L" });
  });

  it.each([
    ["state | _ |\n", "Every column needs a symbol"],
    ["state | _\nA | 1R B | 1R B\n", "Expected 2 cells"],
    ["state | _\nA | nonsense\n", "should look like 1R B"],
    ["state | _\n | 1R B\n", "starts with a state name"],
    ["hello\n", "Expected a header row"],
  ])("rejects %j", (src, message) => {
    expect(errorOf("grid", src)?.message).toContain(message);
  });

  it("puts the start state in the first row", () => {
    const m = parse("quintuples", "start: b\na 1 1 R b\nb _ 1 R a\n").machine;
    const out = notation("grid").print(m as never);
    expect(out.ok && out.text.split("\n")[1]?.startsWith("b ")).toBe(true);
  });
});

describe("turingmachine.io YAML", () => {
  const tmio = `input: '1011'
blank: ' '
start state: right
synonyms:
  back: {L: carry}
table:
  right:
    [1,0]: R
    ' '  : back
  carry:
    1      : {write: 0, L}
    [0,' ']: {write: 1, L: done}
  done:
`;

  it("parses turingmachine.io's own binary increment, with synonyms and list keys", () => {
    const m = parse("yaml", tmio).machine;
    expect(m?.extraStates).toEqual(["right", "carry", "done"]);
    const run = runOf(m as never);
    expect(run.contents()).toBe("1100");
    expect(run.state).toBe("done");
  });

  it("unwraps a saved document", () => {
    const doc = `name: x\nsource code: |\n${tmio.replace(/^/gm, "  ")}`;
    expect(parse("yaml", doc).machine?.startState).toBe("right");
  });

  it("accepts the Open Logic N extension and writing the blank", () => {
    const m = parse("yaml", "blank: ' '\nstart state: a\ntable:\n  a:\n    1: {write: ' ', N: b}\n    0: N\n  b:\n").machine;
    expect(m?.rules[0]?.ops).toEqual([{ kind: "erase" }, { kind: "move", dir: "N" }]);
    expect(m?.rules[1]?.next).toBe("a");
  });

  it.each([
    ["blank: ' '\nstart state: a\ntable:\n  a:\n    1: {R: b\n", "", 6],
    ["- a\n", "Expected keys", undefined],
    ["start state: a\ntable: {}\n", "Missing “blank:”", undefined],
    ["blank: '  '\nstart state: a\ntable: {}\n", "single character", 1],
    ["blank: ' '\ntable: {}\n", "Missing “start state:”", undefined],
    ["blank: ' '\nstart state: a\n", "Missing “table:”", undefined],
    ["blank: ' '\nstart state: [a]\ntable: {}\n", "should be a single value", 2],
    ["blank: ' '\nstart state: a\ntable:\n  a: R\n", "should map symbols", 4],
    ["blank: ' '\nstart state: a\ntable:\n  a:\n    1: up\n", "not a direction", 5],
    ["blank: ' '\nstart state: a\ntable:\n  a:\n    1: 7\n", "An instruction is", 5],
    ["blank: ' '\nstart state: a\ntable:\n  a:\n    1: {write: 1}\n", "must move", 5],
    ["blank: ' '\nstart state: a\ntable:\n  a:\n    1: {L: a, R: a}\n", "only once", 5],
    ["blank: ' '\nstart state: a\ntable:\n  a:\n    1: {jump: a}\n", "Unknown instruction key", 5],
  ])("rejects %j", (src, message, line) => {
    const e = errorOf("yaml", src);
    expect(e?.message).toContain(message);
    expect(e?.line).toBe(line);
  });

  it("prints machines that turingmachine.io can read", () => {
    const out = notation("yaml").print(load("unary-addition"));
    expect(out.ok && out.text).toContain("input: '111 11'");
    expect(out.ok && out.text).toContain("start state: scan");
    expect(out.ok && out.text).toContain("{write: '1', R: end}");
    expect(out.ok && out.text).not.toContain("N");
  });

  it("quotes state names that YAML would misread", () => {
    const m = makeMachine({ startState: "yes", rules: [{ state: "yes", cond: { kind: "symbols", symbols: ["1"] }, ops: [{ kind: "move", dir: "R" }], next: "a b" }] });
    const out = notation("yaml").print(m);
    expect(out.ok && out.text).toContain('"yes":');
    expect(out.ok && out.text).toContain('{R: "a b"}');
  });

  it("refuses multi-character symbols", () => {
    const m = makeMachine({ startState: "a", rules: [{ state: "a", cond: { kind: "symbols", symbols: ["10"] }, ops: [], next: "a" }] });
    expect(notation("yaml").print(m).ok).toBe(false);
  });
});

describe("Morphett", () => {
  it("handles wildcards, halt states, comments and breakpoints", () => {
    const src = [
      "; input: 11",
      "0 1 * r 0 ; skip ones",
      "0 _ 1 * done!",
      "* * * l halt-x",
      "done 1 * l done",
      "halt-x 1 0 r 0",
    ].join("\n");
    const m = parse("morphett", src).machine;
    expect(m?.input).toEqual(["1", "1"]);
    expect(m?.rules.some((r) => r.state.startsWith("halt"))).toBe(false);
    const run = runOf(m as never);
    expect(run.contents()).toBe("111");
    expect(run.state).toBe("halt-x");
    expect(checkMachine(m as never).filter((p) => p.severity === "error")).toEqual([]);
  });

  it("keeps the same state for * and starts from the first state when there is no 0", () => {
    const m = parse("morphett", "go 1 0 r *\n").machine;
    expect(m?.startState).toBe("go");
    expect(m?.rules[0]?.next).toBe("go");
  });

  it.each([
    ["0 1 1 r\n", "five items"],
    ["0 1 1 x 0\n", "Direction must be"],
    ["; nothing\n", "No rules yet"],
  ])("rejects %j", (src, message) => {
    expect(errorOf("morphett", src)?.message).toContain(message);
  });

  it("renames the start state to 0", () => {
    const m = parse("quintuples", "0 1 1 R s\ns 1 1 R 0\nstart: s\n").machine;
    const out = notation("morphett").print(m as never);
    expect(out.ok && out.text).toBe("0  1 1 r 0′\n0′ 1 1 r 0\n");
  });

  it("refuses its reserved symbols", () => {
    const m = makeMachine({ startState: "a", rules: [{ state: "a", cond: { kind: "symbols", symbols: ["*"] }, ops: [], next: "a" }] });
    expect(notation("morphett").print(m)).toEqual({ ok: false, reason: "The symbol “*” can’t be written here: “*” is Morphett’s wildcard." });
    const semi = makeMachine({ startState: "a;", rules: [{ state: "a;", cond: { kind: "symbols", symbols: ["1"] }, ops: [], next: "a;" }] });
    expect(notation("morphett").print(semi).ok).toBe(false);
  });
});

describe("detectNotation", () => {
  it.each([
    ["blank: ' '\nstart state: a\ntable:\n", "yaml"],
    ["b | None | P0, R | c\n", "turing"],
    ["state | _ | 1\nA | 1R B | 1L B\n", "grid"],
    ["0 _ 1 r 0\n", "morphett"],
    ["; comment\nfoo bar\n", "morphett"],
    ["a 1 1 R b\n", "quintuples"],
  ])("%j is %s", (src, id) => {
    expect(detectNotation(src)).toBe(id);
  });
});

describe("checkMachine", () => {
  it("reports ambiguous rules and unreachable states", () => {
    const m = parse("turing", "a | 0 | R | a\n  | 0 or 1 | L | a\nz | None | R | z\n").machine;
    const problems = checkMachine(m as never);
    expect(problems).toContainEqual({ severity: "error", message: "Two rules for state a match the symbol “0”.", line: 2 });
    expect(problems).toContainEqual({ severity: "warning", message: "State z is never reached.", line: 3 });
  });

  it("runs a machine with an unknown next state to a halt", () => {
    const run = new Run(parse("quintuples", "a _ 1 R nowhere\n").machine as never);
    run.runFor();
    expect(run.state).toBe("nowhere");
    expect(run.status.kind).toBe("halted");
  });
});
