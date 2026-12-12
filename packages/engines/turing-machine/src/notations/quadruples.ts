/**
 * Quadruples, as in Post (1947), Davis (1958) and Boolos and Jeffrey: each
 * instruction either writes a symbol or moves, never both.
 * `state symbol action next`, where the action is L, R or a symbol to write.
 */
import { BLANK, type Machine, type Op } from "../model";
import { toStandardForm } from "../standard-form";
import { type Notation, ParseError, type PrintResult, header, padTable, reservedSymbol, safeParse, sourceLines } from "./common";
import { HEADERS, type Settings, applyHeader, headerLines, show, sym } from "./simple";

const RESERVED = {
  L: "“L” means move left.",
  R: "“R” means move right.",
  N: "“N” means don’t move.",
  _: "“_” stands for the blank.",
  "@": "“@” stands for ə.",
};

export function parseQuadruples(source: string): Machine {
  const settings: Settings = { input: [], tape: "two-way", figureSquares: false };
  const m: Machine = { startState: "", rules: [], input: [], tape: "two-way", figureSquares: false };
  for (const { n, text } of sourceLines(source, "#")) {
    const h = header(text, HEADERS);
    if (h) {
      applyHeader(settings, h[0], h[1], n);
      continue;
    }
    const t = text.split(/\s+/);
    if (t.length !== 4) throw new ParseError("Expected four items: state symbol action next.", n);
    const [state, read, action, next] = t as [string, string, string, string];
    const a = action.toUpperCase();
    const ops: Op[] =
      a === "L" || a === "R"
        ? [{ kind: "move", dir: a }]
        : a === "N"
          ? []
          : sym(action) === BLANK
            ? [{ kind: "erase" }]
            : [{ kind: "print", symbol: sym(action) }];
    m.rules.push({ state, cond: { kind: "symbols", symbols: [sym(read)] }, ops, next, line: n });
  }
  if (!m.rules.length) throw new ParseError("No rules yet.");
  return {
    ...m,
    startState: settings.start ?? (m.rules[0]?.state as string),
    input: settings.input,
    tape: settings.tape,
    figureSquares: settings.figureSquares,
  };
}

/** Each line of the standard form becomes one quadruple, or two through a new state when it both writes and moves. */
export function printQuadruples(m: Machine): PrintResult {
  const sf = toStandardForm(m);
  const problem = reservedSymbol(sf.symbols, RESERVED);
  if (problem) return { ok: false, reason: problem };
  for (const s of sf.states) if (/\s/.test(s)) return { ok: false, reason: `The state name “${s}” contains a space.` };
  const taken = new Set(sf.states);
  const mids = new Map<string, string>();
  const rows: string[][] = [];
  const later: string[][] = [];
  for (const l of sf.lines) {
    const writes = l.write !== l.read;
    if (!writes) rows.push([l.state, show(l.read), l.move === "N" ? show(l.read) : l.move, l.next]);
    else if (l.move === "N") rows.push([l.state, show(l.read), show(l.write), l.next]);
    else {
      const key = `${l.write}\u0000${l.move}\u0000${l.next}`;
      let mid = mids.get(key);
      if (!mid) {
        let i = 1;
        while (taken.has(`${l.state}.${i}`)) i++;
        mid = `${l.state}.${i}`;
        taken.add(mid);
        mids.set(key, mid);
        later.push([mid, show(l.write), l.move, l.next]);
      }
      rows.push([l.state, show(l.read), show(l.write), mid]);
    }
  }
  const head = headerLines(m, rows[0]?.[0]);
  const body = padTable([...rows, ...later], " ");
  return { ok: true, text: [...head, ...(head.length ? [""] : []), body].join("\n") + "\n" };
}

export const quadrupleNotation: Notation = {
  id: "quadruples",
  label: "Quadruples",
  parse: (s) => safeParse(() => parseQuadruples(s)),
  print: printQuadruples,
};
