/**
 * A list of formulas as typed into the table: one or more per line, separated
 * by commas, and optionally an argument.
 *
 * An argument is either a conclusion line that starts with ∴ (or "therefore",
 * "/∴", ":."), which must come last, or a single sequent line such as
 * "p → q, p ⊨ q" (also ⊢, |=, |-).
 */
import { type Formula, parse } from "./syntax";

export type Role = "formula" | "premise" | "conclusion";

export interface Item {
  /** The text as typed (trimmed). */
  source: string;
  formula: Formula;
  role: Role;
}

export interface ProblemError {
  /** 1-based line of the input. */
  line: number;
  /** 1-based column in that line. */
  column: number;
  message: string;
}

export type ProblemResult =
  | { ok: true; items: Item[]; argument: boolean }
  | { ok: false; errors: ProblemError[]; items: Item[] };

const CONCLUSION = /^(?:∴|\/∴|:\.|therefore\b|hence\b)\s*/iu;
const TURNSTILE = /⊨|⊢|\|=|\|-/u;

/** Split at commas outside brackets, keeping each part's starting offset. */
function splitTop(text: string, offset: number): { text: string; at: number }[] {
  const parts: { text: string; at: number }[] = [];
  const chars = Array.from(text);
  let depth = 0;
  let start = 0;
  chars.forEach((c, i) => {
    if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) depth--;
    else if (c === "," && depth <= 0) {
      parts.push({ text: chars.slice(start, i).join(""), at: offset + start });
      start = i + 1;
    }
  });
  parts.push({ text: chars.slice(start).join(""), at: offset + start });
  return parts;
}

export function parseProblem(text: string): ProblemResult {
  const items: Item[] = [];
  const errors: ProblemError[] = [];
  const lines = text.split(/\r?\n/);
  const filled = lines.map((l, i) => ({ text: l, line: i + 1 })).filter((l) => l.text.trim() !== "");
  const sequents = filled.filter((l) => TURNSTILE.test(l.text));
  let argument = false;

  const add = (part: { text: string; at: number }, line: number, role: Role) => {
    const lead = Array.from(part.text).length - Array.from(part.text.trimStart()).length;
    const source = part.text.trim();
    if (source === "") {
      errors.push({ line, column: part.at + 1, message: "A formula is missing here" });
      return;
    }
    const r = parse(source);
    if (r.ok) items.push({ source, formula: r.formula, role });
    else errors.push({ line, column: part.at + lead + r.error.column, message: r.error.message });
  };

  if (filled.length === 0) {
    return { ok: false, errors: [{ line: 1, column: 1, message: "Type a formula" }], items };
  }

  if (sequents.length > 0) {
    argument = true;
    const first = sequents[0] as { text: string; line: number };
    if (filled.length > 1) {
      const other = filled.find((l) => l !== first) as { line: number };
      errors.push({ line: other.line, column: 1, message: "Write a sequent on a line of its own" });
    }
    const m = TURNSTILE.exec(first.text) as RegExpExecArray;
    const at = Array.from(first.text.slice(0, m.index)).length;
    const left = first.text.slice(0, m.index);
    const right = first.text.slice(m.index + m[0].length);
    if (left.trim() !== "") for (const p of splitTop(left, 0)) add(p, first.line, "premise");
    const rightAt = at + Array.from(m[0]).length;
    if (TURNSTILE.test(right)) {
      errors.push({ line: first.line, column: rightAt + 1, message: "Use one turnstile only" });
    } else {
      const parts = splitTop(right, rightAt);
      if (parts.length > 1) {
        errors.push({ line: first.line, column: (parts[1] as { at: number }).at, message: "An argument has one conclusion" });
      } else add(parts[0] as { text: string; at: number }, first.line, "conclusion");
    }
  } else {
    filled.forEach((l, index) => {
      const m = CONCLUSION.exec(l.text.trimStart());
      if (m) {
        argument = true;
        if (index !== filled.length - 1) {
          errors.push({ line: l.line, column: 1, message: "The conclusion (∴) goes on the last line" });
          return;
        }
        const lead = Array.from(l.text).length - Array.from(l.text.trimStart()).length;
        const at = lead + Array.from(m[0]).length;
        const parts = splitTop(l.text.trimStart().slice(m[0].length), at);
        if (parts.length > 1) {
          errors.push({ line: l.line, column: (parts[1] as { at: number }).at, message: "An argument has one conclusion" });
        } else add(parts[0] as { text: string; at: number }, l.line, "conclusion");
      } else {
        for (const p of splitTop(l.text, 0)) add(p, l.line, "formula");
      }
    });
    if (argument) for (const item of items) if (item.role === "formula") item.role = "premise";
  }

  if (errors.length > 0) return { ok: false, errors, items };
  return { ok: true, items, argument };
}
