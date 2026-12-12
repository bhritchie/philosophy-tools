import { describe, expect, it } from "vitest";
import { MAX_INSTANCES, SKELETON_TABLES, checkMachine, notation, stateLabel, turingRows } from "./index";
import { parseExpr, prettyName } from "./mfunctions";
import { parseTuring } from "./notations/turing";
import { load, runOf } from "./test/helpers";

const machine = (body: string, input = "") => parseTuring(`use: turing\n${input ? `input: ${input}\n` : ""}${body}`);
const finish = (body: string, input: string) => runOf(machine(body, input));
const errorOf = (src: string) => notation("turing").parse(src).problems[0];

describe("m-function expressions", () => {
  it("parses nested calls", () => {
    expect(parseExpr("f(e1(C, B, α), B, α)", 1)).toEqual({
      name: "f",
      args: [
        { name: "e1", args: ["C", "B", "α"].map((name) => ({ name, args: [] })) },
        { name: "B", args: [] },
        { name: "α", args: [] },
      ],
    });
  });

  it("accepts ASCII Greek names and primes", () => {
    expect(parseExpr("f′(C, B, alpha)", 1).args[2]?.name).toBe("α");
    expect(parseExpr("f″(C)", 1).name).toBe("f''");
  });

  it.each(["f(", "f(C,", "f(C))", "(C)", "f(C D)"])("rejects %s", (text) => {
    expect(() => parseExpr(text, 3)).toThrow();
  });

  it("names things in Turing's typography", () => {
    expect(prettyName("pe1")).toBe("𝔭𝔢₁");
    expect(prettyName("f''")).toBe("𝔣″");
    expect(prettyName("C")).toBe("ℭ");
    expect(prettyName("α")).toBe("α");
  });
});

describe("Turing's skeleton tables", () => {
  // Every definition in the library, called with fresh m-configurations and symbols.
  const heads = [...SKELETON_TABLES.matchAll(/^([^#\s|][^|\n]*?)\s*\|/gm)].map((m) => (m[1] as string).trim());
  it.each(heads.map((h) => [h]))("%s expands", (head) => {
    const call = head.replace(/\b[A-Z]\b/g, "done").replace(/[αβγ]/g, (g) => ({ α: "x", β: "y", γ: "z" })[g] as string);
    const m = machine(`b | | R | ${call}\n`, "@@0x1y");
    expect(m.rules.length).toBeGreaterThan(1);
    expect(checkMachine(m).filter((p) => p.severity === "error")).toEqual([]);
  });

  it("e(𝔅, α) erases every α", () => {
    const run = finish("b | | R | e(done, x)\n", "@@1x0x1x");
    expect(run.state).toBe("done");
    expect(run.contents()).toBe("əə1_0_1");
  });

  it("ce(𝔅, α) copies the marked figures to the end", () => {
    const run = runOf(load("turing-copy"));
    expect(run.state).toBe("done");
    expect(run.contents()).toBe("əə1_0_1_1_0_1");
  });

  it.each([
    ["@@1x0x1x1y0y1y", "same"],
    ["@@1x0x1x1y1y1y", "different"],
    ["@@1x0x1y", "different"],
    ["@@1x0y", "different"],
    ["@@1_0_", "same"],
  ])("cpe on %s ends in %s", (input, state) => {
    expect(finish("b | | R | cpe(different, same, x, y)\n", input).state).toBe(state);
  });

  it("q(ℭ, α) finds the last α", () => {
    const run = finish("b | | R | q(found, x)\n", "@@1x0_1x0_");
    expect(run.state).toBe("found");
    expect(run.head).toBe(7);
  });

  it("pe2 prints two symbols at the end", () => {
    expect(finish("b | | R | pe2(done, 0, 1)\n", "@@1").contents()).toBe("əə1_0_1");
  });

  it("binds an unbound Greek letter to the scanned symbol (c₁)", () => {
    const m = machine("b | | R | c(done, done, x)\n", "@@1x0");
    const c1 = m.rules.filter((r) => r.state === "c1(done)");
    expect(c1.map((r) => r.cond)).toEqual(
      expect.arrayContaining([
        { kind: "symbols", symbols: ["0"] },
        { kind: "symbols", symbols: ["1"] },
      ]),
    );
  });
});

describe("m-function tables", () => {
  it("leaves ordinary tables alone", () => {
    const m = load("turing-second");
    expect(m.labels).toBeUndefined();
    expect(m.skeleton).toBeUndefined();
  });

  it("works without the library", () => {
    const m = parseTuring("b | | | go(c)\ngo(C) | | P1, R | C\nc | | P0, R | b\n");
    expect(runOf(m, 6).contents()).toBe("1010");
    expect(m.labels?.["go(c)"]).toBe("𝔤𝔬(𝔠)");
  });

  it("lets a table replace a library definition", () => {
    const m = machine("b | | | l(done)\nl(C) | | P1 | C\n");
    expect(runOf(m).contents()).toBe("1");
    expect(m.skeleton?.filter((r) => r.origin === "library")).toEqual([]);
  });

  it("starts where start: says", () => {
    const m = parseTuring("start: go(stop)\ngo(C) | | P1 | C\n");
    expect(m.startState).toBe("go(stop)");
    expect(runOf(m).contents()).toBe("1");
  });

  it("accepts ASCII Greek letters", () => {
    const m = parseTuring("b | | | put(done, 1)\nput(C, alpha) | | Palpha | C\n");
    expect(runOf(m).contents()).toBe("1");
  });

  it.each([
    ["go(C) | | P1 | C\n", 1, "start:"],
    ["b | | | nope(done)\n", 1, "no m-function nope with 1"],
    ["b | | | put(done, c(x))\nput(C, α) | | Pα | C\n", 1, "where a symbol is expected"],
    ["b | | | go(x)\ngo(C) | | Pβ | C\n", 2, "β has no value"],
    ["b | | | go(done)\ngo(C, C) | | | C\n", 2, "repeats a variable"],
    ["use: lambda\nb | | | b\n", 1, "use:"],
  ])("explains %j", (src, line, message) => {
    const e = errorOf(src);
    expect(e?.message).toContain(message);
    expect(e?.line).toBe(line);
  });

  it("stops substitution that would go on forever", () => {
    expect(errorOf("b | | | g(b)\ng(C) | | R | g(g(C))\n")?.message).toContain(`more than ${MAX_INSTANCES}`);
  });

  it("shows the table as written, then the library rows it uses", () => {
    const m = load("turing-copy");
    const rows = turingRows(m);
    expect(rows[0]).toMatchObject({ state: "𝔟", next: "𝔠𝔢(𝔡𝔬𝔫𝔢, x)", library: false });
    expect(rows.filter((r) => r.library).map((r) => r.state)).toContain("𝔠𝔢(𝔅, α)");
    expect(rows.find((r) => r.state === "𝔭𝔢₁(ℭ, β)")?.operations).toBe("R, R");
    // Each expanded rule is covered by exactly one row as written.
    for (const rule of m.rules) expect(rows.filter((r) => r.covers(rule))).toHaveLength(1);
  });

  it("labels expanded m-configurations", () => {
    const m = load("turing-copy");
    expect(stateLabel(m, "ce(done,x)")).toBe("𝔠𝔢(𝔡𝔬𝔫𝔢, x)");
    expect(stateLabel(m, "e1(ce(done,x),done,x)")).toBe("𝔢₁(𝔠𝔢(𝔡𝔬𝔫𝔢, x), 𝔡𝔬𝔫𝔢, x)");
    expect(stateLabel(m, "ce(done,x).1")).toBe("𝔠𝔢(𝔡𝔬𝔫𝔢, x).1");
    expect(stateLabel(m, "plain")).toBe("𝔭𝔩𝔞𝔦𝔫");
  });

  it("prints the table back as written", () => {
    const p = notation("turing").print(load("turing-copy"));
    expect(p.ok && p.text).toContain("b | | R | ce(done, x)");
  });

  it("renames expanded states when printing a table without m-functions", () => {
    const { turingSource: _, labels: __, skeleton: ___, ...plain } = load("turing-copy");
    const p = notation("turing").print(plain);
    expect(p.ok && p.text).toMatch(/^b +\| +\| R +\| m1$/m);
    expect(p.ok && p.text).not.toContain("(");
    const back = notation("turing").parse(p.ok ? p.text : "");
    expect(runOf(back.machine as never).contents()).toBe("əə1_0_1_1_0_1");
  });
});
