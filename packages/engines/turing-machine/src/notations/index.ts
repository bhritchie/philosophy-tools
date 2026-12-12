import { bbchallengeNotation, looksLikeBbchallenge } from "./bbchallenge";
import type { Notation, NotationId } from "./common";
import { descriptionNotation, looksLikeDescription } from "./description";
import { quadrupleNotation } from "./quadruples";
import { gridNotation, morphettNotation, quintupleNotation } from "./simple";
import { turingNotation } from "./turing";
import { yamlNotation } from "./yaml";

export const notations: readonly Notation[] = [
  turingNotation,
  quintupleNotation,
  quadrupleNotation,
  gridNotation,
  descriptionNotation,
  yamlNotation,
  morphettNotation,
  bbchallengeNotation,
];

export function notation(id: NotationId): Notation {
  return notations.find((n) => n.id === id) as Notation;
}

/** Guess the notation of pasted text. */
export function detectNotation(source: string): NotationId {
  if (/^\s*(table|start state|source code)\s*:/m.test(source)) return "yaml";
  if (looksLikeBbchallenge(source)) return "bbchallenge";
  if (looksLikeDescription(source)) return "description";
  const rows = source
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && !l.startsWith(";") && !/^[a-z ]+:/i.test(l));
  const piped = rows.find((l) => l.includes("|"));
  if (piped) return /^state\s*\|/i.test(piped) ? "grid" : "turing";
  const fives = rows.map((l) => l.split(/\s+/)).filter((t) => t.length === 5);
  if (fives.some((t) => /^[lr*]$/.test(t[3] as string) || t.includes("*"))) return "morphett";
  if (/^\s*;/m.test(source)) return "morphett";
  if (rows.length && rows.every((l) => l.split(/\s+/).length === 4)) return "quadruples";
  return "quintuples";
}

export type { Notation, NotationId, ParseResult, PrintResult } from "./common";
