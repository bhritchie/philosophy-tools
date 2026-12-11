import { BLANK, type Machine, type Op, type Rule, type SymbolCondition, alphabetOf, statesOf } from "../model";
import { fromFraktur, normaliseSymbol, toFraktur } from "../turing-script";
import { type Notation, ParseError, header, padTable, reservedSymbol, safeParse, sourceLines } from "./common";

const HEADERS = ["input", "tape", "squares", "start"] as const;

/** Parse a tape given as characters: `_` or space for blank, `@` for ə. */
export function parseTapeInput(text: string): string[] {
  return [...text].map((c) => (c === "_" || c === " " ? BLANK : normaliseSymbol(c)));
}

export function printTapeInput(input: string[]): string {
  let end = input.length;
  while (end > 0 && input[end - 1] === BLANK) end--;
  return input
    .slice(0, end)
    .map((s) => (s === BLANK ? "_" : s))
    .join("");
}

function parseSymbol(token: string, line: number): string {
  const t = token.trim();
  if (!t) throw new ParseError("Missing symbol.", line);
  if (/^none$/i.test(t) || t === "_") return BLANK;
  if (/\s/.test(t)) throw new ParseError(`“${t}” is not a single symbol.`, line);
  return normaliseSymbol(t);
}

export function parseCondition(cell: string, line: number): SymbolCondition {
  // Turing sometimes glosses a condition in parentheses: "Any (0 or 1)".
  const text = cell.replace(/\(.*\)\s*$/, "").trim();
  if (!text) return { kind: "else" };
  if (/^any$/i.test(text)) return { kind: "any" };
  const not = /^not\s+(.+)$/i.exec(text);
  if (not) return { kind: "not", symbols: (not[1] as string).split(/\s+or\s+/i).map((s) => parseSymbol(s, line)) };
  return { kind: "symbols", symbols: text.split(/\s+or\s+/i).map((s) => parseSymbol(s, line)) };
}

export function parseOps(cell: string, line: number): Op[] {
  const ops: Op[] = [];
  for (const raw of cell.split(",")) {
    const t = raw.trim();
    if (!t) continue;
    if (t === "R" || t === "L" || t === "N") ops.push({ kind: "move", dir: t });
    else if (t === "E") ops.push({ kind: "erase" });
    else if (t.startsWith("P") && t.length > 1) {
      const sym = parseSymbol(t.slice(1), line);
      ops.push(sym === BLANK ? { kind: "erase" } : { kind: "print", symbol: sym });
    } else throw new ParseError(`Unknown operation “${t}”. Use P<symbol>, E, L, R or N.`, line);
  }
  return ops;
}

function parseStateName(cell: string, line: number): string {
  const t = fromFraktur(cell.trim());
  if (!t) throw new ParseError("Missing m-configuration.", line);
  if (/\s/.test(t)) throw new ParseError(`“${t}” is not a valid m-configuration name (no spaces).`, line);
  return t;
}

export function parseTuring(source: string): Machine {
  const rules: Rule[] = [];
  const m: Machine = { startState: "", rules, input: [], tape: "one-way", figureSquares: true };
  let start: string | undefined;
  let current: string | undefined;
  for (const { n, text } of sourceLines(source, "#")) {
    if (!text.includes("|")) {
      const h = header(text, HEADERS);
      if (!h) throw new ParseError("Expected a row: m-config | symbol | operations | final m-config.", n);
      const [key, value] = h;
      if (key === "input") m.input = parseTapeInput(value);
      else if (key === "start") start = parseStateName(value, n);
      else if (key === "tape") {
        if (value !== "one-way" && value !== "two-way") throw new ParseError("tape must be one-way or two-way.", n);
        m.tape = value;
      } else {
        if (!/^(f\/e|plain)$/i.test(value)) throw new ParseError("squares must be F/E or plain.", n);
        m.figureSquares = /^f\/e$/i.test(value);
      }
      continue;
    }
    const cells = text.split("|");
    if (cells.length !== 4) {
      throw new ParseError(`Expected 4 columns separated by |, found ${cells.length}.`, n);
    }
    const [c0, c1, c2, c3] = cells as [string, string, string, string];
    if (c0.trim()) current = parseStateName(c0, n);
    if (!current) throw new ParseError("The first row needs an m-configuration.", n);
    rules.push({
      state: current,
      cond: parseCondition(c1, n),
      ops: parseOps(c2, n),
      next: parseStateName(c3, n),
      line: n,
    });
  }
  if (!rules.length) throw new ParseError("No rules yet.");
  m.startState = start ?? (rules[0] as Rule).state;
  return m;
}

/** A condition as Turing writes it. */
export function conditionText(cond: SymbolCondition): string {
  const sym = (s: string) => (s === BLANK ? "None" : s);
  switch (cond.kind) {
    case "symbols":
      return cond.symbols.map(sym).join(" or ");
    case "any":
      return "Any";
    case "not":
      return "not " + cond.symbols.map(sym).join(" or ");
    case "else":
      return "";
  }
}

export function opsText(ops: Op[]): string {
  return ops
    .map((op) => (op.kind === "move" ? op.dir : op.kind === "erase" ? "E" : `P${op.symbol}`))
    .join(", ");
}

export interface TuringRow {
  /** Empty when continuing the previous m-configuration. */
  state: string;
  symbol: string;
  operations: string;
  next: string;
  rule: Rule;
}

/** Rows for display in Turing's typography (Fraktur names, ə). */
export function turingRows(m: Machine): TuringRow[] {
  const rows: TuringRow[] = [];
  const order: string[] = [];
  for (const r of m.rules) if (!order.includes(r.state)) order.push(r.state);
  for (const state of order) {
    m.rules
      .filter((r) => r.state === state)
      .forEach((r, i) =>
        rows.push({
          state: i === 0 ? toFraktur(state) : "",
          symbol: conditionText(r.cond),
          operations: opsText(r.ops),
          next: toFraktur(r.next),
          rule: r,
        }),
      );
  }
  return rows;
}

export function printTuring(m: Machine): string {
  const lines: string[] = [];
  const order: string[] = [];
  for (const r of m.rules) if (!order.includes(r.state)) order.push(r.state);
  if (order[0] !== m.startState) lines.push(`start: ${m.startState}`);
  const input = printTapeInput(m.input);
  if (input) lines.push(`input: ${input}`);
  if (m.tape !== "one-way") lines.push(`tape: ${m.tape}`);
  if (!m.figureSquares) lines.push("squares: plain");
  const rows: string[][] = [];
  for (const state of order) {
    m.rules
      .filter((r) => r.state === state)
      .forEach((r, i) => rows.push([i === 0 ? state : "", conditionText(r.cond), opsText(r.ops), r.next]));
  }
  const head = lines.length ? lines.join("\n") + "\n\n" : "";
  return head + padTable(rows) + "\n";
}

const TURING_RESERVED: Record<string, string> = {
  "|": "“|” separates columns.",
  ",": "“,” separates operations.",
  _: "“_” stands for the blank.",
  "@": "“@” stands for ə.",
  None: "“None” means the blank.",
  Any: "“Any” is a condition.",
  not: "“not” is a condition.",
  or: "“or” joins symbols in a condition.",
};

export const turingNotation: Notation = {
  id: "turing",
  label: "Turing’s table",
  parse: (source) => safeParse(() => parseTuring(source)),
  print: (m) => {
    for (const s of statesOf(m)) {
      if (/[\s|]/.test(s)) return { ok: false, reason: `The state name “${s}” contains a space or “|”.` };
    }
    const problem = reservedSymbol(alphabetOf(m), TURING_RESERVED);
    return problem ? { ok: false, reason: problem } : { ok: true, text: printTuring(m) };
  },
};

