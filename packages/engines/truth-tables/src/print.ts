/**
 * Printing formulas in three notations. Infix notations bracket every binary
 * subformula except the outermost, so the grouping is always visible.
 *
 * `pieces` splits the printed formula into symbols, each tied to the node it
 * stands for, so a table can write a value under each connective.
 */
import { type BinaryKind, type Formula, isBinary } from "./syntax";

export type NotationId = "modern" | "classic" | "polish";

export interface Notation {
  id: NotationId;
  label: string;
  not: string;
  binary: Record<BinaryKind, string>;
  top: string;
  bottom: string;
}

export const NOTATIONS: readonly Notation[] = [
  {
    id: "modern",
    label: "Modern (¬ ∧ ∨ → ↔)",
    not: "¬",
    binary: { and: "∧", or: "∨", implies: "→", iff: "↔", xor: "⊕", nand: "↑", nor: "↓" },
    top: "⊤",
    bottom: "⊥",
  },
  {
    id: "classic",
    label: "Classic (~ · ∨ ⊃ ≡)",
    not: "~",
    binary: { and: "·", or: "∨", implies: "⊃", iff: "≡", xor: "⊕", nand: "↑", nor: "↓" },
    top: "⊤",
    bottom: "⊥",
  },
  {
    id: "polish",
    label: "Polish (N K A C E)",
    not: "N",
    // Łukasiewicz's letters, with Bocheński's J (exclusive or), D (not both) and X (neither–nor).
    binary: { and: "K", or: "A", implies: "C", iff: "E", xor: "J", nand: "D", nor: "X" },
    top: "V",
    bottom: "O",
  },
];

export function notation(id: NotationId): Notation {
  return NOTATIONS.find((n) => n.id === id) ?? (NOTATIONS[0] as Notation);
}

export type PieceRole = "letter" | "constant" | "connective" | "bracket";

export interface Piece {
  text: string;
  role: PieceRole;
  /** The node whose value belongs under this piece (none for brackets). */
  node?: Formula;
}

const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉";

/** A sentence letter for display: digits become subscripts (p1 → p₁). */
export function displayLetter(name: string): string {
  return name.replace(/[0-9]/g, (d) => SUBSCRIPTS[Number(d)] as string);
}

export function pieces(f: Formula, id: NotationId = "modern"): Piece[] {
  const n = notation(id);
  const out: Piece[] = [];
  const walk = (g: Formula, outer: boolean) => {
    switch (g.kind) {
      case "atom":
        out.push({ text: displayLetter(g.name), role: "letter", node: g });
        return;
      case "const":
        out.push({ text: g.value ? n.top : n.bottom, role: "constant", node: g });
        return;
      case "not":
        out.push({ text: n.not, role: "connective", node: g });
        walk(g.operand, false);
        return;
      default:
        if (id === "polish") {
          out.push({ text: n.binary[g.kind], role: "connective", node: g });
          walk(g.left, false);
          walk(g.right, false);
          return;
        }
        if (!outer) out.push({ text: "(", role: "bracket" });
        walk(g.left, false);
        out.push({ text: n.binary[g.kind], role: "connective", node: g });
        walk(g.right, false);
        if (!outer) out.push({ text: ")", role: "bracket" });
    }
  };
  walk(f, true);
  return out;
}

/** The printed formula: spaces around binary connectives in infix notations, none in Polish. */
export function print(f: Formula, id: NotationId = "modern"): string {
  if (id === "polish") return pieces(f, id).map((p) => p.text).join("");
  let s = "";
  for (const p of pieces(f, id)) {
    const spaced = p.role === "connective" && p.node && isBinary(p.node);
    s += spaced ? ` ${p.text} ` : p.text;
  }
  return s;
}
