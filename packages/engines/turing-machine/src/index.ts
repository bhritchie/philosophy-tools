/**
 * Placeholder Turing machine engine: runs a hard-coded two-state machine
 * (the 2-state, 2-symbol busy beaver) one step at a time.
 */

export type Symbol = 0 | 1;
export type Move = "L" | "R";
export type StateName = "A" | "B" | "HALT";

export interface Transition {
  write: Symbol;
  move: Move;
  next: StateName;
}

/** Transition table keyed by state, then by the symbol under the head. */
export type TransitionTable = Record<Exclude<StateName, "HALT">, Record<Symbol, Transition>>;

export interface MachineState {
  /** Sparse tape: cell index to symbol. Missing cells are blank (0). */
  tape: Readonly<Record<number, Symbol>>;
  head: number;
  state: StateName;
  steps: number;
}

export const BUSY_BEAVER_2: TransitionTable = {
  A: {
    0: { write: 1, move: "R", next: "B" },
    1: { write: 1, move: "L", next: "B" },
  },
  B: {
    0: { write: 1, move: "L", next: "A" },
    1: { write: 1, move: "R", next: "HALT" },
  },
};

export function initialState(): MachineState {
  return { tape: {}, head: 0, state: "A", steps: 0 };
}

export function readSymbol(machine: MachineState, cell = machine.head): Symbol {
  return machine.tape[cell] ?? 0;
}

export function isHalted(machine: MachineState): boolean {
  return machine.state === "HALT";
}

/** Advance one step. A halted machine is returned unchanged. */
export function step(machine: MachineState, table: TransitionTable = BUSY_BEAVER_2): MachineState {
  if (machine.state === "HALT") return machine;
  const t = table[machine.state][readSymbol(machine)];
  return {
    tape: { ...machine.tape, [machine.head]: t.write },
    head: machine.head + (t.move === "R" ? 1 : -1),
    state: t.next,
    steps: machine.steps + 1,
  };
}

/** Run until halted or until maxSteps steps have been taken. */
export function run(
  machine: MachineState,
  maxSteps = 1000,
  table: TransitionTable = BUSY_BEAVER_2,
): MachineState {
  let current = machine;
  while (!isHalted(current) && current.steps < maxSteps) {
    current = step(current, table);
  }
  return current;
}

export function countOnes(machine: MachineState): number {
  return Object.values(machine.tape).filter((s) => s === 1).length;
}
