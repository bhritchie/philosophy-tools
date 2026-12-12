import { type Def, type Expr, type RawRow, definitions, displayExpr, expand, greekAlias, isGreek, parseExpr } from "../mfunctions";
import {
  BLANK,
  type Machine,
  type Op,
  type Rule,
  type SkeletonRow,
  type SymbolCondition,
  alphabetOf,
  statesOf,
} from "../model";
import { SKELETON_TABLES } from "../skeleton-tables";
import { fromFraktur, normaliseSymbol, toFraktur } from "../turing-script";
import { type Notation, ParseError, header, padTable, reservedSymbol, safeParse, sourceLines } from "./common";

const HEADERS = ["input", "tape", "squares", "start", "use"] as const;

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

interface Cells {
  head: string;
  cond: string;
  ops: string;
  next: string;
  line: number;
}

interface Settings {
  input: string[];
  tape: Machine["tape"];
  figureSquares: boolean;
  start?: { text: string; line: number };
  use?: "turing";
}

function readTable(source: string): { cells: Cells[]; settings: Settings } {
  const settings: Settings = { input: [], tape: "one-way", figureSquares: true };
  const cells: Cells[] = [];
  let head: string | undefined;
  for (const { n, text } of sourceLines(source, "#")) {
    if (!text.includes("|")) {
      const h = header(text, HEADERS);
      if (!h) throw new ParseError("Expected a row: m-config | symbol | operations | final m-config.", n);
      const [key, value] = h;
      if (key === "input") settings.input = parseTapeInput(value);
      else if (key === "start") settings.start = { text: value.trim(), line: n };
      else if (key === "use") {
        if (!/^turing$/i.test(value)) throw new ParseError("use: takes one library, turing (Turing’s skeleton tables).", n);
        settings.use = "turing";
      } else if (key === "tape") {
        if (value !== "one-way" && value !== "two-way") throw new ParseError("tape must be one-way or two-way.", n);
        settings.tape = value;
      } else {
        if (!/^(f\/e|plain)$/i.test(value)) throw new ParseError("squares must be F/E or plain.", n);
        settings.figureSquares = /^f\/e$/i.test(value);
      }
      continue;
    }
    const parts = text.split("|");
    if (parts.length !== 4) {
      throw new ParseError(`Expected 4 columns separated by |, found ${parts.length}.`, n);
    }
    const [c0, c1, c2, c3] = parts as [string, string, string, string];
    if (c0.trim()) head = c0.trim();
    if (!head) throw new ParseError("The first row needs an m-configuration.", n);
    cells.push({ head, cond: c1, ops: c2, next: c3.trim(), line: n });
  }
  return { cells, settings };
}

/** Does the table use m-functions: variables, arguments or symbol variables? */
function usesMFunctions(cells: Cells[], settings: Settings): boolean {
  if (settings.use) return true;
  return cells.some((c) => /[(),α-ω]/.test(c.head + c.next) || /[α-ω]/.test(c.cond + c.ops));
}

function greekSymbols(cond: SymbolCondition): SymbolCondition {
  return cond.kind === "symbols" || cond.kind === "not" ? { ...cond, symbols: cond.symbols.map(greekAlias) } : cond;
}

function rawRows(cells: Cells[], origin?: "library"): RawRow[] {
  return cells.map((c) => ({
    head: parseExpr(fromFraktur(c.head), c.line),
    cond: greekSymbols(parseCondition(c.cond, c.line)),
    ops: parseOps(c.ops, c.line).map((op) => (op.kind === "print" ? { ...op, symbol: greekAlias(op.symbol) } : op)),
    next: parseExpr(fromFraktur(c.next), c.line),
    line: c.line,
    origin,
  }));
}

let libraryRows: RawRow[] | undefined;

function library(): RawRow[] {
  libraryRows ??= rawRows(readTable(SKELETON_TABLES).cells, "library");
  return libraryRows;
}

function skeletonRows(rows: RawRow[], defs: Map<string, Def>): SkeletonRow[] {
  const out: SkeletonRow[] = [];
  let previous: RawRow | undefined;
  for (const r of rows) {
    const same = previous && previous.origin === r.origin && sameExpr(previous.head, r.head);
    out.push({
      state: same ? "" : displayExpr(r.head, defs),
      symbol: conditionText(r.cond),
      operations: opsText(r.ops),
      next: displayExpr(r.next, defs),
      line: r.line,
      origin: r.origin,
    });
    previous = r;
  }
  return out;
}

function sameExpr(a: Expr, b: Expr): boolean {
  return a.name === b.name && a.args.length === b.args.length && a.args.every((x, i) => sameExpr(x, b.args[i] as Expr));
}

function parseMFunctions(source: string, cells: Cells[], settings: Settings): Machine {
  const own = rawRows(cells);
  const rows = settings.use ? [...library(), ...own] : own;
  const defs = definitions(rows);
  const first = own[0] ?? rows[0];
  if (!first) throw new ParseError("No rules yet.");
  const start = settings.start ? parseExpr(fromFraktur(settings.start.text), settings.start.line) : first.head;
  if (!settings.start && start.args.length) {
    throw new ParseError("The first m-configuration has variables, so add a start: line naming where to begin.", first.line);
  }
  const alphabet = new Set<string>(settings.input);
  for (const r of own) {
    if (r.cond.kind === "symbols" || r.cond.kind === "not") r.cond.symbols.filter((x) => !isGreek(x)).forEach((x) => alphabet.add(x));
    for (const op of r.ops) if (op.kind === "print" && !isGreek(op.symbol)) alphabet.add(op.symbol);
  }
  const roots = own.filter((r) => !r.head.args.length).map((r) => r.head);
  const expansion = expand(defs, start, [...alphabet], roots);
  const used = rows.filter((r) => !r.origin || expansion.used.has(`${r.head.name}/${r.head.args.length}`));
  // Only show library definitions that the user's own rows don't replace.
  const shown = used.filter((r) => !r.origin || defs.get(`${r.head.name}/${r.head.args.length}`)?.origin === "library");
  return {
    startState: expansion.start,
    rules: expansion.rules,
    input: settings.input,
    tape: settings.tape,
    figureSquares: settings.figureSquares,
    labels: expansion.labels,
    skeleton: skeletonRows([...shown.filter((r) => !r.origin), ...shown.filter((r) => r.origin)], defs),
    turingSource: source,
  };
}

export function parseTuring(source: string): Machine {
  const { cells, settings } = readTable(source);
  if (!cells.length) throw new ParseError("No rules yet.");
  if (usesMFunctions(cells, settings)) return parseMFunctions(source, cells, settings);
  const rules: Rule[] = cells.map((c) => ({
    state: parseStateName(c.head, c.line),
    cond: parseCondition(c.cond, c.line),
    ops: parseOps(c.ops, c.line),
    next: parseStateName(c.next, c.line),
    line: c.line,
  }));
  return {
    startState: settings.start ? parseStateName(settings.start.text, settings.start.line) : (rules[0] as Rule).state,
    rules,
    input: settings.input,
    tape: settings.tape,
    figureSquares: settings.figureSquares,
  };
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
  /** True for rows from Turing's skeleton tables, shown after the machine's own rows. */
  library: boolean;
  /** Whether this row produced `rule` (for an m-function table, one row covers many expanded rules). */
  covers: (rule: Rule | undefined) => boolean;
}

/** Rows for display in Turing's typography (Fraktur names, ə): the table as written. */
export function turingRows(m: Machine): TuringRow[] {
  if (m.skeleton) {
    return m.skeleton.map((row) => ({
      state: row.state,
      symbol: row.symbol,
      operations: row.operations,
      next: row.next,
      library: row.origin === "library",
      covers: (r) => !!r && r.line === row.line && r.origin === row.origin,
    }));
  }
  const rows: TuringRow[] = [];
  const order: string[] = [];
  for (const r of m.rules) if (!order.includes(r.state)) order.push(r.state);
  for (const state of order) {
    m.rules
      .filter((r) => r.state === state)
      .forEach((rule, i) =>
        rows.push({
          state: i === 0 ? stateLabel(m, state) : "",
          symbol: conditionText(rule.cond),
          operations: opsText(rule.ops),
          next: stateLabel(m, rule.next),
          library: false,
          covers: (r) => r === rule,
        }),
      );
  }
  return rows;
}

/** A state's name in Turing's typography: its m-function label, or its name in Fraktur. */
export function stateLabel(m: Machine, state: string): string {
  const label = m.labels?.[state];
  if (label) return label;
  const chained = /^(.*)\.(\d+)$/.exec(state);
  const base = chained && m.labels?.[chained[1] as string];
  return base ? `${base}.${chained[2]}` : toFraktur(state);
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

/**
 * States named like m-function instances, `f(b,x)`, would be read back as
 * m-functions, so they are renamed m1, m2, … (an expanded table has no
 * variables left).
 */
function withPlainStateNames(m: Machine): Machine {
  const states = statesOf(m);
  if (!states.some((s) => /[(),]/.test(s))) return m;
  const names = new Map<string, string>();
  let i = 0;
  for (const s of states) {
    if (!/[(),]/.test(s)) continue;
    let name: string;
    do name = `m${++i}`;
    while (states.includes(name));
    names.set(s, name);
  }
  const rename = (s: string) => names.get(s) ?? s;
  return {
    ...m,
    startState: rename(m.startState),
    rules: m.rules.map((r) => ({ ...r, state: rename(r.state), next: rename(r.next) })),
    extraStates: m.extraStates?.map(rename),
  };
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
    if (m.turingSource !== undefined) return { ok: true, text: m.turingSource };
    m = withPlainStateNames(m);
    for (const s of statesOf(m)) {
      if (/[\s|]/.test(s)) return { ok: false, reason: `The state name “${s}” contains a space or “|”.` };
    }
    const problem = reservedSymbol(alphabetOf(m), TURING_RESERVED);
    return problem ? { ok: false, reason: problem } : { ok: true, text: printTuring(m) };
  },
};

