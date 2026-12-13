/**
 * Sentences of first-order logic with identity: the formulas a tree works on,
 * how to print them, and how to substitute names for variables.
 *
 * Conventions: sentence letters and predicate letters are capitals (P, F, R),
 * names are lower-case a to t, variables are lower-case u to z. Any of them may
 * carry digits or primes (a1, x′).
 */

export type Term = { kind: "name"; name: string } | { kind: "var"; name: string };

export type Binary = "and" | "or" | "imp" | "iff";
export type Quantifier = "all" | "some";

export type Formula =
  | { kind: "atom"; pred: string; args: Term[] }
  | { kind: "eq"; left: Term; right: Term }
  | { kind: "not"; body: Formula }
  | { kind: Binary; left: Formula; right: Formula }
  | { kind: Quantifier; v: string; body: Formula };

export const SIGNS: Record<Binary | Quantifier | "not", string> = {
  not: "¬",
  and: "∧",
  or: "∨",
  imp: "→",
  iff: "↔",
  all: "∀",
  some: "∃",
};

export const name = (n: string): Term => ({ kind: "name", name: n });
export const not = (body: Formula): Formula => ({ kind: "not", body });

function isBinary(f: Formula): f is Extract<Formula, { kind: Binary }> {
  return f.kind === "and" || f.kind === "or" || f.kind === "imp" || f.kind === "iff";
}

function printTerm(t: Term): string {
  return t.name;
}

/** Print with as few brackets as the grammar needs: unary signs bind tightest, a binary part inside another is bracketed. */
export function print(f: Formula): string {
  return printIn(f, true);
}

function printIn(f: Formula, top: boolean): string {
  switch (f.kind) {
    case "atom":
      return f.pred + f.args.map(printTerm).join("");
    case "eq":
      return `${printTerm(f.left)} = ${printTerm(f.right)}`;
    case "not":
      if (f.body.kind === "eq") return `${printTerm(f.body.left)} ≠ ${printTerm(f.body.right)}`;
      return SIGNS.not + printIn(f.body, false);
    case "all":
    case "some":
      return SIGNS[f.kind] + f.v + printIn(f.body, false);
    default: {
      const text = `${printIn(f.left, false)} ${SIGNS[f.kind]} ${printIn(f.right, false)}`;
      return top ? text : `(${text})`;
    }
  }
}

/** A string that identifies a formula up to spelling: equal keys, equal formulas. */
export function key(f: Formula): string {
  return print(f);
}

export function equal(a: Formula, b: Formula): boolean {
  return key(a) === key(b);
}

/** Replace the free occurrences of variable v by the name n. */
export function instantiate(f: Formula, v: string, n: string): Formula {
  const term = (t: Term): Term => (t.kind === "var" && t.name === v ? name(n) : t);
  const go = (g: Formula): Formula => {
    switch (g.kind) {
      case "atom":
        return { ...g, args: g.args.map(term) };
      case "eq":
        return { ...g, left: term(g.left), right: term(g.right) };
      case "not":
        return not(go(g.body));
      case "all":
      case "some":
        return g.v === v ? g : { ...g, body: go(g.body) };
      default:
        return { ...g, left: go(g.left), right: go(g.right) };
    }
  };
  return go(f);
}

/** Replace every occurrence of the name `from` by the name `to`. */
export function rename(f: Formula, from: string, to: string): Formula {
  const term = (t: Term): Term => (t.kind === "name" && t.name === from ? name(to) : t);
  const go = (g: Formula): Formula => {
    switch (g.kind) {
      case "atom":
        return { ...g, args: g.args.map(term) };
      case "eq":
        return { ...g, left: term(g.left), right: term(g.right) };
      case "not":
        return not(go(g.body));
      case "all":
      case "some":
        return { ...g, body: go(g.body) };
      default:
        return { ...g, left: go(g.left), right: go(g.right) };
    }
  };
  return go(f);
}

/** The names in a formula, in order of first appearance. */
export function namesOf(f: Formula, into: string[] = []): string[] {
  const add = (t: Term) => {
    if (t.kind === "name" && !into.includes(t.name)) into.push(t.name);
  };
  const go = (g: Formula) => {
    switch (g.kind) {
      case "atom":
        g.args.forEach(add);
        return;
      case "eq":
        add(g.left);
        add(g.right);
        return;
      case "not":
      case "all":
      case "some":
        go(g.body);
        return;
      default:
        go(g.left);
        go(g.right);
    }
  };
  go(f);
  return into;
}

/** Variables that occur free. A sentence has none. */
export function freeVariables(f: Formula, bound: string[] = []): string[] {
  const out: string[] = [];
  const add = (t: Term, b: string[]) => {
    if (t.kind === "var" && !b.includes(t.name) && !out.includes(t.name)) out.push(t.name);
  };
  const go = (g: Formula, b: string[]) => {
    switch (g.kind) {
      case "atom":
        g.args.forEach((t) => add(t, b));
        return;
      case "eq":
        add(g.left, b);
        add(g.right, b);
        return;
      case "not":
        go(g.body, b);
        return;
      case "all":
      case "some":
        go(g.body, [...b, g.v]);
        return;
      default:
        go(g.left, b);
        go(g.right, b);
    }
  };
  go(f, bound);
  return out;
}

/** True for an atomic sentence or the denial of one (including identities). */
export function isLiteral(f: Formula): boolean {
  const g = f.kind === "not" ? f.body : f;
  return g.kind === "atom" || g.kind === "eq";
}

/** True when the sentence has no quantifiers and no names: a formula of truth-functional logic. */
export function isTruthFunctional(f: Formula): boolean {
  switch (f.kind) {
    case "atom":
      return f.args.length === 0;
    case "eq":
    case "all":
    case "some":
      return false;
    case "not":
      return isTruthFunctional(f.body);
    default:
      return isTruthFunctional(f.left) && isTruthFunctional(f.right);
  }
}

export { isBinary };
