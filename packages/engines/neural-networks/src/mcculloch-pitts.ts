/**
 * McCulloch and Pitts's logical neurons (1943).
 *
 * Their assumptions, in our words: a neuron either fires or doesn't; it fires when at least a fixed number
 * of its excitatory synapses are active (its threshold); any active inhibitory synapse stops it firing
 * (absolute inhibition); every synapse delays the signal by one step; and the net never changes.
 */

/** How an input reaches a single unit. */
export type Connection = "excitatory" | "inhibitory" | "none";

/** One unit on its own: a connection for each input and a threshold. */
export interface Unit {
  connections: Connection[];
  threshold: number;
}

/** Whether a unit fires, given which of its inputs are active. */
export function fires(unit: Unit, inputs: readonly boolean[]): boolean {
  let excited = 0;
  for (let i = 0; i < unit.connections.length; i++) {
    if (!inputs[i]) continue;
    const c = unit.connections[i];
    if (c === "inhibitory") return false;
    if (c === "excitatory") excited++;
  }
  return excited >= unit.threshold;
}

/** Every assignment of n inputs, in truth-table order: all false first, the first input changing slowest. */
export function assignments(n: number): boolean[][] {
  const rows: boolean[][] = [];
  for (let r = 0; r < 2 ** n; r++) {
    rows.push(Array.from({ length: n }, (_, i) => ((r >> (n - 1 - i)) & 1) === 1));
  }
  return rows;
}

/** A unit's truth table, as its outputs in assignments() order. */
export function truthTable(unit: Unit): boolean[] {
  return assignments(unit.connections.length).map((row) => fires(unit, row));
}

/** A truth table as a bit string, such as "0001" for AND on two inputs. */
export function signature(outputs: readonly boolean[]): string {
  return outputs.map((o) => (o ? "1" : "0")).join("");
}

export interface BooleanFunction {
  /** Outputs in assignments() order, as a bit string. */
  signature: string;
  name: string;
  /** In modern notation, with A and B for the inputs. */
  formula: string;
}

/** The sixteen functions of two inputs, by their outputs for 00, 01, 10, 11. */
export const TWO_INPUT_FUNCTIONS: readonly BooleanFunction[] = [
  { signature: "0000", name: "never", formula: "⊥" },
  { signature: "0001", name: "and", formula: "A ∧ B" },
  { signature: "0010", name: "A but not B", formula: "A ∧ ¬B" },
  { signature: "0011", name: "A", formula: "A" },
  { signature: "0100", name: "B but not A", formula: "¬A ∧ B" },
  { signature: "0101", name: "B", formula: "B" },
  { signature: "0110", name: "exclusive or", formula: "A xor B" },
  { signature: "0111", name: "or", formula: "A ∨ B" },
  { signature: "1000", name: "neither", formula: "¬A ∧ ¬B" },
  { signature: "1001", name: "if and only if", formula: "A ↔ B" },
  { signature: "1010", name: "not B", formula: "¬B" },
  { signature: "1011", name: "if B then A", formula: "B → A" },
  { signature: "1100", name: "not A", formula: "¬A" },
  { signature: "1101", name: "if A then B", formula: "A → B" },
  { signature: "1110", name: "not both", formula: "¬(A ∧ B)" },
  { signature: "1111", name: "always", formula: "⊤" },
];

/** Names for some functions of one and three inputs, by signature. */
const OTHER_NAMES: Record<string, { name: string; formula: string }> = {
  "00": { name: "never", formula: "⊥" },
  "01": { name: "A", formula: "A" },
  "10": { name: "not A", formula: "¬A" },
  "11": { name: "always", formula: "⊤" },
  "00000001": { name: "all three", formula: "A ∧ B ∧ C" },
  "01111111": { name: "any of the three", formula: "A ∨ B ∨ C" },
  "00010111": { name: "at least two of three", formula: "majority(A, B, C)" },
  "10000000": { name: "none of the three", formula: "¬A ∧ ¬B ∧ ¬C" },
  "00000000": { name: "never", formula: "⊥" },
  "11111111": { name: "always", formula: "⊤" },
};

/** The name of the function a truth table computes, when it has a familiar one. */
export function nameOf(outputs: readonly boolean[]): { name: string; formula: string } | undefined {
  const s = signature(outputs);
  if (outputs.length === 4) {
    const f = TWO_INPUT_FUNCTIONS.find((g) => g.signature === s);
    return f && { name: f.name, formula: f.formula };
  }
  return OTHER_NAMES[s];
}

export interface Realisation {
  fn: BooleanFunction;
  /** The simplest unit found that computes it, if any. */
  unit?: Unit;
  /** True when the only units that compute it have threshold 0, which fire with no input at all. */
  needsThresholdZero: boolean;
}

/**
 * Which of the sixteen two-input functions one unit can compute, found by trying every way of connecting
 * A and B with thresholds 0 to 3. Thresholds above 2 never fire, so this search is complete.
 */
export function realisable(): Realisation[] {
  const kinds: Connection[] = ["none", "excitatory", "inhibitory"];
  const found = new Map<string, Unit>();
  const foundPositive = new Map<string, Unit>();
  for (let threshold = 0; threshold <= 3; threshold++) {
    for (const a of kinds) {
      for (const b of kinds) {
        const unit: Unit = { connections: [a, b], threshold };
        const s = signature(truthTable(unit));
        if (!found.has(s)) found.set(s, unit);
        if (threshold > 0 && !foundPositive.has(s)) foundPositive.set(s, unit);
      }
    }
  }
  return TWO_INPUT_FUNCTIONS.map((fn) => {
    const unit = foundPositive.get(fn.signature) ?? found.get(fn.signature);
    return { fn, unit, needsThresholdZero: unit !== undefined && !foundPositive.has(fn.signature) };
  });
}

export interface UnitPreset {
  id: string;
  title: string;
  unit: Unit;
  note: string;
}

export const UNIT_PRESETS: readonly UnitPreset[] = [
  {
    id: "and",
    title: "And",
    unit: { connections: ["excitatory", "excitatory"], threshold: 2 },
    note: "Both excitatory synapses must be active together to reach a threshold of 2.",
  },
  {
    id: "or",
    title: "Or",
    unit: { connections: ["excitatory", "excitatory"], threshold: 1 },
    note: "Either excitatory synapse alone reaches a threshold of 1.",
  },
  {
    id: "a-not-b",
    title: "A but not B",
    unit: { connections: ["excitatory", "inhibitory"], threshold: 1 },
    note: "B’s inhibitory synapse vetoes A. This is the paper’s “conjoined negation”.",
  },
  {
    id: "not",
    title: "Not",
    unit: { connections: ["inhibitory"], threshold: 0 },
    note: "With threshold 0 the unit fires on nothing, unless inhibited. The 1943 neuron needs at least one excited synapse to fire, so there you would add an input that is always active.",
  },
  {
    id: "majority",
    title: "Two of three",
    unit: { connections: ["excitatory", "excitatory", "excitatory"], threshold: 2 },
    note: "Any two of the three excitatory synapses reach the threshold. A threshold counts; it doesn’t care which.",
  },
];

// ---------------------------------------------------------------------------------------------------------
// Nets in time

/** A synapse onto a neuron: from an input fibre or another neuron, by id. */
export interface Synapse {
  from: string;
  kind: "excitatory" | "inhibitory";
}

export interface Neuron {
  id: string;
  label: string;
  threshold: number;
  synapses: Synapse[];
  /** Where the diagram draws it, in a 0–100 by 0–60 box. */
  x: number;
  y: number;
}

export interface InputFibre {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface Net {
  id: string;
  title: string;
  inputs: InputFibre[];
  neurons: Neuron[];
  /** The neurons whose firing is the net's answer, shown first in the timeline. */
  outputs: string[];
  /** What the inputs do at each step, by input id, for the preset run. Steps past the end are all quiet. */
  schedule: Record<string, boolean[]>;
  /** What each output neuron's firing at step t means, in terms of the inputs. */
  expressions: Record<string, string>;
  note: string;
}

/** Which inputs and neurons fire at one step. */
export type Activity = Record<string, boolean>;

/**
 * The next step of a net: each neuron fires at t + 1 when none of its inhibitory synapses was active at t
 * and at least `threshold` of its excitatory synapses were. Two synapses from the same source count twice.
 */
export function stepNet(net: Net, now: Activity, nextInputs: Activity): Activity {
  const next: Activity = {};
  for (const i of net.inputs) next[i.id] = nextInputs[i.id] ?? false;
  for (const n of net.neurons) {
    let excited = 0;
    let inhibited = false;
    for (const s of n.synapses) {
      if (!now[s.from]) continue;
      if (s.kind === "inhibitory") inhibited = true;
      else excited++;
    }
    next[n.id] = !inhibited && excited >= n.threshold;
  }
  return next;
}

/** The inputs at step t from a schedule. */
export function inputsAt(net: Net, schedule: Record<string, boolean[]>, t: number): Activity {
  const a: Activity = {};
  for (const i of net.inputs) a[i.id] = schedule[i.id]?.[t] ?? false;
  return a;
}

/** Runs a net from rest for `steps` steps. Entry t is the activity at time t; at t = 0 only inputs fire. */
export function runNet(net: Net, schedule: Record<string, boolean[]>, steps: number): Activity[] {
  const first: Activity = inputsAt(net, schedule, 0);
  for (const n of net.neurons) first[n.id] = false;
  const history = [first];
  for (let t = 1; t < steps; t++) {
    history.push(stepNet(net, history[t - 1] as Activity, inputsAt(net, schedule, t)));
  }
  return history;
}

/** Whether a net has a circle: a neuron that can reach itself through other neurons. */
export function hasCircle(net: Net): boolean {
  const ids = new Set(net.neurons.map((n) => n.id));
  const into = new Map(net.neurons.map((n) => [n.id, n.synapses.map((s) => s.from).filter((f) => ids.has(f))]));
  const state = new Map<string, "open" | "done">();
  function visit(id: string): boolean {
    if (state.get(id) === "open") return true;
    if (state.get(id) === "done") return false;
    state.set(id, "open");
    for (const f of into.get(id) ?? []) if (visit(f)) return true;
    state.set(id, "done");
    return false;
  }
  return net.neurons.some((n) => visit(n.id));
}

const q = (n: number) => Array.from({ length: n }, () => false);
/** A schedule row from a string such as "1100": 1 fires, anything else is quiet. */
function row(s: string): boolean[] {
  return [...s].map((c) => c === "1");
}

export const NETS: readonly Net[] = [
  {
    id: "xor",
    title: "Exclusive or, in two layers",
    inputs: [
      { id: "A", label: "A", x: 8, y: 15 },
      { id: "B", label: "B", x: 8, y: 45 },
    ],
    neurons: [
      {
        id: "p",
        label: "p",
        threshold: 1,
        synapses: [
          { from: "A", kind: "excitatory" },
          { from: "B", kind: "inhibitory" },
        ],
        x: 45,
        y: 15,
      },
      {
        id: "q",
        label: "q",
        threshold: 1,
        synapses: [
          { from: "B", kind: "excitatory" },
          { from: "A", kind: "inhibitory" },
        ],
        x: 45,
        y: 45,
      },
      {
        id: "out",
        label: "A xor B",
        threshold: 1,
        synapses: [
          { from: "p", kind: "excitatory" },
          { from: "q", kind: "excitatory" },
        ],
        x: 85,
        y: 30,
      },
    ],
    outputs: ["out"],
    schedule: { A: row("0101100"), B: row("0011100") },
    expressions: { out: "(A ∧ ¬B) ∨ (B ∧ ¬A), two steps earlier" },
    note: "No single unit computes exclusive or, but a net of three does: p fires for A without B, q for B without A, and the output for either. Each layer adds a step of delay, so the answer arrives two steps after the inputs.",
  },
  {
    id: "heat",
    title: "Heat felt from a brief cold touch",
    inputs: [
      { id: "N1", label: "heat receptor", x: 8, y: 12 },
      { id: "N2", label: "cold receptor", x: 8, y: 48 },
    ],
    neurons: [
      {
        id: "b",
        label: "b",
        threshold: 1,
        synapses: [{ from: "N2", kind: "excitatory" }],
        x: 38,
        y: 48,
      },
      {
        id: "a",
        label: "a",
        threshold: 1,
        synapses: [
          { from: "b", kind: "excitatory" },
          { from: "N2", kind: "inhibitory" },
        ],
        x: 58,
        y: 30,
      },
      {
        id: "N3",
        label: "feel heat",
        threshold: 1,
        synapses: [
          { from: "N1", kind: "excitatory" },
          { from: "a", kind: "excitatory" },
        ],
        x: 88,
        y: 12,
      },
      {
        id: "N4",
        label: "feel cold",
        threshold: 2,
        synapses: [
          { from: "b", kind: "excitatory" },
          { from: "N2", kind: "excitatory" },
        ],
        x: 88,
        y: 48,
      },
    ],
    outputs: ["N3", "N4"],
    schedule: { N1: q(12), N2: row("010000111100") },
    expressions: {
      N3: "N1(t−1) ∨ (N2(t−3) ∧ ¬N2(t−2))",
      N4: "N2(t−2) ∧ N2(t−1)",
    },
    note: "McCulloch and Pitts’s own example. Touch the skin with something cold for a moment and you feel heat; hold it there and you feel only cold. In this net the cold receptor must fire twice running before “cold” is felt, while one brief touch reaches “heat” through a short detour. What we perceive depends on the wiring between receptor and sensation, not only on the stimulus. (Their formula also gives a flash of heat when a long cold touch ends, as you can see at the end of the run.)",
  },
  {
    id: "memory",
    title: "A circle that remembers",
    inputs: [
      { id: "S", label: "set", x: 8, y: 15 },
      { id: "R", label: "reset", x: 8, y: 45 },
    ],
    neurons: [
      {
        id: "m",
        label: "m",
        threshold: 1,
        synapses: [
          { from: "S", kind: "excitatory" },
          { from: "m", kind: "excitatory" },
          { from: "R", kind: "inhibitory" },
        ],
        x: 60,
        y: 30,
      },
    ],
    outputs: ["m"],
    schedule: { S: row("0100000000"), R: row("0000001000") },
    expressions: { m: "it has been set, and not reset since" },
    note: "A neuron that excites itself keeps firing once started, until something inhibits it. McCulloch and Pitts saw that nets with circles like this can refer to events indefinitely far in the past: a kind of memory. Give such a net a tape to read and write, they said, and it computes what a Turing machine computes.",
  },
];

export function net(id: string): Net | undefined {
  return NETS.find((n) => n.id === id);
}
