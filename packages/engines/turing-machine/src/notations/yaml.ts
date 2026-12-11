/**
 * turingmachine.io's YAML format, also used by the Open Logic Project simulator.
 *
 *   input: '1011'
 *   blank: ' '
 *   start state: right
 *   table:
 *     right:
 *       [1,0]: R
 *       ' '  : {L: carry}
 *     carry:
 *       1      : {write: 0, L}
 *       [0,' ']: {write: 1, L: done}
 *     done:
 */
import { LineCounter, type Node, isMap, isScalar, isSeq, parseDocument } from "yaml";
import { BLANK, type Machine, type Op, type Rule } from "../model";
import { toStandardForm, withoutStationaryMoves } from "../standard-form";
import { type Notation, ParseError, type PrintResult, safeParse } from "./common";

function scalarString(node: unknown, what: string, line: number | undefined): string {
  if (!isScalar(node) || node.value === null || typeof node.value === "object") {
    throw new ParseError(`${what} should be a single value.`, line);
  }
  return String(node.value);
}

/**
 * The yaml package rejects a flow-sequence key (`[0, 1]: R`) that follows
 * another entry of a nested map, which turingmachine.io files use often.
 * Rewrite such lines as explicit keys (`? [0, 1]` then `: R`), keeping a map
 * from new line numbers to the original ones.
 */
function explicitSequenceKeys(source: string): { text: string; lines: number[] } {
  const out: string[] = [];
  const lines: number[] = [];
  source.split(/\r?\n/).forEach((line, i) => {
    const m = /^(\s*)(\[[^\]]*\])\s*:(.*)$/.exec(line);
    if (m) {
      out.push(`${m[1]}? ${m[2]}`, `${m[1]}:${m[3]}`);
      lines.push(i + 1, i + 1);
    } else {
      out.push(line);
      lines.push(i + 1);
    }
  });
  return { text: out.join("\n"), lines };
}

export function parseYaml(source: string): Machine {
  const counter = new LineCounter();
  const { text, lines } = explicitSequenceKeys(source);
  const doc = parseDocument(text, { lineCounter: counter, uniqueKeys: false });
  const original = (line: number | undefined) => (line === undefined ? undefined : lines[line - 1]);
  const lineOf = (node: Node | null | undefined): number | undefined =>
    node?.range ? original(counter.linePos(node.range[0]).line) : undefined;
  if (doc.errors.length) {
    const e = doc.errors[0];
    throw new ParseError(e?.message.split("\n")[0] ?? "Invalid YAML.", original(e?.linePos?.[0]?.line));
  }
  // turingmachine.io's saved documents wrap the machine in `source code: |`.
  const wrapped = doc.get("source code");
  if (typeof wrapped === "string") return parseYaml(wrapped);
  if (!isMap(doc.contents)) throw new ParseError("Expected keys such as blank, start state and table.");

  const blankNode = doc.get("blank", true);
  if (blankNode === undefined) throw new ParseError("Missing “blank:”, the blank symbol (e.g. blank: ' ').");
  const blank = scalarString(blankNode, "blank", lineOf(blankNode as Node));
  if ([...blank].length !== 1) throw new ParseError("The blank must be a single character.", lineOf(blankNode as Node));
  const sym = (s: string) => (s === blank ? BLANK : s);

  const startNode = doc.get("start state", true);
  if (startNode === undefined) throw new ParseError("Missing “start state:”.");
  const startState = scalarString(startNode, "start state", lineOf(startNode as Node));

  const inputNode = doc.get("input", true);
  const input =
    inputNode === undefined ? [] : [...scalarString(inputNode, "input", lineOf(inputNode as Node))].map(sym);

  const synonyms = new Map<string, Instruction>();
  const synNode = doc.get("synonyms", true);
  if (isMap(synNode)) {
    for (const item of synNode.items) {
      const line = lineOf(item.key as Node);
      synonyms.set(scalarString(item.key, "A synonym", line), parseInstruction(item.value, new Map(), line));
    }
  }

  const table = doc.get("table", true);
  if (!isMap(table)) throw new ParseError("Missing “table:”, the transition table.");
  const rules: Rule[] = [];
  const extraStates: string[] = [];
  for (const stateItem of table.items) {
    const state = scalarString(stateItem.key, "A state name", lineOf(stateItem.key as Node));
    extraStates.push(state);
    if (stateItem.value === null || (isScalar(stateItem.value) && stateItem.value.value === null)) continue;
    if (!isMap(stateItem.value)) throw new ParseError(`State ${state} should map symbols to instructions.`, lineOf(stateItem.key as Node));
    for (const item of stateItem.value.items) {
      const line = lineOf(item.key as Node);
      const symbols = isSeq(item.key)
        ? item.key.items.map((k) => sym(scalarString(k, "A symbol", line)))
        : [sym(scalarString(item.key, "A symbol", line))];
      const { ops, next } = parseInstruction(item.value, synonyms, line);
      rules.push({
        state,
        cond: { kind: "symbols", symbols },
        ops: ops.map((op) =>
          op.kind !== "print" ? op : sym(op.symbol) === BLANK ? { kind: "erase" } : { kind: "print", symbol: op.symbol },
        ),
        next: next ?? state,
        line,
      });
    }
  }
  return { startState, rules, input, tape: "two-way", figureSquares: false, extraStates };
}

interface Instruction {
  ops: Op[];
  next?: string;
}

function isNull(node: unknown): boolean {
  return node === null || node === undefined || (isScalar(node) && node.value === null);
}

/**
 * `L`, `R`, a synonym, `{L: state}`, `{write: s, R: state}`. `N` (no move) is
 * the Open Logic Project's extension.
 */
function parseInstruction(v: unknown, synonyms: Map<string, Instruction>, line: number | undefined): Instruction {
  if (isScalar(v) && typeof v.value === "string") {
    if (v.value === "L" || v.value === "R" || v.value === "N") return { ops: [{ kind: "move", dir: v.value }] };
    const syn = synonyms.get(v.value);
    if (syn) return syn;
    throw new ParseError(`“${v.value}” is not a direction (L, R) or a synonym.`, line);
  }
  if (!isMap(v)) throw new ParseError("An instruction is L, R, {L: state}, or {write: symbol, R: state}.", line);
  const ops: Op[] = [];
  let next: string | undefined;
  let moved = false;
  for (const pair of v.items) {
    const key = scalarString(pair.key, "An instruction key", line);
    if (key === "write") {
      const w = scalarString(pair.value, "write", line);
      ops.unshift({ kind: "print", symbol: w });
    } else if (key === "L" || key === "R" || key === "N") {
      if (moved) throw new ParseError("An instruction can move only once.", line);
      moved = true;
      ops.push({ kind: "move", dir: key });
      if (!isNull(pair.value)) next = scalarString(pair.value, "The next state", line);
    } else throw new ParseError(`Unknown instruction key “${key}”. Use write, L or R.`, line);
  }
  if (!moved) throw new ParseError("Each instruction must move L or R.", line);
  return { ops, next };
}

function quoteSymbol(s: string): string {
  return `'${(s === BLANK ? " " : s).replace(/'/g, "''")}'`;
}

function quoteState(s: string): string {
  return /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(s) && !/^(true|false|null|yes|no|on|off|y|n)$/i.test(s)
    ? s
    : JSON.stringify(s);
}

export function printYaml(m: Machine): PrintResult {
  const sf = toStandardForm(m);
  const lines = withoutStationaryMoves(sf);
  for (const s of sf.symbols) {
    if (s !== BLANK && [...s].length !== 1) return { ok: false, reason: `turingmachine.io allows single-character symbols only, not “${s}”.` };
  }
  const out: string[] = [];
  const input = [...m.input];
  while (input.length && input[input.length - 1] === BLANK) input.pop();
  if (input.length) out.push(`input: ${quoteSymbol(input.map((s) => (s === BLANK ? " " : s)).join(""))}`);
  out.push("blank: ' '", `start state: ${quoteState(m.startState)}`, "table:");
  const states: string[] = [m.startState];
  for (const l of lines) for (const s of [l.state, l.next]) if (!states.includes(s)) states.push(s);
  for (const state of states) {
    const mine = lines.filter((l) => l.state === state);
    out.push(`  ${quoteState(state)}:`);
    for (const l of mine) {
      const dir = l.move as "L" | "R";
      const target = l.next === state ? dir : `${dir}: ${quoteState(l.next)}`;
      const instr =
        l.write === l.read
          ? l.next === state
            ? dir
            : `{${target}}`
          : `{write: ${quoteSymbol(l.write)}, ${target}}`;
      out.push(`    ${quoteSymbol(l.read)}: ${instr}`);
    }
  }
  return { ok: true, text: out.join("\n") + "\n" };
}

export const yamlNotation: Notation = {
  id: "yaml",
  label: "turingmachine.io YAML",
  parse: (s) => safeParse(() => parseYaml(s)),
  print: printYaml,
};
