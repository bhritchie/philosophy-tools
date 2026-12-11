/**
 * Part II of Begriffsschrift: propositions 1–68 and how each is derived.
 *
 * Source: the "Propositions from Begriffsschrift" section of Metamath's set.mm
 * (Richard Penner, 2019–2020; set.mm is public domain, CC0), which transcribes
 * each proposition with its page in the 1879 edition and proves it from the
 * two earlier propositions Frege uses. The premises below come from those
 * proofs; the substitution tables were computed from them by unification, and
 * engine tests check every derivation (see part2.test.ts).
 *
 * The letters are not Frege's own: set.mm's variables are renamed a, b, c, d,
 * e, g, h in order of first use, so they need not match the book. For 52–68,
 * set.mm's class versions are written in Frege's terms: names c, d, e, the
 * function letters f, g, h, and the Gothic letter 𝔞 (typed a).
 *
 * Each derivation is one modus ponens: the major premise, with its
 * substitutions, is a condition whose subcomponent is the minor premise (with
 * its substitutions) and whose supercomponent is the new proposition.
 */
import type { Modern, ModernTerm } from "./model";
import { parseModern, printModern } from "./modern";

/** A row of a substitution table: a letter (or f(Γ)) and what replaces it. */
export type Row = readonly [string, string];

export interface Derivation {
  major: number;
  minor: number;
  majorTable: readonly Row[];
  minorTable: readonly Row[];
}

export interface Proposition {
  n: number;
  /** The page of the 1879 edition. */
  page: number;
  formula: string;
  /** One of Frege's nine basic judgements. */
  axiom?: true;
  from?: Derivation;
}

export const PART_TWO: readonly Proposition[] = [
  { n: 1, page: 26, formula: "a → (b → a)", axiom: true },
  { n: 2, page: 26, formula: "(a → (b → c)) → ((a → b) → (a → c))", axiom: true },
  { n: 3, page: 29, formula: "(a → b) → ((c → (a → b)) → ((c → a) → (c → b)))", from: { major: 1, minor: 2, majorTable: [["a", "(c → (a → b)) → ((c → a) → (c → b))"], ["b", "a → b"]], minorTable: [["c", "b"], ["a", "c"], ["b", "a"]] } },
  { n: 4, page: 31, formula: "((a → b) → (c → (a → b))) → ((a → b) → ((c → a) → (c → b)))", from: { major: 2, minor: 3, majorTable: [["c", "(c → a) → (c → b)"], ["a", "a → b"], ["b", "c → (a → b)"]], minorTable: [] } },
  { n: 5, page: 32, formula: "(a → b) → ((c → a) → (c → b))", from: { major: 4, minor: 1, majorTable: [], minorTable: [["a", "a → b"], ["b", "c"]] } },
  { n: 6, page: 33, formula: "(a → (b → c)) → (a → ((d → b) → (d → c)))", from: { major: 5, minor: 5, majorTable: [["c", "a"], ["a", "b → c"], ["b", "(d → b) → (d → c)"]], minorTable: [["c", "d"], ["a", "b"], ["b", "c"]] } },
  { n: 7, page: 34, formula: "(a → b) → ((c → (d → a)) → (c → (d → b)))", from: { major: 6, minor: 5, majorTable: [["c", "d → b"], ["a", "a → b"], ["b", "d → a"], ["d", "c"]], minorTable: [["c", "d"]] } },
  { n: 8, page: 35, formula: "(a → (b → c)) → (b → (a → c))", axiom: true },
  { n: 9, page: 35, formula: "(a → b) → ((b → c) → (a → c))", from: { major: 8, minor: 5, majorTable: [["c", "a → c"], ["a", "b → c"], ["b", "a → b"]], minorTable: [["c", "a"], ["a", "b"], ["b", "c"]] } },
  { n: 10, page: 36, formula: "((a → (b → c)) → d) → ((b → (a → c)) → d)", from: { major: 9, minor: 8, majorTable: [["c", "d"], ["a", "b → (a → c)"], ["b", "a → (b → c)"]], minorTable: [["a", "b"], ["b", "a"]] } },
  { n: 11, page: 36, formula: "((a → b) → c) → (b → c)", from: { major: 9, minor: 1, majorTable: [["a", "b"], ["b", "a → b"]], minorTable: [["a", "b"], ["b", "a"]] } },
  { n: 12, page: 37, formula: "(a → (b → (c → d))) → (a → (c → (b → d)))", from: { major: 5, minor: 8, majorTable: [["c", "a"], ["a", "b → (c → d)"], ["b", "c → (b → d)"]], minorTable: [["c", "d"], ["a", "b"], ["b", "c"]] } },
  { n: 13, page: 37, formula: "(a → (b → (c → d))) → (c → (a → (b → d)))", from: { major: 12, minor: 12, majorTable: [["a", "a → (b → (c → d))"], ["b", "a"], ["d", "b → d"]], minorTable: [] } },
  { n: 14, page: 37, formula: "(a → (b → (c → (d → e)))) → (a → (d → (b → (c → e))))", from: { major: 5, minor: 13, majorTable: [["c", "a"], ["a", "b → (c → (d → e))"], ["b", "d → (b → (c → e))"]], minorTable: [["c", "d"], ["a", "b"], ["b", "c"], ["d", "e"]] } },
  { n: 15, page: 38, formula: "(a → (b → (c → (d → e)))) → (d → (a → (b → (c → e))))", from: { major: 12, minor: 14, majorTable: [["c", "d"], ["a", "a → (b → (c → (d → e)))"], ["b", "a"], ["d", "b → (c → e)"]], minorTable: [] } },
  { n: 16, page: 38, formula: "(a → (b → (c → (d → e)))) → (a → (b → (d → (c → e))))", from: { major: 5, minor: 12, majorTable: [["c", "a"], ["a", "b → (c → (d → e))"], ["b", "b → (d → (c → e))"]], minorTable: [["c", "d"], ["a", "b"], ["b", "c"], ["d", "e"]] } },
  { n: 17, page: 39, formula: "(a → (b → (c → d))) → (b → (c → (a → d)))", from: { major: 16, minor: 8, majorTable: [["c", "a"], ["a", "a → (b → (c → d))"], ["e", "d"], ["d", "c"]], minorTable: [["c", "c → d"]] } },
  { n: 18, page: 39, formula: "(a → (b → c)) → ((d → a) → (b → (d → c)))", from: { major: 16, minor: 5, majorTable: [["c", "d"], ["a", "a → (b → c)"], ["b", "d → a"], ["e", "c"], ["d", "b"]], minorTable: [["c", "d"], ["b", "b → c"]] } },
  { n: 19, page: 39, formula: "(a → (b → c)) → ((c → d) → (a → (b → d)))", from: { major: 18, minor: 9, majorTable: [["c", "b → d"], ["a", "b → c"], ["b", "c → d"], ["d", "a"]], minorTable: [["c", "d"], ["a", "b"], ["b", "c"]] } },
  { n: 20, page: 40, formula: "(a → (b → (c → d))) → ((d → e) → (a → (b → (c → e))))", from: { major: 18, minor: 19, majorTable: [["c", "b → (c → e)"], ["a", "b → (c → d)"], ["b", "d → e"], ["d", "a"]], minorTable: [["c", "d"], ["a", "b"], ["b", "c"], ["d", "e"]] } },
  { n: 21, page: 40, formula: "((a → b) → c) → ((a → d) → ((d → b) → c))", from: { major: 19, minor: 9, majorTable: [["c", "a → b"], ["a", "a → d"], ["b", "d → b"], ["d", "c"]], minorTable: [["c", "b"], ["b", "d"]] } },
  { n: 22, page: 41, formula: "(a → (b → (c → (d → (e → g))))) → (a → (b → (c → (e → (d → g)))))", from: { major: 5, minor: 16, majorTable: [["c", "a"], ["a", "b → (c → (d → (e → g)))"], ["b", "b → (c → (e → (d → g)))"]], minorTable: [["c", "d"], ["a", "b"], ["b", "c"], ["e", "g"], ["d", "e"]] } },
  { n: 23, page: 42, formula: "(a → (b → (c → d))) → ((e → a) → (b → (c → (e → d))))", from: { major: 22, minor: 18, majorTable: [["c", "b"], ["g", "d"], ["a", "a → (b → (c → d))"], ["b", "e → a"], ["e", "c"], ["d", "e"]], minorTable: [["c", "c → d"], ["d", "e"]] } },
  { n: 24, page: 42, formula: "(a → b) → (a → (c → b))", from: { major: 12, minor: 1, majorTable: [["c", "a"], ["a", "a → b"], ["b", "c"], ["d", "b"]], minorTable: [["a", "a → b"], ["b", "c"]] } },
  { n: 25, page: 42, formula: "(a → (b → c)) → (a → (b → (d → c)))", from: { major: 5, minor: 24, majorTable: [["c", "a"], ["a", "b → c"], ["b", "b → (d → c)"]], minorTable: [["c", "d"], ["a", "b"], ["b", "c"]] } },
  { n: 26, page: 42, formula: "a → (b → b)", from: { major: 8, minor: 1, majorTable: [["c", "b"], ["a", "b"], ["b", "a"]], minorTable: [["a", "b"], ["b", "a"]] } },
  { n: 27, page: 43, formula: "a → a", from: { major: 26, minor: 1, majorTable: [["a", "a → (b → a)"], ["b", "a"]], minorTable: [] } },
  { n: 28, page: 43, formula: "(a → b) → (¬b → ¬a)", axiom: true },
  { n: 29, page: 43, formula: "(a → (b → c)) → (a → (¬c → ¬b))", from: { major: 5, minor: 28, majorTable: [["c", "a"], ["a", "b → c"], ["b", "¬c → ¬b"]], minorTable: [["a", "b"], ["b", "c"]] } },
  { n: 30, page: 44, formula: "(a → (b → c)) → (b → (¬c → ¬a))", from: { major: 10, minor: 29, majorTable: [["a", "b"], ["b", "a"], ["d", "b → (¬c → ¬a)"]], minorTable: [["a", "b"], ["b", "a"]] } },
  { n: 31, page: 44, formula: "¬¬a → a", axiom: true },
  { n: 32, page: 44, formula: "((¬a → b) → (¬b → ¬¬a)) → ((¬a → b) → (¬b → a))", from: { major: 7, minor: 31, majorTable: [["c", "¬a → b"], ["a", "¬¬a"], ["b", "a"], ["d", "¬b"]], minorTable: [] } },
  { n: 33, page: 44, formula: "(¬a → b) → (¬b → a)", from: { major: 32, minor: 28, majorTable: [], minorTable: [["a", "¬a"]] } },
  { n: 34, page: 45, formula: "(a → (¬b → c)) → (a → (¬c → b))", from: { major: 5, minor: 33, majorTable: [["c", "a"], ["a", "¬b → c"], ["b", "¬c → b"]], minorTable: [["a", "b"], ["b", "c"]] } },
  { n: 35, page: 45, formula: "(a → (¬b → c)) → (¬c → (a → b))", from: { major: 12, minor: 34, majorTable: [["c", "¬c"], ["a", "a → (¬b → c)"], ["b", "a"], ["d", "b"]], minorTable: [] } },
  { n: 36, page: 45, formula: "a → (¬a → b)", from: { major: 34, minor: 1, majorTable: [["c", "a"]], minorTable: [["b", "¬b"]] } },
  { n: 37, page: 46, formula: "((¬a → b) → c) → (a → c)", from: { major: 9, minor: 36, majorTable: [["b", "¬a → b"]], minorTable: [] } },
  { n: 38, page: 46, formula: "¬a → (a → b)", from: { major: 8, minor: 36, majorTable: [["c", "b"], ["b", "¬a"]], minorTable: [] } },
  { n: 39, page: 46, formula: "(¬a → a) → (¬a → b)", from: { major: 2, minor: 38, majorTable: [["c", "b"], ["a", "¬a"], ["b", "a"]], minorTable: [] } },
  { n: 40, page: 46, formula: "¬a → ((¬b → b) → b)", from: { major: 35, minor: 39, majorTable: [["c", "a"], ["a", "¬b → b"]], minorTable: [["a", "b"], ["b", "a"]] } },
  { n: 41, page: 47, formula: "a → ¬¬a", axiom: true },
  { n: 42, page: 47, formula: "¬¬(a → a)", from: { major: 41, minor: 27, majorTable: [["a", "a → a"]], minorTable: [] } },
  { n: 43, page: 47, formula: "(¬a → a) → a", from: { major: 40, minor: 42, majorTable: [["a", "¬(a → a)"], ["b", "a"]], minorTable: [] } },
  { n: 44, page: 47, formula: "(¬a → b) → ((b → a) → a)", from: { major: 21, minor: 43, majorTable: [["c", "a"], ["a", "¬a"], ["b", "a"], ["d", "b"]], minorTable: [] } },
  { n: 45, page: 47, formula: "((¬a → b) → (¬b → a)) → ((¬a → b) → ((a → b) → b))", from: { major: 5, minor: 44, majorTable: [["c", "¬a → b"], ["a", "¬b → a"], ["b", "(a → b) → b"]], minorTable: [["a", "b"], ["b", "a"]] } },
  { n: 46, page: 48, formula: "(¬a → b) → ((a → b) → b)", from: { major: 45, minor: 33, majorTable: [], minorTable: [] } },
  { n: 47, page: 48, formula: "(¬a → b) → ((b → c) → ((a → c) → c))", from: { major: 21, minor: 46, majorTable: [["c", "(a → c) → c"], ["a", "¬a"], ["b", "c"], ["d", "b"]], minorTable: [["b", "c"]] } },
  { n: 48, page: 49, formula: "(a → (¬b → c)) → ((c → d) → ((b → d) → (a → d)))", from: { major: 23, minor: 47, majorTable: [["c", "b → d"], ["a", "¬b → c"], ["b", "c → d"], ["e", "a"]], minorTable: [["c", "d"], ["a", "b"], ["b", "c"]] } },
  { n: 49, page: 49, formula: "(¬a → b) → ((a → c) → ((b → c) → c))", from: { major: 12, minor: 47, majorTable: [["c", "a → c"], ["a", "¬a → b"], ["b", "b → c"], ["d", "c"]], minorTable: [] } },
  { n: 50, page: 49, formula: "(a → b) → ((c → b) → ((¬a → c) → b))", from: { major: 17, minor: 49, majorTable: [["c", "c → b"], ["a", "¬a → c"], ["b", "a → b"], ["d", "b"]], minorTable: [["c", "b"], ["b", "c"]] } },
  { n: 51, page: 50, formula: "(a → (b → c)) → ((d → c) → (a → ((¬b → d) → c)))", from: { major: 18, minor: 50, majorTable: [["c", "(¬b → d) → c"], ["a", "b → c"], ["b", "d → c"], ["d", "a"]], minorTable: [["c", "d"], ["a", "b"], ["b", "c"]] } },
  { n: 52, page: 50, formula: "(c ≡ d) → (f(c) → f(d))", axiom: true },
  { n: 53, page: 50, formula: "f(c) → ((c ≡ d) → f(d))", from: { major: 8, minor: 52, majorTable: [["a", "c ≡ d"], ["b", "f(c)"], ["c", "f(d)"]], minorTable: [] } },
  { n: 54, page: 50, formula: "c ≡ c", axiom: true },
  { n: 55, page: 50, formula: "(c ≡ d) → (d ≡ c)", from: { major: 53, minor: 54, majorTable: [["f(Γ)", "Γ ≡ c"]], minorTable: [] } },
  { n: 56, page: 50, formula: "((c ≡ d) → (f(c) → f(d))) → ((d ≡ c) → (f(c) → f(d)))", from: { major: 9, minor: 55, majorTable: [["a", "d ≡ c"], ["b", "c ≡ d"], ["c", "f(c) → f(d)"]], minorTable: [["c", "d"], ["d", "c"]] } },
  { n: 57, page: 51, formula: "(c ≡ d) → (f(d) → f(c))", from: { major: 56, minor: 52, majorTable: [["c", "d"], ["d", "c"]], minorTable: [["c", "d"], ["d", "c"]] } },
  { n: 58, page: 51, formula: "∀a f(a) → f(c)", axiom: true },
  { n: 59, page: 51, formula: "f(c) → (¬g(c) → ¬∀a(f(a) → g(a)))", from: { major: 30, minor: 58, majorTable: [["a", "∀a(f(a) → g(a))"], ["b", "f(c)"], ["c", "g(c)"]], minorTable: [["f(Γ)", "f(Γ) → g(Γ)"]] } },
  { n: 60, page: 52, formula: "∀a(f(a) → (g(a) → h(a))) → (g(c) → (f(c) → h(c)))", from: { major: 12, minor: 58, majorTable: [["a", "∀a(f(a) → (g(a) → h(a)))"], ["b", "f(c)"], ["c", "g(c)"], ["d", "h(c)"]], minorTable: [["f(Γ)", "f(Γ) → (g(Γ) → h(Γ))"]] } },
  { n: 61, page: 52, formula: "(f(c) → b) → (∀a f(a) → b)", from: { major: 9, minor: 58, majorTable: [["a", "∀a f(a)"], ["b", "f(c)"], ["c", "b"]], minorTable: [] } },
  { n: 62, page: 52, formula: "f(c) → (∀a(f(a) → g(a)) → g(c))", from: { major: 8, minor: 58, majorTable: [["a", "∀a(f(a) → g(a))"], ["b", "f(c)"], ["c", "g(c)"]], minorTable: [["f(Γ)", "f(Γ) → g(Γ)"]] } },
  { n: 63, page: 52, formula: "f(c) → (b → (∀a(f(a) → h(a)) → h(c)))", from: { major: 24, minor: 62, majorTable: [["a", "f(c)"], ["b", "∀a(f(a) → h(a)) → h(c)"], ["c", "b"]], minorTable: [["g(Γ)", "h(Γ)"]] } },
  { n: 64, page: 53, formula: "(f(e) → g(c)) → (∀a(g(a) → h(a)) → (f(e) → h(c)))", from: { major: 18, minor: 62, majorTable: [["a", "g(c)"], ["b", "∀a(g(a) → h(a))"], ["c", "h(c)"], ["d", "f(e)"]], minorTable: [["f(Γ)", "g(Γ)"], ["g(Γ)", "h(Γ)"]] } },
  { n: 65, page: 53, formula: "∀a(f(a) → g(a)) → (∀a(g(a) → h(a)) → (f(c) → h(c)))", from: { major: 61, minor: 64, majorTable: [["f(Γ)", "f(Γ) → g(Γ)"], ["b", "∀a(g(a) → h(a)) → (f(c) → h(c))"]], minorTable: [["e", "c"]] } },
  { n: 66, page: 54, formula: "∀a(f(a) → g(a)) → (∀a(h(a) → f(a)) → (h(c) → g(c)))", from: { major: 8, minor: 65, majorTable: [["a", "∀a(h(a) → f(a))"], ["b", "∀a(f(a) → g(a))"], ["c", "h(c) → g(c)"]], minorTable: [["f(Γ)", "h(Γ)"], ["g(Γ)", "f(Γ)"], ["h(Γ)", "g(Γ)"]] } },
  { n: 67, page: 54, formula: "((∀a f(a) ≡ b) → (b → ∀a f(a))) → ((∀a f(a) ≡ b) → (b → f(c)))", from: { major: 7, minor: 58, majorTable: [["a", "∀a f(a)"], ["b", "f(c)"], ["c", "∀a f(a) ≡ b"], ["d", "b"]], minorTable: [] } },
  { n: 68, page: 54, formula: "(∀a f(a) ≡ b) → (b → f(c))", from: { major: 67, minor: 57, majorTable: [], minorTable: [["c", "∀a f(a)"], ["d", "b"], ["f(Γ)", "Γ"]] } },];

export function proposition(n: number): Proposition | undefined {
  return PART_TWO.find((p) => p.n === n);
}

/** Propositions that use proposition n as a premise. */
export function usedBy(n: number): number[] {
  return PART_TWO.filter((p) => p.from && (p.from.major === n || p.from.minor === n)).map((p) => p.n);
}

/** The placeholder for a function's argument, written Γ in tables. */
const ARG = "ξ";

class SubstitutionError extends Error {}

function parse(text: string): Modern {
  const r = parseModern(text.replaceAll("Γ", ARG));
  if (!r.ok) throw new SubstitutionError(`Can’t read “${text}”: ${r.error.message}`);
  return r.formula;
}

/** What a name stands for after substitution: another name, or (for contents) a formula. */
type Image = { name: string } | { formula: Modern };

const asFormula = (i: Image): Modern => ("name" in i ? { k: "atom", pred: i.name, args: [] } : i.formula);

function nameOf(f: Modern): string | undefined {
  return f.k === "atom" && f.args.length === 0 && /^\p{Ll}/u.test(f.pred) ? f.pred : undefined;
}

/**
 * Apply a substitution table to a formula, all rows at once. Rows replace
 * sentence letters (a ↦ …), names (c ↦ d), or function letters
 * (f(Γ) ↦ … Γ …). A name may be replaced by a content, as Frege does in
 * deriving 68 from 57: then an identity of names becomes an identity of
 * content.
 */
export function substitute(formula: string, table: readonly Row[]): string {
  const sentences = new Map<string, Modern>();
  const functions = new Map<string, Modern>();
  for (const [key, value] of table) {
    const fn = /^(\p{L})\(Γ\)$/u.exec(key);
    if (fn) functions.set(fn[1] as string, parse(value));
    else sentences.set(key, parse(value));
  }

    // `raw` is set inside a replacement for f(Γ): there only Γ is replaced, since the rows apply all at once.
  const go = (m: Modern, bound: ReadonlySet<string>, args: ReadonlyMap<string, Image>, raw = false): Modern => {
    const image = (name: string): Image => {
      const a = args.get(name);
      if (a) return a;
      if (raw || bound.has(name)) return { name };
      const s = sentences.get(name);
      if (!s) return { name };
      const n = nameOf(s);
      return n ? { name: n } : { formula: s };
    };
    const nameIn = (name: string): string => {
      const i = image(name);
      if ("name" in i) return i.name;
      throw new SubstitutionError(`“${name}” stands for a content here, so it can’t be an argument.`);
    };
    const term = (t: ModernTerm): Image => (typeof t === "string" ? image(t) : { name: "?" });
    switch (m.k) {
      case "atom": {
        if (m.args.length === 0) {
          const a = args.get(m.pred);
          if (a) return asFormula(a);
          if (raw || bound.has(m.pred)) return m;
          return sentences.get(m.pred) ?? m;
        }
        const f = functions.get(m.pred);
        if (!f || raw || bound.has(m.pred)) return { k: "atom", pred: m.pred, args: m.args.map(nameIn) };
        const arg = m.args[0] as string;
        // The replacement is read with only its own letters: the argument goes in for Γ.
        return go(f, new Set(), new Map([[ARG, image(arg)]]), true);
      }
      case "eq": {
        const [l, r] = [term(m.l), term(m.r)];
        if ("name" in l && "name" in r) return { k: "eq", l: l.name, r: r.name };
        return { k: "same", l: asFormula(l), r: asFormula(r) };
      }
      case "not":
        return { k: "not", f: go(m.f, bound, args, raw) };
      case "all":
      case "some":
        return { k: m.k, v: m.v, f: go(m.f, new Set([...bound, m.v]), args, raw) };
      default:
        return { k: m.k, l: go(m.l, bound, args, raw), r: go(m.r, bound, args, raw) };
    }
  };
  return printModern(go(parse(formula), new Set(), new Map()));
}

/** The same formula, however it was bracketed. */
export function normalise(formula: string): string {
  return printModern(parse(formula));
}

export interface Checked {
  ok: boolean;
  /** The major premise after substitution. */
  majorInstance: string;
  minorInstance: string;
  message?: string;
}

/** Check one derivation: is the substituted major premise “minor → conclusion”? */
export function checkDerivation(p: Proposition): Checked | undefined {
  if (!p.from) return undefined;
  const major = proposition(p.from.major);
  const minor = proposition(p.from.minor);
  if (!major || !minor) return { ok: false, majorInstance: "", minorInstance: "", message: "A premise is missing." };
  try {
    const majorInstance = substitute(major.formula, p.from.majorTable);
    const minorInstance = substitute(minor.formula, p.from.minorTable);
    const expected = printModern({ k: "imp", l: parse(minorInstance), r: parse(p.formula) });
    const ok = normalise(majorInstance) === expected;
    return ok
      ? { ok, majorInstance, minorInstance }
      : { ok, majorInstance, minorInstance, message: `Expected ${expected}.` };
  } catch (e) {
    if (e instanceof SubstitutionError) return { ok: false, majorInstance: "", minorInstance: "", message: e.message };
    throw e;
  }
}
