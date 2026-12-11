import { BLANK, findRule, type Machine, type Op, type Rule } from "./model";

export type RunStatus =
  | { kind: "running" }
  | { kind: "halted"; reason: string }
  | { kind: "error"; message: string };

/** What the most recent step did. */
export interface LastStep {
  rule: Rule;
  /** The m-configuration the step started in. */
  from: string;
  /** The symbol scanned when the step started. */
  scanned: string;
  /** Squares the step printed on or erased. */
  written: number[];
}

interface UndoEntry {
  state: string;
  head: number;
  writes: [number, string][];
  status: RunStatus;
  last: LastStep | undefined;
  min: number;
  max: number;
  scanned: string;
}

interface Pending {
  rule: Rule;
  /** Operations of `rule` already performed. */
  done: number;
  entry: UndoEntry;
}

export const DEFAULT_STEP_LIMIT = 100_000;
const MAX_UNDO = 100_000;

/**
 * A machine in motion. Mutable for speed; every step is recorded so that
 * `back()` restores the previous configuration exactly.
 */
export class Run {
  readonly machine: Machine;
  state: string;
  head = 0;
  steps = 0;
  status: RunStatus = { kind: "running" };
  /** What the most recent completed step did. */
  last: LastStep | undefined;
  /** Leftmost and rightmost squares visited or written. */
  min = 0;
  max = 0;
  private readonly tape = new Map<number, string>();
  private readonly undo: UndoEntry[] = [];
  private pending: Pending | undefined;

  constructor(machine: Machine) {
    this.machine = machine;
    this.state = machine.startState;
    machine.input.forEach((s, i) => {
      if (s !== BLANK) this.tape.set(i, s);
    });
    this.max = Math.max(0, machine.input.length - 1);
    this.checkHalt();
  }

  read(pos: number = this.head): string {
    return this.tape.get(pos) ?? BLANK;
  }

  get running(): boolean {
    return this.status.kind === "running";
  }

  get canStepBack(): boolean {
    return this.undo.length > 0 || this.pending !== undefined;
  }

  /** True between operations of a row being performed one at a time. */
  get midStep(): boolean {
    return this.pending !== undefined;
  }

  /** The symbol that was scanned when the current row began (the scanned symbol, unless mid-step). */
  get rowScanned(): string {
    return this.pending?.entry.scanned ?? this.read();
  }

  /** How many operations of the current row are done (0 unless mid-step). */
  get opsDone(): number {
    return this.pending?.done ?? 0;
  }

  /** The rule the next step applies (or is applying), if any. */
  nextRule(): Rule | undefined {
    if (this.pending) return this.pending.rule;
    return this.running ? findRule(this.machine, this.state, this.read()) : undefined;
  }

  /** The operation the next `stepOp()` performs, if any. */
  nextOp(): Op | undefined {
    const rule = this.nextRule();
    return rule?.ops[this.opsDone];
  }

  /** Perform one whole row: every operation, then the change of m-configuration. */
  step(): boolean {
    if (!this.pending && !this.stepOp()) return false;
    while (this.pending) this.stepOp();
    return true;
  }

  /**
   * Perform one operation of the current row. The step completes (state
   * changes, step count increases) after the row's last operation.
   */
  stepOp(): boolean {
    if (!this.pending) {
      const rule = this.nextRule();
      if (!rule) return false;
      this.pending = {
        rule,
        done: 0,
        entry: {
          state: this.state,
          head: this.head,
          writes: [],
          status: this.status,
          last: this.last,
          min: this.min,
          max: this.max,
          scanned: this.read(),
        },
      };
    }
    const p = this.pending;
    const op = p.rule.ops[p.done];
    if (op) {
      this.apply(op, p.entry);
      p.done++;
    }
    if (p.done >= p.rule.ops.length || this.status.kind === "error") this.finish(p);
    return true;
  }

  private apply(op: Op, entry: UndoEntry): void {
    if (op.kind === "move") {
      if (op.dir === "N") return;
      const to = this.head + (op.dir === "L" ? -1 : 1);
      if (to < 0 && this.machine.tape === "one-way") {
        this.status = { kind: "error", message: "The head moved off the left end of the tape." };
        return;
      }
      this.head = to;
      this.min = Math.min(this.min, to);
      this.max = Math.max(this.max, to);
    } else {
      const symbol = op.kind === "print" ? op.symbol : BLANK;
      entry.writes.push([this.head, this.read()]);
      if (symbol === BLANK) this.tape.delete(this.head);
      else this.tape.set(this.head, symbol);
    }
  }

  private finish(p: Pending): void {
    this.pending = undefined;
    this.state = p.rule.next;
    this.last = {
      rule: p.rule,
      from: p.entry.state,
      scanned: p.entry.scanned,
      written: [...new Set(p.entry.writes.map(([pos]) => pos))],
    };
    this.steps++;
    this.undo.push(p.entry);
    if (this.undo.length > MAX_UNDO) this.undo.shift();
    if (this.running) this.checkHalt();
  }

  /** Undo the last step; mid-step, return to the start of the current row. */
  back(): boolean {
    if (this.pending) {
      this.restore(this.pending.entry);
      this.pending = undefined;
      return true;
    }
    const entry = this.undo.pop();
    if (!entry) return false;
    this.restore(entry);
    this.steps--;
    return true;
  }

  private restore(entry: UndoEntry): void {
    for (let i = entry.writes.length - 1; i >= 0; i--) {
      const [pos, old] = entry.writes[i] as [number, string];
      if (old === BLANK) this.tape.delete(pos);
      else this.tape.set(pos, old);
    }
    this.state = entry.state;
    this.head = entry.head;
    this.status = entry.status;
    this.last = entry.last;
    this.min = entry.min;
    this.max = entry.max;
  }

  /** Steps until halt or `limit` more steps; returns the number taken. */
  runFor(limit: number = DEFAULT_STEP_LIMIT): number {
    let n = 0;
    while (n < limit && this.step()) n++;
    return n;
  }

  /** Non-blank symbols on the tape. */
  count(symbol?: string): number {
    let n = 0;
    for (const s of this.tape.values()) if (symbol === undefined || s === symbol) n++;
    return n;
  }

  /** Tape contents from `from` to `to` inclusive. */
  slice(from: number, to: number): string[] {
    const out: string[] = [];
    for (let i = from; i <= to; i++) out.push(this.read(i));
    return out;
  }

  /** Used squares, trimmed of blanks at both ends, as a string (blank as `_`). */
  contents(): string {
    const keys = [...this.tape.keys()];
    if (!keys.length) return "";
    const lo = Math.min(...keys);
    const hi = Math.max(...keys);
    return this.slice(lo, hi)
      .map((s) => (s === BLANK ? "_" : s))
      .join("");
  }

  /**
   * Turing's computed sequence: the figures 0 and 1 on the F-squares (even
   * squares from 0), up to the first blank F-square.
   */
  sequence(): string {
    let out = "";
    for (let i = 0; i <= this.max; i += 2) {
      const s = this.read(i);
      if (s === BLANK) break;
      if (s === "0" || s === "1") out += s;
    }
    return out;
  }

  /**
   * Turing's complete configuration: the tape with the m-configuration written
   * immediately before the scanned square.
   */
  completeConfiguration(): { before: string[]; state: string; after: string[] } {
    const keys = [...this.tape.keys(), this.head];
    const lo = this.machine.tape === "one-way" ? 0 : Math.min(...keys);
    const hi = Math.max(...keys);
    return {
      before: this.slice(lo, this.head - 1),
      state: this.state,
      after: this.slice(this.head, hi),
    };
  }

  private checkHalt(): void {
    if (!findRule(this.machine, this.state, this.read())) {
      const sym = this.read();
      this.status = {
        kind: "halted",
        reason: `No rule for state ${this.state} scanning ${sym === BLANK ? "a blank" : sym}.`,
      };
    }
  }
}
