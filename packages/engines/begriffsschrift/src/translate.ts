/**
 * Translation between modern formulas and Frege's primitives.
 *
 * Lowering (modern → Frege) has to express ∧, ∨, ↔ and ∃ with the condition
 * stroke, negation and the concavity. Each rewrite is recorded so the page can
 * say how the diagram was obtained. Raising (Frege → modern) is either literal
 * (only →, ¬, ∀ and =) or tidied (recognising ∧, ↔ and ∃ again).
 *
 * Two profiles: 1879 (Begriffsschrift: ≡, no value-ranges) and 1893
 * (Grundgesetze: =, value-ranges, and ↔ as identity of truth-values).
 */
import { type Frege, type Judgement, type Letter, type Modern, type ModernTerm, type Profile, type Reading, type ReadingTerm, type Term, VOWELS } from "./model";

export type Rewrite = "and" | "or" | "iff" | "iff-truth" | "some" | "neq";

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
  "iff-truth": {
    modern: "A ↔ B",
    frege: "(—A) = (—B)",
    note: "In Grundgesetze a sentence names a truth-value, so “A if and only if B” is the identity of their truth-values (§7).",
  },
  some: {
    modern: "∃x A",
    frege: "¬∀x¬A",
    note: "Frege has no existential quantifier: “some” is the negation of a concavity over a negation.",
  },
  neq: {
    modern: "a ≠ b",
    frege: "¬(a = b)",
    note: "Non-identity is the negation of identity.",
  },
};

/** A formula that the chosen notation can't express. */
export class NotationError extends Error {
  constructor(
    message: string,
    readonly column: number,
  ) {
    super(message);
  }
}

export interface Lowered {
  judgement: Judgement;
  /** Each rewrite used, with how many times, in a fixed order. */
  rewrites: { rule: Rewrite; count: number }[];
}

/** A Frege tree before ids are assigned. Frege nodes are drafts too: their ids are replaced. */
export type Draft =
  | { k: "atom"; pred: Letter; args: Letter[] }
  | { k: "ident"; sign: "≡" | "="; l: DraftTerm; r: DraftTerm }
  | { k: "not"; body: Draft }
  | { k: "cond"; sup: Draft; sub: Draft }
  | { k: "all"; v: string; body: Draft };

export type DraftTerm = { k: "letter"; letter: Letter } | { k: "vr"; v: string; vowel: string; body: Draft } | { k: "truth"; body: Draft };

function termWithIds(t: DraftTerm, id: string): Term {
  return t.k === "letter" ? { k: "letter", letter: t.letter } : { ...t, body: withIds(t.body, id) };
}

/** Give every node its dotted-path id. */
export function withIds(d: Draft, id = "0"): Frege {
  switch (d.k) {
    case "not":
      return { id, k: "not", body: withIds(d.body, `${id}.0`) };
    case "all":
      return { id, k: "all", v: d.v, body: withIds(d.body, `${id}.0`) };
    case "cond":
      return { id, k: "cond", sup: withIds(d.sup, `${id}.0`), sub: withIds(d.sub, `${id}.1`) };
    case "ident":
      return { id, k: "ident", sign: d.sign, l: termWithIds(d.l, `${id}.0`), r: termWithIds(d.r, `${id}.1`) };
    case "atom":
      return { id, k: "atom", pred: d.pred, args: d.args };
  }
}

interface Scope {
  bound: ReadonlySet<string>;
  /** Letters bound by a value-range, with their vowels. */
  greek: ReadonlyMap<string, string>;
}

/** Translate a modern formula into Frege's primitives. Throws NotationError for what the profile can't express. */
export function lower(m: Modern, asserted = true, profile: Profile = "1879"): Lowered {
  const counts = new Map<Rewrite, number>();
  const used = (rule: Rewrite) => counts.set(rule, (counts.get(rule) ?? 0) + 1);
  let vowels = 0;

  function bind(scope: Scope, v: string): Scope {
    const greek = new Map(scope.greek);
    greek.delete(v);
    return { bound: new Set([...scope.bound, v]), greek };
  }

  function term(t: ModernTerm, scope: Scope): DraftTerm {
    if (typeof t === "string") return { k: "letter", letter: letterIn(t, scope) };
    if (profile === "1879") {
      throw new NotationError("Value-ranges ({x : …}) belong to Grundgesetze. Switch to the 1893 notation to use them.", t.column);
    }
    const vowel = VOWELS[vowels++ % VOWELS.length] as string;
    const inner: Scope = { bound: new Set([...scope.bound, t.v]), greek: new Map([...scope.greek, [t.v, vowel]]) };
    return { k: "vr", v: t.v, vowel, body: go(t.f, inner) };
  }

  function letterIn(name: string, scope: Scope): Letter {
    const greek = scope.greek.get(name);
    return greek ? { name, bound: true, greek } : { name, bound: scope.bound.has(name) };
  }

  function go(f: Modern, scope: Scope): Draft {
    const letter = (name: string) => letterIn(name, scope);
    switch (f.k) {
      case "atom":
        return { k: "atom", pred: letter(f.pred), args: f.args.map(letter) };
      case "eq":
        return { k: "ident", sign: profile === "1879" ? "≡" : "=", l: term(f.l, scope), r: term(f.r, scope) };
      case "not":
        if (f.f.k === "eq") used("neq");
        return { k: "not", body: go(f.f, scope) };
      case "imp":
        return { k: "cond", sup: go(f.r, scope), sub: go(f.l, scope) };
      case "and":
        used("and");
        return { k: "not", body: { k: "cond", sup: { k: "not", body: go(f.r, scope) }, sub: go(f.l, scope) } };
      case "or":
        used("or");
        return { k: "cond", sup: go(f.r, scope), sub: { k: "not", body: go(f.l, scope) } };
      case "same":
        // Identity of content between two contents: drawn as an identity whose sides are diagrams.
        return {
          k: "ident",
          sign: profile === "1879" ? "≡" : "=",
          l: { k: "truth", body: go(f.l, scope) },
          r: { k: "truth", body: go(f.r, scope) },
        };
      case "iff":
        if (profile === "1893") {
          used("iff-truth");
          return { k: "ident", sign: "=", l: { k: "truth", body: go(f.l, scope) }, r: { k: "truth", body: go(f.r, scope) } };
        }
        used("iff");
        return go({ k: "and", l: { k: "imp", l: f.l, r: f.r }, r: { k: "imp", l: f.r, r: f.l } }, scope);
      case "all":
        return { k: "all", v: f.v, body: go(f.f, bind(scope, f.v)) };
      case "some": {
        used("some");
        return { k: "not", body: { k: "all", v: f.v, body: { k: "not", body: go(f.f, bind(scope, f.v)) } } };
      }
    }
  }

  const content = withIds(go(m, { bound: new Set(), greek: new Map() }));
  const order: Rewrite[] = ["iff", "iff-truth", "and", "or", "some", "neq"];
  return {
    judgement: { asserted, content },
    rewrites: order.filter((r) => counts.has(r)).map((rule) => ({ rule, count: counts.get(rule) as number })),
  };
}

type Raise = (node: Frege) => Reading;

/** An identity read back: = between names or extensions, or ↔ between sentences. */
function raiseIdent(node: Extract<Frege, { k: "ident" }>, raise: Raise): Reading {
  if (node.l.k === "truth" || node.r.k === "truth") {
    const side = (t: Term): Reading =>
      t.k === "letter" ? { ref: node.id, k: "atom", pred: t.letter, args: [] } : raise(t.body);
    return { ref: node.id, k: node.sign === "≡" ? "same" : "iff", l: side(node.l), r: side(node.r) };
  }
  const term = (t: Exclude<Term, { k: "truth" }>): ReadingTerm =>
    t.k === "letter" ? t.letter : { k: "ext", ref: t.body.id, v: t.v, f: raise(t.body) };
  return { ref: node.id, k: "eq", l: term(node.l), r: term(node.r) };
}

/** Read Frege's tree literally: only →, ¬, ∀ and =. */
export function raiseLiteral(node: Frege): Reading {
  switch (node.k) {
    case "atom":
      return { ref: node.id, k: "atom", pred: node.pred, args: node.args };
    case "ident":
      return raiseIdent(node, raiseLiteral);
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

function sameTerm(a: ReadingTerm, b: ReadingTerm): boolean {
  if ("k" in a || "k" in b) return "k" in a && "k" in b && a.v === b.v && sameReading(a.f, b.f);
  return sameLetter(a, b);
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
      return sameTerm(a.l, o.l) && sameTerm(a.r, o.r);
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
      return raiseLiteral(node);
    case "ident":
      return raiseIdent(node, raiseTidy);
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
