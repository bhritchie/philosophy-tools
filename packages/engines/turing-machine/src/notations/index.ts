import type { Notation, NotationId } from "./common";
import { gridNotation, morphettNotation, quintupleNotation } from "./simple";
import { turingNotation } from "./turing";
import { yamlNotation } from "./yaml";

export const notations: readonly Notation[] = [
  turingNotation,
  quintupleNotation,
  gridNotation,
  yamlNotation,
  morphettNotation,
];

export function notation(id: NotationId): Notation {
  return notations.find((n) => n.id === id) as Notation;
}

/** Guess the notation of pasted text. */
export function detectNotation(source: string): NotationId {
  if (/^\s*(table|start state|source code)\s*:/m.test(source)) return "yaml";
  const rows = source
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && !l.startsWith(";"));
  const piped = rows.find((l) => l.includes("|"));
  if (piped) return /^state\s*\|/i.test(piped) ? "grid" : "turing";
  const fives = rows.map((l) => l.split(/\s+/)).filter((t) => t.length === 5);
  if (fives.some((t) => /^[lr*]$/.test(t[3] as string) || t.includes("*"))) return "morphett";
  if (/^\s*;/m.test(source)) return "morphett";
  return "quintuples";
}

export type { Notation, NotationId, ParseResult, PrintResult } from "./common";
