/**
 * Translation between modern formulas and Frege's 1879 primitives.
 *
 * Lowering (modern → Frege) has to express ∧, ∨, ↔ and ∃ with the condition
 * stroke, negation and the concavity. Each rewrite is recorded so the page can
 * say how the diagram was obtained. Raising (Frege → modern) is either literal
 * (only →, ¬ and ∀) or tidied (recognising ∧, ↔ and ∃ again).
 */
import type { Frege, Judgement, Letter, Modern, Reading } from "./model";

export type Rewrite = "and" | "or" | "iff" | "some" | "neq";

export const REWRITES: Record<Rewrite, { modern: string; frege: string; note: string }> = {
  and: {
    modern: "A ∧ B",
    frege: "¬(A → ¬B)",
    note: "Frege has no sign for “and”: A and B is the denial of “if A, then not B”.",
  },
  or: {
    modern: "A ∨ B",
    frege: "¬A → B",
    note: "Frege has no sign for “or”: A or B is “if not A, then B”.",
  },
  iff: {
    modern: "A ↔ B",
    frege: "(A → B) ∧ (B → A)",
    note: "The biconditional becomes two conditions joined by “and”, which is then rewritten in turn.",
  },
  some: {
    modern: "∃x A",
    frege: "¬∀x¬A",
    note: "Frege has no existential quantifier: “some” is the negation of a concavity over a negation.",
  },
  neq: {
    modern: "a ≠ b",
    frege: "¬(a ≡ b)",
    note: "Non-identity is the negation of identity of content.",
  },
};

export interface Lowered {
  judgement: Judgement;
  /** Each rewrite used, with how many times, in a fixed order. */
  rewrites: { rule: Rewrite; count: number }[];
}

type Draft =
  | { k: "atom"; pred: Letter; args: Letter[] }
  | { k: "ident"; l: Letter; r: Letter }
  | { k: "not"; body: Draft }
  | { k: "cond"; sup: Draft; sub: Draft }
  | { k: "all"; v: string; body: Draft };

/** Give every node its dotted-path id. */
export function withIds(d: Draft, id = "0"): Frege {
  switch (d.k) {
    case "not":
      return { id, k: "not", body: withIds(d.body, `${id}.0`) };
    case "all":
      return { id, k: "all", v: d.v, body: withIds(d.body, `${id}.0`) };
    case "cond":
      return { id, k: "cond", sup: withIds(d.sup, `${id}.0`), sub: withIds(d.sub, `${id}.1`) };
    default:
      return { id, ...d };
  }
}

/** Translate a modern formula into Frege's primitives. */
export function lower(m: Modern, asserted = true): Lowered {
  const counts = new Map<Rewrite, number>();
  const used = (rule: Rewrite) => counts.set(rule, (counts.get(rule) ?? 0) + 1);

  function go(f: Modern, bound: ReadonlySet<string>): Draft {
    const letter = (name: string): Letter => ({ name, bound: bound.has(name) });
    switch (f.k) {
      case "atom":
        return { k: "atom", pred: letter(f.pred), args: f.args.map(letter) };
      case "eq":
        return { k: "ident", l: letter(f.l), r: letter(f.r) };
      case "not":
        if (f.f.k === "eq") used("neq");
        return { k: "not", body: go(f.f, bound) };
      case "imp":
        return { k: "cond", sup: go(f.r, bound), sub: go(f.l, bound) };
      case "and":
        used("and");
        return { k: "not", body: { k: "cond", sup: { k: "not", body: go(f.r, bound) }, sub: go(f.l, bound) } };
      case "or":
        used("or");
        return { k: "cond", sup: go(f.r, bound), sub: { k: "not", body: go(f.l, bound) } };
      case "iff":
        used("iff");
        return go({ k: "and", l: { k: "imp", l: f.l, r: f.r }, r: { k: "imp", l: f.r, r: f.l } }, bound);
      case "all":
        return { k: "all", v: f.v, body: go(f.f, new Set([...bound, f.v])) };
      case "some": {
        used("some");
        const inner = new Set([...bound, f.v]);
        return { k: "not", body: { k: "all", v: f.v, body: { k: "not", body: go(f.f, inner) } } };
      }
    }
  }

  const content = withIds(go(m, new Set()));
  const order: Rewrite[] = ["iff", "and", "or", "some", "neq"];
  return {
    judgement: { asserted, content },
    rewrites: order.filter((r) => counts.has(r)).map((rule) => ({ rule, count: counts.get(rule) as number })),
  };
}

/** Read Frege's tree literally: only →, ¬, ∀ and =. */
export function raiseLiteral(node: Frege): Reading {
  switch (node.k) {
    case "atom":
      return { ref: node.id, k: "atom", pred: node.pred, args: node.args };
    case "ident":
      return { ref: node.id, k: "eq", l: node.l, r: node.r };
    case "not":
      return { ref: node.id, k: "not", f: raiseLiteral(node.body) };
    case "all":
      return { ref: node.id, k: "all", v: node.v, f: raiseLiteral(node.body) };
    case "cond":
      return { ref: node.id, k: "imp", l: raiseLiteral(node.sub), r: raiseLiteral(node.sup) };
  }
}

function sameLetter(a: Letter, b: Letter): boolean {
  return a.name === b.name && a.bound === b.bound;
}

/** Structural equality of readings, ignoring references. */
export function sameReading(a: Reading, b: Reading): boolean {
  if (a.k !== b.k) return false;
  switch (a.k) {
    case "atom": {
      const o = b as typeof a;
      return sameLetter(a.pred, o.pred) && a.args.length === o.args.length && a.args.every((x, i) => sameLetter(x, o.args[i] as Letter));
    }
    case "eq": {
      const o = b as typeof a;
      return sameLetter(a.l, o.l) && sameLetter(a.r, o.r);
    }
    case "not":
      return sameReading(a.f, (b as typeof a).f);
    case "all":
    case "some": {
      const o = b as typeof a;
      return a.v === o.v && sameReading(a.f, o.f);
    }
    default: {
      const o = b as typeof a;
      return sameReading(a.l, o.l) && sameReading(a.r, o.r);
    }
  }
}

/**
 * Read Frege's tree the way a modern logician would write it: ¬(A → ¬B)
 * becomes A ∧ B, ¬∀x¬A becomes ∃x A, and (A → B) ∧ (B → A) becomes A ↔ B.
 * “If not A, then B” is left as a conditional: reading every such condition
 * as a disjunction would turn contraposition into nonsense.
 */
export function raiseTidy(node: Frege): Reading {
  switch (node.k) {
    case "atom":
    case "ident":
      return raiseLiteral(node);
    case "not": {
      const b = node.body;
      if (b.k === "all" && b.body.k === "not") {
        return { ref: node.id, k: "some", v: b.v, f: raiseTidy(b.body.body) };
      }
      if (b.k === "cond" && b.sup.k === "not") {
        const l = raiseTidy(b.sub);
        const r = raiseTidy(b.sup.body);
        if (l.k === "imp" && r.k === "imp" && sameReading(l.l, r.r) && sameReading(l.r, r.l)) {
          return { ref: node.id, k: "iff", l: l.l, r: l.r };
        }
        return { ref: node.id, k: "and", l, r };
      }
      return { ref: node.id, k: "not", f: raiseTidy(b) };
    }
    case "all":
      return { ref: node.id, k: "all", v: node.v, f: raiseTidy(node.body) };
    case "cond":
      return { ref: node.id, k: "imp", l: raiseTidy(node.sub), r: raiseTidy(node.sup) };
  }
}
