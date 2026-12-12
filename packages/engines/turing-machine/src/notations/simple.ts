/**
 * Line-based textbook notations: quintuples, the transition grid and Morphett's
 * format. All print via Turing's standard form, so any machine can be shown.
 */
import { BLANK, type Machine, type Rule } from "../model";
import { type Move, type StandardLine, machineFromLines, toStandardForm } from "../standard-form";
import { normaliseSymbol } from "../turing-script";
import {
  type Notation,
  ParseError,
  type PrintResult,
  hasSpace,
  header,
  padTable,
  reservedSymbol,
  safeParse,
  sourceLines,
} from "./common";
import { parseTapeInput, printTapeInput } from "./turing";

export const HEADERS = ["start", "input", "tape", "squares"] as const;

export function sym(token: string): string {
  return token === "_" ? BLANK : normaliseSymbol(token);
}

export function show(s: string): string {
  return s === BLANK ? "_" : s;
}

export interface Settings {
  start?: string;
  input: string[];
  tape: Machine["tape"];
  figureSquares: boolean;
}

export function applyHeader(settings: Settings, key: string, value: string, n: number): void {
  if (key === "start") settings.start = value;
  else if (key === "input") settings.input = parseTapeInput(value);
  else if (key === "tape") {
    if (value !== "one-way" && value !== "two-way") throw new ParseError("tape must be one-way or two-way.", n);
    settings.tape = value;
  } else settings.figureSquares = /^f\/e$/i.test(value);
}

export function headerLines(m: Machine, firstState: string | undefined): string[] {
  const out: string[] = [];
  if (firstState !== m.startState) out.push(`start: ${m.startState}`);
  const input = printTapeInput(m.input);
  if (input) out.push(`input: ${input}`);
  if (m.tape === "one-way") out.push("tape: one-way");
  if (m.figureSquares) out.push("squares: F/E");
  return out;
}

function finish(lines: StandardLine[], settings: Settings, ruleLines: number[]): Machine {
  if (!lines.length) throw new ParseError("No rules yet.");
  const m = machineFromLines(lines, {
    startState: settings.start ?? (lines[0] as StandardLine).state,
    input: settings.input,
    tape: settings.tape,
    figureSquares: settings.figureSquares,
  });
  m.rules.forEach((r, i) => (r.line = ruleLines[i]));
  return m;
}

function checkPrintable(
  lines: StandardLine[],
  symbols: string[],
  reserved: Record<string, string>,
  stateChars = "",
): string | undefined {
  for (const l of lines) {
    for (const s of [l.state, l.next]) {
      if (hasSpace(s)) return `The state name “${s}” contains a space.`;
      for (const c of stateChars) if (s.includes(c)) return `The state name “${s}” contains “${c}”.`;
    }
  }
  return reservedSymbol(symbols, reserved);
}

const QUINTUPLE_RESERVED = { _: "“_” stands for the blank.", "@": "“@” stands for ə." };

// ---------------------------------------------------------------- quintuples

export function parseQuintuples(source: string): Machine {
  const settings: Settings = { input: [], tape: "two-way", figureSquares: false };
  const lines: StandardLine[] = [];
  const at: number[] = [];
  for (const { n, text } of sourceLines(source, "#")) {
    const h = header(text, HEADERS);
    if (h) {
      applyHeader(settings, h[0], h[1], n);
      continue;
    }
    const t = text.split(/\s+/);
    if (t.length !== 5) throw new ParseError("Expected five items: state symbol write move next.", n);
    const [state, read, write, move, next] = t as [string, string, string, string, string];
    const mv = move.toUpperCase();
    if (mv !== "L" && mv !== "R" && mv !== "N") throw new ParseError(`Move must be L, R or N, not “${move}”.`, n);
    lines.push({ state, read: sym(read), write: sym(write), move: mv, next });
    at.push(n);
  }
  return finish(lines, settings, at);
}

export function printQuintuples(m: Machine): PrintResult {
  const { lines, symbols } = toStandardForm(m);
  const problem = checkPrintable(lines, symbols, QUINTUPLE_RESERVED);
  if (problem) return { ok: false, reason: problem };
  const head = headerLines(m, lines[0]?.state);
  const body = padTable(
    lines.map((l) => [l.state, show(l.read), show(l.write), l.move, l.next]),
    " ",
  );
  return { ok: true, text: [...head, ...(head.length ? [""] : []), body].join("\n") + "\n" };
}

export const quintupleNotation: Notation = {
  id: "quintuples",
  label: "Quintuples",
  parse: (s) => safeParse(() => parseQuintuples(s)),
  print: printQuintuples,
};

// ---------------------------------------------------------------- grid

export function parseGrid(source: string): Machine {
  const settings: Settings = { input: [], tape: "two-way", figureSquares: false };
  let symbols: string[] | undefined;
  const lines: StandardLine[] = [];
  const at: number[] = [];
  for (const { n, text } of sourceLines(source, "#")) {
    if (!text.includes("|")) {
      const h = header(text, HEADERS);
      if (!h) throw new ParseError("Expected a header row or a grid row with | between cells.", n);
      applyHeader(settings, h[0], h[1], n);
      continue;
    }
    const cells = text.split("|").map((c) => c.trim());
    if (!symbols) {
      symbols = cells.slice(1).map((c) => {
        if (!c) throw new ParseError("Every column needs a symbol in the header row.", n);
        return sym(c);
      });
      continue;
    }
    if (cells.length !== symbols.length + 1) {
      throw new ParseError(`Expected ${symbols.length + 1} cells, found ${cells.length}.`, n);
    }
    const state = cells[0] as string;
    if (!state || hasSpace(state)) throw new ParseError("Each row starts with a state name.", n);
    cells.slice(1).forEach((cell, i) => {
      if (cell === "-" || cell === "") return;
      const match = /^(\S+?)([LRN])\s+(\S+)$/.exec(cell);
      if (!match) throw new ParseError(`Cell “${cell}” should look like 1R B (write, move, next) or -.`, n);
      lines.push({
        state,
        read: symbols?.[i] as string,
        write: sym(match[1] as string),
        move: match[2] as Move,
        next: match[3] as string,
      });
      at.push(n);
    });
  }
  return finish(lines, settings, at);
}

export function printGrid(m: Machine): PrintResult {
  const { lines, symbols } = toStandardForm(m);
  const problem = checkPrintable(lines, symbols, { ...QUINTUPLE_RESERVED, "|": "“|” separates cells." }, "|");
  if (problem) return { ok: false, reason: problem };
  const states: string[] = [];
  for (const l of lines) if (!states.includes(l.state)) states.push(l.state);
  // Start state first, so the grid's first row is the start.
  if (states.includes(m.startState)) states.splice(states.indexOf(m.startState), 1);
  states.unshift(m.startState);
  const rows = [["state", ...symbols.map(show)]];
  for (const s of states) {
    rows.push([
      s,
      ...symbols.map((x) => {
        const l = lines.find((l) => l.state === s && l.read === x);
        return l ? `${show(l.write)}${l.move} ${l.next}` : "-";
      }),
    ]);
  }
  const head = headerLines(m, m.startState);
  return { ok: true, text: [...head, ...(head.length ? [""] : []), padTable(rows)].join("\n") + "\n" };
}

export const gridNotation: Notation = {
  id: "grid",
  label: "Transition grid",
  parse: (s) => safeParse(() => parseGrid(s)),
  print: printGrid,
};

// ---------------------------------------------------------------- Morphett

/**
 * Morphett's format (morphett.info): `state symbol new-symbol direction new-state`.
 * `*` is a wildcard or "unchanged"; directions are l, r, *; `;` starts a comment.
 */
export function parseMorphett(source: string): Machine {
  const input = /^\s*;\s*input:\s*(\S*)\s*$/m.exec(source);
  interface Raw {
    state: string;
    read: string;
    write: string;
    dir: string;
    next: string;
    n: number;
  }
  const raws: Raw[] = [];
  for (const { n, text } of sourceLines(source, ";")) {
    const t = text.split(/\s+/).filter((x) => x !== "!");
    if (t.length !== 5) throw new ParseError("Expected five items: state symbol new-symbol direction new-state.", n);
    const [state, read, write, dir, next0] = t as [string, string, string, string, string];
    const next = next0.endsWith("!") && next0.length > 1 ? next0.slice(0, -1) : next0;
    if (!/^[lr*]$/i.test(dir)) throw new ParseError(`Direction must be l, r or *, not “${dir}”.`, n);
    raws.push({ state, read, write, dir: dir.toLowerCase(), next, n });
  }
  if (!raws.length) throw new ParseError("No rules yet.");
  const concrete = new Set<string>();
  for (const r of raws) {
    if (r.state !== "*") concrete.add(r.state);
    if (r.next !== "*") concrete.add(r.next);
  }
  const rules: Rule[] = [];
  const toRule = (r: Raw, state: string): Rule => {
    const ops: Rule["ops"] = [];
    if (r.write !== "*") {
      const w = r.write === "_" ? BLANK : r.write;
      ops.push(w === BLANK ? { kind: "erase" } : { kind: "print", symbol: w });
    }
    if (r.dir !== "*") ops.push({ kind: "move", dir: r.dir === "l" ? "L" : "R" });
    return {
      state,
      cond: r.read === "*" ? { kind: "else" } : { kind: "symbols", symbols: [r.read === "_" ? BLANK : r.read] },
      ops,
      next: r.next === "*" ? state : r.next,
      line: r.n,
    };
  };
  for (const r of raws) if (r.state !== "*" && !r.state.startsWith("halt")) rules.push(toRule(r, r.state));
  // State wildcards apply where no specific rule does.
  for (const r of raws.filter((r) => r.state === "*")) {
    for (const s of concrete) {
      if (s.startsWith("halt")) continue;
      const shadowed = rules.some(
        (x) =>
          x.state === s &&
          (r.read === "*" ? x.cond.kind === "else" : x.cond.kind === "symbols" && x.cond.symbols.includes(sym(r.read))),
      );
      if (!shadowed) rules.push(toRule(r, s));
    }
  }
  const start = concrete.has("0") ? "0" : (raws.find((r) => r.state !== "*")?.state ?? "0");
  return {
    startState: start,
    rules,
    input: input ? parseTapeInput(input[1] as string) : [],
    tape: "two-way",
    figureSquares: false,
  };
}

export function printMorphett(m: Machine): PrintResult {
  const { lines, states, symbols } = toStandardForm(m);
  const problem = checkPrintable(
    lines,
    symbols,
    { _: "“_” is Morphett’s blank.", "*": "“*” is Morphett’s wildcard.", ";": "“;” starts a comment." },
    ";",
  );
  if (problem) return { ok: false, reason: problem };
  // Morphett always starts in state 0.
  const rename = new Map<string, string>();
  if (m.startState !== "0") {
    rename.set(m.startState, "0");
    if (states.includes("0")) {
      let alt = "0′";
      while (states.includes(alt)) alt += "′";
      rename.set("0", alt);
    }
  }
  const name = (s: string) => rename.get(s) ?? s;
  const out: string[] = [];
  const input = printTapeInput(m.input);
  if (input) out.push(`; input: ${input}`);
  out.push(
    padTable(
      lines.map((l) => [
        name(l.state),
        show(l.read),
        show(l.write),
        l.move === "N" ? "*" : l.move.toLowerCase(),
        name(l.next),
      ]),
      " ",
    ),
  );
  return { ok: true, text: out.join("\n") + "\n" };
}

export const morphettNotation: Notation = {
  id: "morphett",
  label: "Morphett",
  parse: (s) => safeParse(() => parseMorphett(s)),
  print: printMorphett,
};
