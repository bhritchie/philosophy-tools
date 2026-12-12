/**
 * Structural edits on Frege's tree: the moves of the diagram editor. Each edit
 * is a pure function from a tree and a node id to a new tree, plus the id to
 * select afterwards. The page turns the result back into modern text (the
 * tidied reading), which lowers to the same tree, so text and diagram never
 * disagree.
 */
import { type Frege, type Letter, children, preorder } from "./model";
import { type Draft, type DraftTerm, withIds } from "./translate";

export type Edit = "negate" | "unnegate" | "generalise" | "condition" | "swap" | "delete";

export interface Edited {
  content: Frege;
  /** The node to select after the edit. */
  select: string;
}

export const EDITS: Record<Edit, { label: string; key: string; help: string }> = {
  negate: { label: "Negate", key: "n", help: "Hang a negation stroke in front of the selected part." },
  unnegate: { label: "Remove negation", key: "u", help: "Take away the selected negation stroke." },
  generalise: {
    label: "Generalise",
    key: "g",
    help: "Put a concavity in front of the selected part, turning a Latin letter into a Gothic one.",
  },
  condition: { label: "Add condition", key: "c", help: "Make the selected part the supercomponent of a new condition." },
  swap: {
    label: "Swap conditions",
    key: "s",
    help: "Exchange the two subcomponents of nested conditions, which Frege's proposition 8 allows.",
  },
  delete: { label: "Delete", key: "Delete", help: "Remove the selected stroke, keeping what it governs." },
};

export function find(root: Frege, id: string): { node: Frege; parent?: Frege } | undefined {
  if (root.id === id) return { node: root };
  for (const c of children(root)) {
    if (c.id === id) return { node: c, parent: root };
    const found = find(c, id);
    if (found) return found;
  }
  return undefined;
}

function replaceAt(node: Frege, id: string, f: (n: Frege) => Draft): Draft {
  if (node.id === id) return f(node);
  const term = (t: Extract<Frege, { k: "ident" }>["l"]): DraftTerm => (t.k === "letter" ? t : { ...t, body: replaceAt(t.body, id, f) });
  switch (node.k) {
    case "not":
      return { k: "not", body: replaceAt(node.body, id, f) };
    case "all":
      return { k: "all", v: node.v, body: replaceAt(node.body, id, f) };
    case "cond":
      return { k: "cond", sup: replaceAt(node.sup, id, f), sub: replaceAt(node.sub, id, f) };
    case "ident":
      return { k: "ident", sign: node.sign, l: term(node.l), r: term(node.r) };
    case "atom":
      return node;
  }
}

function letters(node: Frege): Letter[] {
  return preorder(node).flatMap((n) => {
    if (n.k === "atom") return [n.pred, ...n.args];
    if (n.k === "ident") return [n.l, n.r].flatMap((t) => (t.k === "letter" ? [t.letter] : []));
    return [];
  });
}

/**
 * Latin letters occurring free in a part: the candidates for generalisation.
 * Object letters (arguments and the sides of identities) come first, in order
 * of appearance, then function and sentence letters.
 */
export function freeLetters(node: Frege): string[] {
  const preds = new Set(preorder(node).flatMap((n) => (n.k === "atom" ? [n.pred] : [])));
  const free = letters(node).filter((l) => !l.bound && !l.greek);
  return [...new Set([...free.filter((l) => !preds.has(l)), ...free.filter((l) => preds.has(l))].map((l) => l.name))];
}

/** The first sentence letter not used anywhere in the tree. */
export function freshLetter(root: Frege): string {
  const used = new Set([...letters(root).map((l) => l.name), ...preorder(root).flatMap((n) => (n.k === "all" ? [n.v] : []))]);
  return [..."pqrsabcdefghklmntuvw"].find((c) => !used.has(c)) ?? "p";
}

/** Which edits make sense for a node. */
export function editsFor(root: Frege, id: string): Edit[] {
  const found = find(root, id);
  if (!found) return [];
  const { node, parent } = found;
  const out: Edit[] = ["negate"];
  if (node.k === "not") out.push("unnegate");
  if (freeLetters(node).length > 0) out.push("generalise");
  out.push("condition");
  if (node.k === "cond" && node.sup.k === "cond") out.push("swap");
  if (node.k !== "atom" && node.k !== "ident") out.push("delete");
  else if (parent?.k === "cond") out.push("delete");
  return out;
}

/** Apply an edit. Undefined when the edit doesn't apply to that node. */
export function edit(root: Frege, id: string, kind: Edit, letter?: string): Edited | undefined {
  if (!editsFor(root, id).includes(kind)) return undefined;
  const { node, parent } = find(root, id) as { node: Frege; parent?: Frege };
  const done = (draft: Draft, select = id): Edited => ({ content: withIds(draft), select });
  switch (kind) {
    case "negate":
      return done(replaceAt(root, id, (n) => ({ k: "not", body: n })));
    case "unnegate":
      return done(replaceAt(root, id, (n) => (n as Extract<Frege, { k: "not" }>).body));
    case "generalise": {
      const v = letter && freeLetters(node).includes(letter) ? letter : (freeLetters(node)[0] as string);
      return done(replaceAt(root, id, (n) => ({ k: "all", v, body: n })));
    }
    case "condition": {
      const p: Draft = { k: "atom", pred: { name: freshLetter(root), bound: false }, args: [] };
      return done(replaceAt(root, id, (n) => ({ k: "cond", sup: n, sub: p })), `${id}.1`);
    }
    case "swap":
      return done(
        replaceAt(root, id, (n) => {
          const outer = n as Extract<Frege, { k: "cond" }>;
          const inner = outer.sup as Extract<Frege, { k: "cond" }>;
          return { k: "cond", sup: { k: "cond", sup: inner.sup, sub: outer.sub }, sub: inner.sub };
        }),
      );
    case "delete": {
      if (node.k === "not" || node.k === "all") return done(replaceAt(root, id, () => node.body));
      if (node.k === "cond") return done(replaceAt(root, id, () => node.sup));
      // A content under a condition: the condition collapses to the other component.
      const cond = parent as Extract<Frege, { k: "cond" }>;
      const other = cond.sup === node ? cond.sub : cond.sup;
      return done(replaceAt(root, cond.id, () => other), cond.id);
    }
  }
}

/** Replace a part with another content (from the "edit this part" box). */
export function replacePart(root: Frege, id: string, part: Frege): Edited | undefined {
  if (!find(root, id)) return undefined;
  return { content: withIds(replaceAt(root, id, () => part)), select: id };
}
