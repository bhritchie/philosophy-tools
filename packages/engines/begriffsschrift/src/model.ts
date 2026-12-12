/**
 * Two trees: a modern formula (with ∧, ∨, ↔ and ∃) and Frege's own 1879
 * Begriffsschrift, whose only primitives are the condition stroke, the
 * negation stroke, the concavity and identity of content.
 */

/**
 * A letter in a formula. `bound` marks letters bound by a quantifier or
 * concavity (shown in Gothic). `greek` is set for a letter bound by a
 * value-range, and holds the Greek vowel Frege uses for it (ε, α, …).
 */
export interface Letter {
  name: string;
  bound: boolean;
  greek?: string;
}

/** Which of Frege's books the notation follows. */
export type Profile = "1879" | "1893";

/** A modern term: a name, or an extension {x : φ} (Frege's value-range). */
export type ModernTerm = string | { k: "ext"; v: string; f: Modern; column: number };

/** Modern first- and second-order formulas. */
export type Modern =
  | { k: "atom"; pred: string; args: string[] }
  | { k: "eq"; l: ModernTerm; r: ModernTerm }
  | { k: "not"; f: Modern }
  | { k: "and" | "or" | "imp" | "iff" | "same"; l: Modern; r: Modern }
  | { k: "all" | "some"; v: string; f: Modern };

/**
 * A modern formula read off a Frege tree. `ref` is the id of the Frege node it
 * came from, so the reading and the diagram can highlight each other.
 */
export type ReadingTerm = Letter | { k: "ext"; ref: string; v: string; f: Reading };

export type Reading = { ref: string } & (
  | { k: "atom"; pred: Letter; args: Letter[] }
  | { k: "eq"; l: ReadingTerm; r: ReadingTerm }
  | { k: "not"; f: Reading }
  | { k: "and" | "or" | "imp" | "iff" | "same"; l: Reading; r: Reading }
  | { k: "all" | "some"; v: string; f: Reading }
);

/**
 * Frege's 1879 content. Every node has an id: a dotted path from the root
 * ("0", "0.0", "0.1", …) that is stable for a given tree.
 *
 * - cond: `sup` is the supercomponent (drawn above, the consequent) and `sub`
 *   the subcomponent (drawn below, the antecedent).
 * - all: the concavity, binding a Gothic letter.
 * - ident: identity. In 1879 it is identity of content, written (c ≡ d); in
 *   1893 it is =, and may stand between value-ranges or between sentences
 *   (names of truth-values), which is how Grundgesetze says "if and only if".
 */
export type Frege = { id: string } & (
  | { k: "atom"; pred: Letter; args: Letter[] }
  | { k: "ident"; sign: "≡" | "="; l: Term; r: Term }
  | { k: "not"; body: Frege }
  | { k: "cond"; sup: Frege; sub: Frege }
  | { k: "all"; v: string; body: Frege }
);

/**
 * A term in an identity: a letter, a value-range ἐΦ(ε) whose body is the
 * function's content, or a sentence used as the name of its truth-value.
 * Bodies are Frege nodes with their own ids (`<ident id>.0` on the left,
 * `<ident id>.1` on the right).
 */
export type Term = { k: "letter"; letter: Letter } | { k: "vr"; v: string; vowel: string; body: Frege } | { k: "truth"; body: Frege };

/** A whole Begriffsschrift formula: a content, asserted with the judgement stroke or merely presented. */
export interface Judgement {
  asserted: boolean;
  content: Frege;
}

/** Children of a Frege node in drawing order (supercomponent first). */
export function children(node: Frege): Frege[] {
  switch (node.k) {
    case "not":
    case "all":
      return [node.body];
    case "cond":
      return [node.sup, node.sub];
    case "ident":
      return [node.l, node.r].flatMap((t) => (t.k === "letter" ? [] : [t.body]));
    default:
      return [];
  }
}

/** True when `id` is `ancestor` or lies inside it. */
export function within(id: string, ancestor: string): boolean {
  return id === ancestor || id.startsWith(`${ancestor}.`);
}

/** Every node in pre-order (the order the diagram is read: top to bottom, left to right). */
export function preorder(node: Frege): Frege[] {
  return [node, ...children(node).flatMap(preorder)];
}

const FRAKTUR_CAPITAL_EXCEPTIONS: Record<string, string> = {
  C: "ℭ",
  H: "ℌ",
  I: "ℑ",
  R: "ℜ",
  Z: "ℨ",
};

/** Frege's Gothic (Fraktur) form of a Latin letter; other characters are kept. */
export function gothic(name: string): string {
  return [...name]
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (ch.length !== 1) return ch;
      if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d51e + code - 97);
      if (code >= 65 && code <= 90) return FRAKTUR_CAPITAL_EXCEPTIONS[ch] ?? String.fromCodePoint(0x1d504 + code - 65);
      return ch;
    })
    .join("");
}

/** The Latin letter behind a Gothic one, for spoken readings ("Gothic a"). */
export function latinOf(ch: string): string {
  const code = ch.codePointAt(0) ?? 0;
  if (code >= 0x1d51e && code <= 0x1d537) return String.fromCharCode(97 + code - 0x1d51e);
  if (code >= 0x1d504 && code <= 0x1d51d) return String.fromCharCode(65 + code - 0x1d504);
  for (const [latin, g] of Object.entries(FRAKTUR_CAPITAL_EXCEPTIONS)) if (g === ch) return latin;
  return ch;
}

/** How a letter is displayed: Greek for a value-range's letter, Gothic when bound, as typed when free (Frege's Latin letters). */
export function display(letter: Letter): string {
  if (letter.greek) return letter.greek;
  return letter.bound ? gothic(letter.name) : letter.name;
}

/** Greek vowels for value-ranges, in the order Frege reaches for them (ἐ, ἀ, …). */
export const VOWELS = ["ε", "α", "η", "ι", "ο", "υ", "ω"] as const;

/** The vowel with a smooth breathing, as it appears in front of a value-range. */
export function breathing(vowel: string): string {
  return `${vowel}\u0313`.normalize("NFC");
}

/** Names for spoken readings. */
export const VOWEL_NAMES: Record<string, string> = {
  ε: "epsilon",
  α: "alpha",
  η: "eta",
  ι: "iota",
  ο: "omicron",
  υ: "upsilon",
  ω: "omega",
};
