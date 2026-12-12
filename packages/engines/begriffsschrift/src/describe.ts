/**
 * Spoken readings of Frege's diagrams, for screen readers and for the
 * structure navigation on the page. They follow Frege's structure rather than
 * modern notation: "if b, then a", "for every Gothic a, …".
 */
import { type Frege, type Judgement, type Letter, type Term, VOWEL_NAMES, children, gothic } from "./model";

function letter(l: Letter): string {
  if (l.greek) return VOWEL_NAMES[l.greek] ?? l.greek;
  return l.bound ? `Gothic ${l.name}` : l.name;
}

function term(t: Term): string {
  if (t.k === "letter") return letter(t.letter);
  if (t.k === "vr") return `the value-range of (${sentence(t.body)}) over ${VOWEL_NAMES[t.vowel] ?? t.vowel}`;
  return `the truth-value of (${sentence(t.body)})`;
}

function content(node: Extract<Frege, { k: "atom" | "ident" }>): string {
  if (node.k === "ident") {
    if (node.sign === "≡") return `${term(node.l)} is identical in content with ${term(node.r)}`;
    return `${term(node.l)} is the same as ${term(node.r)}`;
  }
  if (node.args.length === 0) return letter(node.pred);
  return `${letter(node.pred)} of ${node.args.map(letter).join(" and ")}`;
}

/** Conditions and concavities inside other constructions are bracketed, so the reading stays unambiguous. */
function part(node: Frege): string {
  return node.k === "cond" || node.k === "all" ? `(${sentence(node)})` : sentence(node);
}

/** An English sentence for a node and everything under it. */
export function sentence(node: Frege): string {
  switch (node.k) {
    case "atom":
    case "ident":
      return content(node);
    case "not":
      return `not ${part(node.body)}`;
    case "all":
      return `for every Gothic ${node.v}, ${sentence(node.body)}`;
    case "cond":
      return `if ${part(node.sub)}, then ${node.sup.k === "cond" ? sentence(node.sup) : part(node.sup)}`;
  }
}

/** What a node is, in Frege's terms. */
export function roleOf(node: Frege, parent?: Frege): string {
  const kind = {
    atom: "Content",
    ident: node.k === "ident" && node.sign === "=" ? "Identity" : "Identity of content",
    not: "Negation stroke",
    all: `Concavity with Gothic ${node.k === "all" ? node.v : ""}`,
    cond: "Condition stroke",
  }[node.k];
  const lower = `${kind.charAt(0).toLowerCase()}${kind.slice(1)}`;
  if (parent?.k === "cond") return `${parent.sup === node ? "Supercomponent" : "Subcomponent"}, ${lower}`;
  if (parent?.k === "ident") {
    const left = parent.l.k !== "letter" && parent.l.body === node;
    const side = parent[left ? "l" : "r"];
    return `${left ? "Left" : "Right"} side, ${side.k === "vr" ? "value-range of a" : "truth-value of a"} ${lower}`;
  }
  return kind;
}

/** Label for one node in the structure: its role, then what it says. */
export function nodeLabel(node: Frege, parent?: Frege): string {
  return `${roleOf(node, parent)}: ${sentence(node)}`;
}

/** The whole diagram as one sentence. */
export function describeJudgement(j: Judgement): string {
  return `${j.asserted ? "Judgement" : "Content, not asserted"}: ${sentence(j.content)}.`;
}

export interface StructureItem {
  id: string;
  label: string;
  depth: number;
}

/** Every node in reading order with its depth, for keyboard navigation. */
export function structure(j: Judgement): StructureItem[] {
  const out: StructureItem[] = [];
  const walk = (node: Frege, depth: number, parent?: Frege) => {
    out.push({ id: node.id, label: nodeLabel(node, parent), depth });
    for (const c of children(node)) walk(c, depth + 1, node);
  };
  walk(j.content, 1);
  return out;
}

const GREEK = new Map(Object.entries(VOWEL_NAMES).map(([letter, name]) => [name, letter]));

/** A spoken reading for the eye: "Gothic a" becomes 𝔞 and "epsilon" ε. Screen readers keep the words. */
export function withFregeLetters(text: string): string {
  return text
    .replace(/Gothic (\p{L}[\p{L}\p{N}′']*)/gu, (_, name: string) => gothic(name))
    .replace(/\b(epsilon|alpha|eta|iota|omicron|upsilon|omega)\b/g, (name) => GREEK.get(name) ?? name);
}
