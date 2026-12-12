/**
 * Spoken readings of Frege's diagrams, for screen readers and for the
 * structure navigation on the page. They follow Frege's structure rather than
 * modern notation: "if b, then a", "for every Gothic a, …".
 */
import { type Frege, type Judgement, type Letter, children } from "./model";

function letter(l: Letter): string {
  return l.bound ? `Gothic ${l.name}` : l.name;
}

function content(node: Extract<Frege, { k: "atom" | "ident" }>): string {
  if (node.k === "ident") return `${letter(node.l)} is identical in content with ${letter(node.r)}`;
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
    ident: "Identity of content",
    not: "Negation stroke",
    all: `Concavity with Gothic ${node.k === "all" ? node.v : ""}`,
    cond: "Condition stroke",
  }[node.k];
  if (parent?.k === "cond") return `${parent.sup === node ? "Supercomponent" : "Subcomponent"}, ${kind.charAt(0).toLowerCase()}${kind.slice(1)}`;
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
