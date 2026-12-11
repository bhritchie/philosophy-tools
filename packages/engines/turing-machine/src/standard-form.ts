import { BLANK, alphabetOf, findRule, statesOf, type Machine, type Op, type Rule } from "./model";

export type Move = "L" | "R" | "N";

/** One line of Turing's standard form: in `state` scanning `read`, print `write`, move, go to `next`. */
export interface StandardLine {
  state: string;
  read: string;
  write: string;
  move: Move;
  next: string;
}

export interface StandardForm {
  lines: StandardLine[];
  /** States in numbering order: states[0] is q1. */
  states: string[];
  /** Symbols in numbering order: symbols[0] is S0, the blank. */
  symbols: string[];
  /** The machine in standard form, with readable state names. */
  machine: Machine;
}

interface Pair {
  write?: string;
  move?: Move;
}

/** Group a rule's operations into print-then-move pairs (Turing §5). */
function pairs(ops: Op[]): Pair[] {
  const out: Pair[] = [];
  let cur: Pair = {};
  for (const op of ops) {
    if (op.kind === "move") {
      if (cur.move !== undefined) {
        out.push(cur);
        cur = {};
      }
      cur.move = op.dir;
    } else {
      if (cur.write !== undefined || cur.move !== undefined) {
        out.push(cur);
        cur = {};
      }
      cur.write = op.kind === "print" ? op.symbol : BLANK;
    }
  }
  out.push(cur);
  return out;
}

function freshName(base: string, taken: Set<string>): string {
  let name = base;
  while (taken.has(name)) name += "′";
  taken.add(name);
  return name;
}

/**
 * Reduce a machine to Turing's standard form: every line prints exactly one
 * symbol and makes one move (L, R or N). Compound operations become chains
 * through new m-configurations named `<state>.1`, `<state>.2`, ….
 */
export function toStandardForm(m: Machine): StandardForm {
  const alphabet = alphabetOf(m);
  const original = statesOf(m);
  const taken = new Set(original);
  const lines: StandardLine[] = [];
  const chains = new Map<Rule, string>();

  for (const state of original) {
    const counter = { n: 0 };
    const pending: StandardLine[] = [];
    for (const sym of alphabet) {
      const rule = findRule(m, state, sym);
      if (!rule) continue;
      const ps = pairs(rule.ops);
      const first = ps[0] as Pair;
      let target = rule.next;
      if (ps.length > 1) {
        let entry = chains.get(rule);
        if (!entry) {
          // Build the chain once per rule: names for pairs 2..n.
          const names = ps.slice(1).map(() => freshName(`${state}.${++counter.n}`, taken));
          names.forEach((name, i) => {
            const p = ps[i + 1] as Pair;
            const next = i + 1 < names.length ? (names[i + 1] as string) : rule.next;
            for (const x of alphabet) {
              pending.push({ state: name, read: x, write: p.write ?? x, move: p.move ?? "N", next });
            }
          });
          entry = names[0] as string;
          chains.set(rule, entry);
        }
        target = entry;
      }
      lines.push({ state, read: sym, write: first.write ?? sym, move: first.move ?? "N", next: target });
    }
    lines.push(...pending);
  }

  const states: string[] = [m.startState];
  for (const l of lines) {
    if (!states.includes(l.state)) states.push(l.state);
    if (!states.includes(l.next)) states.push(l.next);
  }
  for (const s of original) if (!states.includes(s)) states.push(s);

  const machine = machineFromLines(lines, { ...m, extraStates: original });

  return { lines, states, symbols: alphabet, machine };
}

/** Standard description, e.g. `DADDCRDAA;` for `q1 S0 S1 R q2`. */
export function standardDescription(sf: StandardForm): string {
  const q = (s: string) => "D" + "A".repeat(sf.states.indexOf(s) + 1);
  const S = (s: string) => "D" + "C".repeat(sf.symbols.indexOf(s));
  return sf.lines.map((l) => `${q(l.state)}${S(l.read)}${S(l.write)}${l.move}${q(l.next)};`).join("");
}

const DN_DIGITS: Record<string, string> = { A: "1", C: "2", D: "3", L: "4", R: "5", N: "6", ";": "7" };

/** Description number: A=1, C=2, D=3, L=4, R=5, N=6, ;=7. */
export function descriptionNumber(sd: string): string {
  return [...sd].map((c) => DN_DIGITS[c] ?? "").join("");
}

/** Line label as Turing writes it, e.g. `q1 S0 S1 R q2`. */
export function numberedLine(sf: StandardForm, l: StandardLine): string {
  return `q${sf.states.indexOf(l.state) + 1} S${sf.symbols.indexOf(l.read)} S${sf.symbols.indexOf(l.write)} ${l.move} q${sf.states.indexOf(l.next) + 1}`;
}

/**
 * Replace stationary (N) moves with a right-then-left pair through a new
 * state, for formats that require every step to move.
 */
export function withoutStationaryMoves(sf: StandardForm): StandardLine[] {
  const taken = new Set(sf.states);
  const out: StandardLine[] = [];
  const back = new Map<string, string>();
  for (const l of sf.lines) {
    if (l.move !== "N") {
      out.push(l);
      continue;
    }
    let aux = back.get(l.next);
    if (!aux) {
      aux = freshName(`${l.next}.back`, taken);
      back.set(l.next, aux);
    }
    out.push({ ...l, move: "R", next: aux });
  }
  for (const [next, aux] of back) {
    for (const x of sf.symbols) out.push({ state: aux, read: x, write: x, move: "L", next });
  }
  return out;
}

/** Build a machine from simple lines (one symbol, one write, one move). */
export function machineFromLines(lines: StandardLine[], base: Omit<Machine, "rules">): Machine {
  return {
    ...base,
    rules: lines.map((l) => ({
      state: l.state,
      cond: { kind: "symbols", symbols: [l.read] },
      ops: [
        l.write === BLANK ? ({ kind: "erase" } as const) : ({ kind: "print", symbol: l.write } as const),
        { kind: "move", dir: l.move } as const,
      ],
      next: l.next,
    })),
  };
}
