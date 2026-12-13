/**
 * Interpretations read off an open path, and evaluation of sentences in them,
 * so every counterexample the tool shows can be checked.
 */
import type { Formula, Term } from "./formula";
import { namesOf } from "./formula";
import { type Tree, formulasOnPath } from "./tree";

export interface Interpretation {
  /** Truth values of the sentence letters in the argument. */
  letters: Record<string, boolean>;
  /** The objects, numbered from 1; each lists the names that denote it. Empty when no names are involved. */
  domain: string[][];
  /** Predicate letter (with its number of places) to the tuples of object numbers it is true of. */
  extensions: { pred: string; arity: number; tuples: number[][] }[];
}

function sentenceLetters(f: Formula, into: Set<string>) {
  switch (f.kind) {
    case "atom":
      if (f.args.length === 0) into.add(f.pred);
      return;
    case "eq":
      return;
    case "not":
    case "all":
    case "some":
      sentenceLetters(f.body, into);
      return;
    default:
      sentenceLetters(f.left, into);
      sentenceLetters(f.right, into);
  }
}

function predicates(f: Formula, into: Map<string, { pred: string; arity: number }>) {
  switch (f.kind) {
    case "atom":
      if (f.args.length > 0) into.set(`${f.pred}/${f.args.length}`, { pred: f.pred, arity: f.args.length });
      return;
    case "eq":
      return;
    case "not":
    case "all":
    case "some":
      predicates(f.body, into);
      return;
    default:
      predicates(f.left, into);
      predicates(f.right, into);
  }
}

/**
 * The interpretation an open path describes: atomic lines true, everything
 * else false; one object per name, except that names said to be identical
 * share one.
 */
export function readInterpretation(tree: Tree, leaf: number): Interpretation {
  const path = formulasOnPath(tree, leaf);
  const all = [...tree.premises, ...(tree.conclusion ? [tree.conclusion] : []), ...path];

  const letterSet = new Set<string>();
  for (const f of all) sentenceLetters(f, letterSet);
  const letters: Record<string, boolean> = {};
  for (const l of [...letterSet].sort()) letters[l] = path.some((f) => f.kind === "atom" && f.pred === l && f.args.length === 0);

  const names: string[] = [];
  for (const f of path) namesOf(f, names);
  // Union-find over the identities on the path.
  const parent = new Map(names.map((n) => [n, n]));
  const find = (n: string): string => {
    const p = parent.get(n) ?? n;
    if (p === n) return n;
    const root = find(p);
    parent.set(n, root);
    return root;
  };
  for (const f of path) if (f.kind === "eq") parent.set(find(f.left.name), find(f.right.name));
  const roots: string[] = [];
  for (const n of names) if (!roots.includes(find(n))) roots.push(find(n));
  const domain = roots.map((r) => names.filter((n) => find(n) === r));
  const objectOf = (n: string) => roots.indexOf(find(n)) + 1;

  const preds = new Map<string, { pred: string; arity: number }>();
  for (const f of all) predicates(f, preds);
  const extensions = [...preds.values()]
    .sort((a, b) => a.pred.localeCompare(b.pred) || a.arity - b.arity)
    .map(({ pred, arity }) => {
      const tuples: number[][] = [];
      for (const f of path) {
        if (f.kind !== "atom" || f.pred !== pred || f.args.length !== arity) continue;
        const tuple = f.args.map((t) => objectOf(t.name));
        if (!tuples.some((u) => u.join() === tuple.join())) tuples.push(tuple);
      }
      tuples.sort((a, b) => a.join().localeCompare(b.join(), undefined, { numeric: true }));
      return { pred, arity, tuples };
    });

  return { letters, domain, extensions };
}

/** The truth value of a sentence in an interpretation. Names not in the domain are an error. */
export function evaluate(f: Formula, model: Interpretation): boolean {
  const size = Math.max(1, model.domain.length);
  const objectOf = (t: Term, env: Map<string, number>): number => {
    if (t.kind === "var") {
      const v = env.get(t.name);
      if (v === undefined) throw new Error(`Free variable ${t.name}.`);
      return v;
    }
    const i = model.domain.findIndex((names) => names.includes(t.name));
    if (i < 0) throw new Error(`The name ${t.name} has no object.`);
    return i + 1;
  };
  const go = (g: Formula, env: Map<string, number>): boolean => {
    switch (g.kind) {
      case "atom": {
        if (g.args.length === 0) return model.letters[g.pred] ?? false;
        const tuple = g.args.map((t) => objectOf(t, env)).join();
        const ext = model.extensions.find((e) => e.pred === g.pred && e.arity === g.args.length);
        return ext?.tuples.some((u) => u.join() === tuple) ?? false;
      }
      case "eq":
        return objectOf(g.left, env) === objectOf(g.right, env);
      case "not":
        return !go(g.body, env);
      case "and":
        return go(g.left, env) && go(g.right, env);
      case "or":
        return go(g.left, env) || go(g.right, env);
      case "imp":
        return !go(g.left, env) || go(g.right, env);
      case "iff":
        return go(g.left, env) === go(g.right, env);
      case "all":
      case "some": {
        for (let o = 1; o <= size; o++) {
          const value = go(g.body, new Map(env).set(g.v, o));
          if (g.kind === "all" && !value) return false;
          if (g.kind === "some" && value) return true;
        }
        return g.kind === "all";
      }
    }
  };
  return go(f, new Map());
}

/** True when the interpretation makes every premise true and the conclusion (if any) false. */
export function isCounterexample(tree: Tree, model: Interpretation): boolean {
  return tree.premises.every((p) => evaluate(p, model)) && (!tree.conclusion || !evaluate(tree.conclusion, model));
}
