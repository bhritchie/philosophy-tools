/**
 * The canonical machine model. Every notation parses into this and prints from it.
 *
 * It is richer than a textbook machine so that Turing's 1936 tables fit without
 * loss: a rule matches a symbol *condition* and performs a *sequence* of
 * operations. Textbook machines are the special case of one exact symbol, one
 * print and one move.
 */

/** The blank square. Notations map it to `None`, `_` or `' '`. */
export const BLANK = " ";

export type SymbolCondition =
  /** One or more exact symbols (BLANK for Turing's `None`). */
  | { kind: "symbols"; symbols: string[] }
  /** Turing's `Any`: any symbol except the blank. */
  | { kind: "any" }
  /** Turing's `not x`: any symbol (blank included) except those listed. */
  | { kind: "not"; symbols: string[] }
  /** An empty symbol column: any symbol, blank included. */
  | { kind: "else" };

export type Op =
  | { kind: "print"; symbol: string }
  | { kind: "erase" }
  | { kind: "move"; dir: "L" | "R" | "N" };

export interface Rule {
  state: string;
  cond: SymbolCondition;
  ops: Op[];
  next: string;
  /** 1-based source line, for messages. */
  line?: number;
  /** Set when the rule was expanded from Turing's skeleton tables, so `line` is a line of that library. */
  origin?: "library";
}

/** A row of an abbreviated (m-function) table as written, in Turing's typography. */
export interface SkeletonRow {
  /** Empty when continuing the previous m-configuration. */
  state: string;
  symbol: string;
  operations: string;
  next: string;
  line: number;
  origin?: "library";
}

export type TapeModel = "one-way" | "two-way";

export interface Machine {
  startState: string;
  rules: Rule[];
  /** Initial tape contents from square 0 rightwards. BLANK for blank squares. */
  input: string[];
  tape: TapeModel;
  /** Turing's convention of figures on alternate (F) squares. */
  figureSquares: boolean;
  /**
   * Extra state names to keep in order even if no rule mentions them
   * (e.g. YAML halting states with no entries).
   */
  extraStates?: string[];
  /** Display names for states, e.g. expanded m-function instances like 𝔣(𝔢₁(𝔟, 𝔟, x), 𝔟, x). */
  labels?: Record<string, string>;
  /** The abbreviated table as written, when the machine uses m-functions. */
  skeleton?: SkeletonRow[];
  /** The Turing-notation source of an m-function machine, printed back as written. */
  turingSource?: string;
}

export function makeMachine(partial: Partial<Machine> & Pick<Machine, "startState" | "rules">): Machine {
  return {
    input: [],
    tape: "two-way",
    figureSquares: false,
    ...partial,
  };
}

/** Condition precedence: lower wins when several rules of a state match. */
export function precedence(cond: SymbolCondition): number {
  switch (cond.kind) {
    case "symbols":
      return 0;
    case "not":
      return 1;
    case "any":
      return 2;
    case "else":
      return 3;
  }
}

export function matches(cond: SymbolCondition, symbol: string): boolean {
  switch (cond.kind) {
    case "symbols":
      return cond.symbols.includes(symbol);
    case "not":
      return !cond.symbols.includes(symbol);
    case "any":
      return symbol !== BLANK;
    case "else":
      return true;
  }
}

/** States in order: start state, then order of first appearance. */
export function statesOf(m: Machine): string[] {
  const seen = new Set<string>([m.startState]);
  for (const r of m.rules) {
    seen.add(r.state);
    seen.add(r.next);
  }
  for (const s of m.extraStates ?? []) seen.add(s);
  return [...seen];
}

/**
 * The alphabet in Turing's order: blank, `0`, `1`, then other symbols in
 * order of first appearance (input, conditions, prints).
 */
export function alphabetOf(m: Machine): string[] {
  const found: string[] = [];
  const add = (s: string) => {
    if (!found.includes(s)) found.push(s);
  };
  for (const s of m.input) add(s);
  for (const r of m.rules) {
    if (r.cond.kind === "symbols" || r.cond.kind === "not") r.cond.symbols.forEach(add);
    for (const op of r.ops) if (op.kind === "print") add(op.symbol);
  }
  const head = [BLANK, "0", "1"].filter((s) => s === BLANK || found.includes(s));
  return [...head, ...found.filter((s) => !head.includes(s))];
}

/** The rule that applies in `state` scanning `symbol`, or undefined (halt). */
export function findRule(m: Machine, state: string, symbol: string): Rule | undefined {
  let best: Rule | undefined;
  for (const r of m.rules) {
    if (r.state !== state || !matches(r.cond, symbol)) continue;
    if (!best || precedence(r.cond) < precedence(best.cond)) best = r;
  }
  return best;
}

export interface Problem {
  severity: "error" | "warning";
  message: string;
  line?: number;
}

/** Ambiguities (errors) and unreachable or undefined states (warnings). */
export function checkMachine(m: Machine): Problem[] {
  const problems: Problem[] = [];
  const alphabet = alphabetOf(m);
  const states = statesOf(m);
  for (const state of states) {
    const rules = m.rules.filter((r) => r.state === state);
    for (const sym of alphabet) {
      const hits = rules.filter((r) => matches(r.cond, sym));
      if (hits.length < 2) continue;
      const top = Math.min(...hits.map((r) => precedence(r.cond)));
      const tied = hits.filter((r) => precedence(r.cond) === top);
      if (tied.length > 1) {
        problems.push({
          severity: "error",
          message: `Two rules for state ${state} match the symbol ${describeSymbol(sym)}.`,
          line: tied[1]?.line,
        });
      }
    }
  }
  const defined = new Set(m.rules.map((r) => r.state));
  const reachable = new Set<string>([m.startState]);
  const queue = [m.startState];
  while (queue.length) {
    const s = queue.shift() as string;
    for (const r of m.rules) {
      if (r.state === s && !reachable.has(r.next)) {
        reachable.add(r.next);
        queue.push(r.next);
      }
    }
  }
  for (const s of defined) {
    if (!reachable.has(s)) {
      const line = m.rules.find((r) => r.state === s)?.line;
      problems.push({ severity: "warning", message: `State ${s} is never reached.`, line });
    }
  }
  return problems;
}

export function describeSymbol(sym: string): string {
  return sym === BLANK ? "blank" : `“${sym}”`;
}
