/**
 * Truth values: sentence letters, valuations, evaluation, tables and what they
 * show about formulas, sets of formulas and arguments.
 */
import { type Formula, isBinary } from "./syntax";
import type { Item } from "./problem";

/** Row order: "true-first" starts with every letter true (the usual textbook order). */
export type RowOrder = "true-first" | "false-first";

/** At most this many sentence letters for any computation (65,536 rows). */
export const MAX_LETTERS = 16;

function letterKey(name: string): [string, number, string, number, number] {
  const m = /^([A-Za-z])(\d*)(′*)$/u.exec(name);
  if (!m) return [name.toLowerCase(), 0, name, 0, 0];
  const letter = m[1] as string;
  return [letter.toLowerCase(), letter === letter.toLowerCase() ? 0 : 1, letter, m[2] ? Number(m[2]) + 1 : 0, (m[3] ?? "").length];
}

/** Compare sentence letters: alphabetically, lower case before capital, then by number, then by primes. */
export function compareLetters(a: string, b: string): number {
  const ka = letterKey(a);
  const kb = letterKey(b);
  for (let i = 0; i < ka.length; i++) {
    const x = ka[i] as string | number;
    const y = kb[i] as string | number;
    if (x < y) return -1;
    if (x > y) return 1;
  }
  return 0;
}

/** The sentence letters of some formulas, sorted. */
export function lettersOf(formulas: readonly Formula[]): string[] {
  const found = new Set<string>();
  const walk = (f: Formula) => {
    if (f.kind === "atom") found.add(f.name);
    else if (f.kind === "not") walk(f.operand);
    else if (isBinary(f)) {
      walk(f.left);
      walk(f.right);
    }
  };
  formulas.forEach(walk);
  return [...found].sort(compareLetters);
}

/** The value of each letter in row `row` (0-based) of a table over `count` letters. */
export function rowValues(row: number, count: number, order: RowOrder = "true-first"): boolean[] {
  const values: boolean[] = [];
  for (let j = 0; j < count; j++) {
    const bit = Math.floor(row / 2 ** (count - 1 - j)) % 2 === 1;
    values.push(order === "true-first" ? !bit : bit);
  }
  return values;
}

export function applyBinary(kind: Exclude<Formula["kind"], "atom" | "const" | "not">, a: boolean, b: boolean): boolean {
  switch (kind) {
    case "and":
      return a && b;
    case "or":
      return a || b;
    case "implies":
      return !a || b;
    case "iff":
      return a === b;
    case "xor":
      return a !== b;
    case "nand":
      return !(a && b);
    case "nor":
      return !(a || b);
  }
}

/** Evaluate a formula; a letter missing from the valuation is an error. */
export function evaluate(f: Formula, valuation: Readonly<Record<string, boolean>>): boolean {
  switch (f.kind) {
    case "atom": {
      const v = valuation[f.name];
      if (v === undefined) throw new Error(`No value for ${f.name}`);
      return v;
    }
    case "const":
      return f.value;
    case "not":
      return !evaluate(f.operand, valuation);
    default:
      return applyBinary(f.kind, evaluate(f.left, valuation), evaluate(f.right, valuation));
  }
}

/** Compile a formula into a function of the letters' values, given in the order of `letters`. */
export function compile(f: Formula, letters: readonly string[]): (values: readonly boolean[]) => boolean {
  switch (f.kind) {
    case "atom": {
      const i = letters.indexOf(f.name);
      if (i < 0) throw new Error(`No value for ${f.name}`);
      return (v) => v[i] as boolean;
    }
    case "const": {
      const value = f.value;
      return () => value;
    }
    case "not": {
      const inner = compile(f.operand, letters);
      return (v) => !inner(v);
    }
    default: {
      const l = compile(f.left, letters);
      const r = compile(f.right, letters);
      const kind = f.kind;
      return (v) => applyBinary(kind, l(v), r(v));
    }
  }
}

/** The value of every node of a formula under a valuation, keyed by the node itself. */
export function nodeValues(f: Formula, valuation: Readonly<Record<string, boolean>>): Map<Formula, boolean> {
  const out = new Map<Formula, boolean>();
  const walk = (g: Formula): boolean => {
    let v: boolean;
    if (g.kind === "atom") v = valuation[g.name] ?? false;
    else if (g.kind === "const") v = g.value;
    else if (g.kind === "not") v = !walk(g.operand);
    else v = applyBinary(g.kind, walk(g.left), walk(g.right));
    out.set(g, v);
    return v;
  };
  walk(f);
  return out;
}

/** The subformulas of a formula, inside first, each once (compared structurally by `key`). */
export function subformulas(f: Formula, key: (g: Formula) => string): Formula[] {
  const seen = new Set<string>();
  const out: Formula[] = [];
  const walk = (g: Formula) => {
    if (g.kind === "not") walk(g.operand);
    else if (isBinary(g)) {
      walk(g.left);
      walk(g.right);
    }
    const k = key(g);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(g);
    }
  };
  walk(f);
  return out;
}

export type Status = "tautology" | "contradiction" | "contingent";

export interface FormulaVerdict {
  status: Status;
  /** How many rows make it true. */
  trueRows: number;
}

export interface Analysis {
  letters: string[];
  rows: number;
  /** One column per item: the formula's value in each row. */
  columns: Uint8Array[];
  verdicts: FormulaVerdict[];
  /** Rows (0-based) where every item is true. */
  allTrueRows: number[];
  /** Groups of item indices with the same column (only groups of two or more). */
  equivalent: number[][];
  /** Pairs of items that can’t both be true. */
  contradictory: [number, number][];
  argument?: {
    valid: boolean;
    /** Rows (0-based) where every premise is true and the conclusion false. */
    counterexamples: number[];
  };
}

export type AnalysisResult = { ok: true; analysis: Analysis } | { ok: false; reason: string; letters: string[] };

export function analyse(items: readonly Item[], order: RowOrder = "true-first"): AnalysisResult {
  const letters = lettersOf(items.map((i) => i.formula));
  if (letters.length > MAX_LETTERS) {
    return {
      ok: false,
      letters,
      reason: `${letters.length} sentence letters would need ${(2 ** letters.length).toLocaleString("en")} rows; the limit is ${MAX_LETTERS} letters.`,
    };
  }
  const rows = 2 ** letters.length;
  const fns = items.map((i) => compile(i.formula, letters));
  const columns = items.map(() => new Uint8Array(rows));
  for (let r = 0; r < rows; r++) {
    const values = rowValues(r, letters.length, order);
    fns.forEach((fn, i) => {
      (columns[i] as Uint8Array)[r] = fn(values) ? 1 : 0;
    });
  }
  const verdicts = columns.map((c): FormulaVerdict => {
    let trueRows = 0;
    for (const v of c) trueRows += v;
    return { status: trueRows === rows ? "tautology" : trueRows === 0 ? "contradiction" : "contingent", trueRows };
  });
  const allTrueRows: number[] = [];
  for (let r = 0; r < rows; r++) if (columns.every((c) => c[r] === 1)) allTrueRows.push(r);

  const equivalent: number[][] = [];
  const grouped = new Set<number>();
  columns.forEach((c, i) => {
    if (grouped.has(i)) return;
    const group = [i];
    for (let j = i + 1; j < columns.length; j++) {
      if (!grouped.has(j) && sameColumn(c, columns[j] as Uint8Array)) group.push(j);
    }
    if (group.length > 1) {
      group.forEach((g) => grouped.add(g));
      equivalent.push(group);
    }
  });

  const contradictory: [number, number][] = [];
  for (let i = 0; i < columns.length; i++) {
    for (let j = i + 1; j < columns.length; j++) {
      const a = columns[i] as Uint8Array;
      const b = columns[j] as Uint8Array;
      let both = false;
      for (let r = 0; r < rows && !both; r++) both = a[r] === 1 && b[r] === 1;
      if (!both) contradictory.push([i, j]);
    }
  }

  const analysis: Analysis = { letters, rows, columns, verdicts, allTrueRows, equivalent, contradictory };
  const conclusion = items.findIndex((i) => i.role === "conclusion");
  if (conclusion >= 0) {
    const premises = items.map((it, i) => (it.role === "premise" ? i : -1)).filter((i) => i >= 0);
    const counterexamples: number[] = [];
    const c = columns[conclusion] as Uint8Array;
    for (let r = 0; r < rows; r++) {
      if (c[r] === 0 && premises.every((p) => (columns[p] as Uint8Array)[r] === 1)) counterexamples.push(r);
    }
    analysis.argument = { valid: counterexamples.length === 0, counterexamples };
  }
  return { ok: true, analysis };
}

function sameColumn(a: Uint8Array, b: Uint8Array): boolean {
  for (let r = 0; r < a.length; r++) if (a[r] !== b[r]) return false;
  return true;
}
