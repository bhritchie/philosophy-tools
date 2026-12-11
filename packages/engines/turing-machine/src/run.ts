import { BLANK, findRule, type Machine, type Rule } from "./model";

export type RunStatus =
  | { kind: "running" }
  | { kind: "halted"; reason: string }
  | { kind: "error"; message: string };

interface UndoEntry {
  state: string;
  head: number;
  writes: [number, string][];
  status: RunStatus;
  lastRule: Rule | undefined;
  min: number;
  max: number;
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
  /** The rule applied by the most recent step. */
  lastRule: Rule | undefined;
  /** Leftmost and rightmost squares visited or written. */
  min = 0;
  max = 0;
  private readonly tape = new Map<number, string>();
  private readonly undo: UndoEntry[] = [];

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
    return this.undo.length > 0;
  }

  /** The rule the next step will apply, if any. */
  nextRule(): Rule | undefined {
    return this.running ? findRule(this.machine, this.state, this.read()) : undefined;
  }

  step(): boolean {
    const rule = this.nextRule();
    if (!rule) return false;
    const entry: UndoEntry = {
      state: this.state,
      head: this.head,
      writes: [],
      status: this.status,
      lastRule: this.lastRule,
      min: this.min,
      max: this.max,
    };
    for (const op of rule.ops) {
      if (op.kind === "move") {
        if (op.dir === "N") continue;
        const to = this.head + (op.dir === "L" ? -1 : 1);
        if (to < 0 && this.machine.tape === "one-way") {
          this.status = { kind: "error", message: "The head moved off the left end of the tape." };
          break;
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
    this.state = rule.next;
    this.lastRule = rule;
    this.steps++;
    this.undo.push(entry);
    if (this.undo.length > MAX_UNDO) this.undo.shift();
    if (this.running) this.checkHalt();
    return true;
  }

  back(): boolean {
    const entry = this.undo.pop();
    if (!entry) return false;
    for (let i = entry.writes.length - 1; i >= 0; i--) {
      const [pos, old] = entry.writes[i] as [number, string];
      if (old === BLANK) this.tape.delete(pos);
      else this.tape.set(pos, old);
    }
    this.state = entry.state;
    this.head = entry.head;
    this.status = entry.status;
    this.lastRule = entry.lastRule;
    this.min = entry.min;
    this.max = entry.max;
    this.steps--;
    return true;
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
