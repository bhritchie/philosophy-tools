/**
 * Predicate logic, both ways.
 *
 * Printing: each categorical proposition as a monadic first-order formula,
 * with the profile's existence assumptions made explicit.
 *
 * Parsing: monadic first-order formulas (one-place predicates, variables s–z,
 * no names, no identity). Monadic logic is decidable: a sentence's truth
 * depends only on which Venn regions of its predicates are inhabited, so the
 * same brute-force models that decide syllogisms decide equivalence and
 * validity here. Domains are non-empty, as in standard first-order logic.
 */
import { type Argument, type Form, type Profile, type Proposition, FORMS } from "./model";
import { shapeOf } from "./moods";
import { letters } from "./notations";
import { type Model, holds, models, nonEmpty } from "./semantics";

export type Symbols = "unicode" | "ascii" | "latex";

interface SymbolSet {
  all: string;
  some: string;
  not: string;
  and: string;
  or: string;
  imp: string;
  therefore: string;
}

const SYMBOLS: Record<Symbols, SymbolSet> = {
  unicode: { all: "∀x", some: "∃x", not: "¬", and: " ∧ ", or: " ∨ ", imp: " → ", therefore: "∴ " },
  ascii: { all: "all x ", some: "some x ", not: "~", and: " & ", or: " v ", imp: " -> ", therefore: "∴ " },
  latex: {
    all: "\\forall x\\,",
    some: "\\exists x\\,",
    not: "\\neg ",
    and: " \\land ",
    or: " \\lor ",
    imp: " \\to ",
    therefore: "\\therefore ",
  },
};

/** One categorical proposition as a formula. `s` and `p` are predicate letters. */
export function printFormula(form: Form, s: string, p: string, profile: Profile, symbols: Symbols = "unicode"): string {
  const y = SYMBOLS[symbols];
  const exists = `${y.some}${symbols === "unicode" ? " " : ""}${s}x`;
  switch (form) {
    case "A": {
      const a = `${y.all}(${s}x${y.imp}${p}x)`;
      return profile === "medieval" ? `${exists}${y.and}${a}` : a;
    }
    case "E":
      return `${y.all}(${s}x${y.imp}${y.not}${p}x)`;
    case "I":
      return `${y.some}(${s}x${y.and}${p}x)`;
    case "O": {
      const o = `${y.some}(${s}x${y.and}${y.not}${p}x)`;
      return profile === "medieval" ? `${y.not}${exists}${y.or}${o}` : o;
    }
  }
}

export interface FolArgument {
  /** Predicate letter for each term key. */
  letters: Record<string, string>;
  premises: string[];
  /** Existence premises the profile adds (non-empty terms only). */
  assumptions: string[];
  conclusion: string;
}

export function printFol(arg: Argument, profile: Profile, symbols: Symbols = "unicode"): FolArgument {
  const shape = shapeOf(arg);
  const map = letters(arg, "SaP", shape.ok ? shape.shape : undefined);
  const one = (p: Proposition) => printFormula(p.form, map[p.subject] ?? "?", map[p.predicate] ?? "?", profile, symbols);
  const y = SYMBOLS[symbols];
  const space = symbols === "unicode" ? " " : "";
  const terms = [...new Set([...arg.premises, arg.conclusion].flatMap((p) => [p.subject, p.predicate]))];
  return {
    letters: map,
    premises: arg.premises.map(one),
    assumptions: profile === "nonempty" ? terms.map((t) => `${y.some}${space}${map[t] ?? "?"}x`) : [],
    conclusion: one(arg.conclusion),
  };
}

// ---------- parsing ----------

export type Formula =
  | { k: "atom"; pred: string; v: string }
  | { k: "not"; a: Formula }
  | { k: "and" | "or" | "imp" | "iff"; a: Formula; b: Formula }
  | { k: "all" | "some"; v: string; a: Formula };

export class FolError extends Error {
  constructor(
    message: string,
    /** 1-based column. */
    public column: number,
  ) {
    super(message);
  }
}

type Tok =
  | { t: "(" | ")" | "not" | "and" | "or" | "imp" | "iff"; at: number }
  | { t: "q"; q: "all" | "some"; v: string; at: number }
  | { t: "atom"; pred: string; v: string; at: number };

const WORDS: [RegExp, "not" | "and" | "or" | "imp" | "iff"][] = [
  [/^(?:¬|~|!|\\neg\b|\\lnot\b|not\b)/, "not"],
  [/^(?:∧|&|\^|\/\\|\\land\b|\\wedge\b|and\b)/, "and"],
  [/^(?:∨|\||\\\/|\\lor\b|\\vee\b|or\b)/, "or"],
  [/^(?:↔|<->|<=>|\\leftrightarrow\b|\\iff\b|\\equiv\b|≡|iff\b)/, "iff"],
  [/^(?:→|->|=>|⊃|>|\\to\b|\\rightarrow\b|\\supset\b|\\implies\b)/, "imp"],
];

function tokenize(text: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const VAR = "([s-z])(?:\\s*[.:])?";
  while (i < text.length) {
    const rest = text.slice(i);
    const ws = /^(?:\s|\\,|\\;|\\ )+/.exec(rest);
    if (ws) {
      i += ws[0].length;
      continue;
    }
    if (rest[0] === "(" || rest[0] === ")") {
      out.push({ t: rest[0], at: i });
      i++;
      continue;
    }
    const q = new RegExp(`^(∀|∃|\\\\forall\\b|\\\\exists\\b|(?:forall|all|every|exists|some)\\b)\\s*${VAR}`).exec(rest);
    if (q) {
      const word = q[1] as string;
      const kind = /∀|forall|all|every/.test(word) ? "all" : "some";
      out.push({ t: "q", q: kind, v: q[2] as string, at: i });
      i += q[0].length;
      continue;
    }
    if (/^(?:∀|∃|\\forall|\\exists|forall\b|exists\b)/.test(rest)) {
      throw new FolError("A quantifier needs a variable from s to z after it, such as ∀x.", i + 1);
    }
    const word = WORDS.find(([re]) => re.test(rest));
    if (word) {
      out.push({ t: word[1], at: i });
      i += (word[0].exec(rest) as RegExpExecArray)[0].length;
      continue;
    }
    // A lone v between formulas is "or".
    const prev = out[out.length - 1];
    if (/^v(?![a-z])/.test(rest) && prev && (prev.t === "atom" || prev.t === ")")) {
      out.push({ t: "or", at: i });
      i++;
      continue;
    }
    const atom = /^([A-Z])(?:\(\s*([a-z](?:\s*,\s*[a-z])*)\s*\)|([a-z]*))/.exec(rest);
    if (atom) {
      const args = (atom[2] ?? atom[3] ?? "").split(/[\s,]+/).join("").split("");
      if (args.length === 0) {
        throw new FolError(`${atom[1]} needs a variable, as in ${atom[1]}x. Sentence letters aren’t categorical.`, i + 1);
      }
      if (args.length > 1) {
        throw new FolError(
          `${atom[0]} relates ${args.length} things. Syllogistic only has one-place predicates, so it can’t express relations.`,
          i + 1,
        );
      }
      const v = args[0] as string;
      if (v < "s") {
        throw new FolError(
          `${v} is a name. Use variables s to z; singular propositions come in a later version.`,
          i + atom[0].length,
        );
      }
      out.push({ t: "atom", pred: atom[1] as string, v, at: i });
      i += atom[0].length;
      continue;
    }
    throw new FolError(`Unexpected “${rest[0]}”.`, i + 1);
  }
  return out;
}

export function parseFormula(text: string): Formula {
  const toks = tokenize(text);
  let pos = 0;
  const peek = () => toks[pos];
  const end = text.length + 1;
  const col = () => (peek()?.at ?? text.length) + 1;

  function binary(kind: "iff" | "or" | "and", next: () => Formula): Formula {
    let left = next();
    while (peek()?.t === kind) {
      pos++;
      left = { k: kind, a: left, b: next() };
    }
    return left;
  }
  const iff = (): Formula => binary("iff", imp);
  function imp(): Formula {
    const left = or();
    if (peek()?.t === "imp") {
      pos++;
      return { k: "imp", a: left, b: imp() };
    }
    return left;
  }
  const or = (): Formula => binary("or", and);
  const and = (): Formula => binary("and", unary);
  function unary(): Formula {
    const tok = peek();
    if (!tok) throw new FolError("The formula ends too soon.", end);
    pos++;
    switch (tok.t) {
      case "not":
        return { k: "not", a: unary() };
      case "q":
        return { k: tok.q, v: tok.v, a: unary() };
      case "atom":
        return { k: "atom", pred: tok.pred, v: tok.v };
      case "(": {
        const inner = iff();
        if (peek()?.t !== ")") throw new FolError("This bracket is never closed.", tok.at + 1);
        pos++;
        return inner;
      }
      default:
        throw new FolError("Expected a formula here.", tok.at + 1);
    }
  }
  const f = iff();
  if (pos < toks.length) throw new FolError(peek()?.t === ")" ? "This bracket was never opened." : "Expected an operator here.", col());
  const free = freeVariables(f);
  if (free.length > 0) {
    throw new FolError(`${free.join(", ")} ${free.length === 1 ? "is" : "are"} free. Bind every variable with a quantifier.`, 1);
  }
  return f;
}

function freeVariables(f: Formula, bound: string[] = []): string[] {
  switch (f.k) {
    case "atom":
      return bound.includes(f.v) ? [] : [f.v];
    case "not":
      return freeVariables(f.a, bound);
    case "all":
    case "some":
      return freeVariables(f.a, [...bound, f.v]);
    default:
      return [...new Set([...freeVariables(f.a, bound), ...freeVariables(f.b, bound)])];
  }
}

export function predicatesOf(f: Formula): string[] {
  switch (f.k) {
    case "atom":
      return [f.pred];
    case "not":
    case "all":
    case "some":
      return predicatesOf(f.a);
    default:
      return [...new Set([...predicatesOf(f.a), ...predicatesOf(f.b)])].sort();
  }
}

/** Truth in a model; the domain has one individual per inhabited region. */
export function evaluate(f: Formula, model: Model, env: Record<string, number> = {}): boolean {
  switch (f.k) {
    case "atom": {
      const i = model.terms.indexOf(f.pred);
      const r = env[f.v];
      return i >= 0 && r !== undefined && (r >> i) % 2 === 1;
    }
    case "not":
      return !evaluate(f.a, model, env);
    case "and":
      return evaluate(f.a, model, env) && evaluate(f.b, model, env);
    case "or":
      return evaluate(f.a, model, env) || evaluate(f.b, model, env);
    case "imp":
      return !evaluate(f.a, model, env) || evaluate(f.b, model, env);
    case "iff":
      return evaluate(f.a, model, env) === evaluate(f.b, model, env);
    case "all":
    case "some": {
      const domain = model.inhabited.flatMap((on, r) => (on ? [r] : []));
      const test = (r: number) => evaluate(f.a, model, { ...env, [f.v]: r });
      return f.k === "all" ? domain.every(test) : domain.some(test);
    }
  }
}

export const MAX_PREDICATES = 4;

function* domainModels(preds: string[]): Generator<Model> {
  if (preds.length > MAX_PREDICATES) {
    throw new FolError(`At most ${MAX_PREDICATES} predicate letters; this has ${preds.length}.`, 1);
  }
  for (const m of models(preds)) if (m.inhabited.some(Boolean)) yield m;
}

export interface Match {
  form: Form;
  subject: string;
  predicate: string;
}

/** The categorical propositions (over this formula's predicates) equivalent to it on the profile. */
export function recognise(f: Formula, profile: Profile): Match[] {
  const preds = predicatesOf(f);
  const all = [...domainModels(preds)];
  const truth = all.map((m) => evaluate(f, m));
  const out: Match[] = [];
  for (const s of preds) {
    for (const p of preds) {
      if (s === p) continue;
      for (const form of FORMS) {
        const prop: Proposition = { form, subject: s, predicate: p };
        const same = all.every((m, i) => {
          if (profile === "nonempty" && !(nonEmpty(m, s) && nonEmpty(m, p))) return true;
          return holds(prop, m, profile) === truth[i];
        });
        if (same) out.push({ form, subject: s, predicate: p });
      }
    }
  }
  return out;
}

export interface FolLine {
  line: number;
  text: string;
  conclusion: boolean;
  result: { ok: true; formula: Formula } | { ok: false; error: FolError };
}

export function parseFolLines(text: string): FolLine[] {
  const out: FolLine[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    let t = raw.trim();
    if (!t) return;
    const marker = /^(?:∴|⊢|\|-|\\therefore\b|(?:therefore|so|hence|thus)\b,?)\s*/i.exec(t);
    if (marker) t = t.slice(marker[0].length);
    let result: FolLine["result"];
    try {
      result = { ok: true, formula: parseFormula(t) };
    } catch (e) {
      result = { ok: false, error: e instanceof FolError ? e : new FolError(String(e), 1) };
    }
    out.push({ line: i + 1, text: t, conclusion: marker !== null, result });
  });
  if (out.length > 0 && !out.some((l) => l.conclusion)) (out[out.length - 1] as FolLine).conclusion = true;
  return out;
}

export type FolVerdict = { valid: true } | { valid: false; counterexample: Model };

/** Validity in first-order logic of premises ⊢ conclusion. */
export function checkFol(premises: Formula[], conclusion: Formula): FolVerdict {
  const preds = [...new Set([...premises, conclusion].flatMap(predicatesOf))].sort();
  for (const m of domainModels(preds)) {
    if (premises.every((p) => evaluate(p, m)) && !evaluate(conclusion, m)) return { valid: false, counterexample: m };
  }
  return { valid: true };
}

/**
 * The formulas as a categorical argument in SaP letters, if each one is
 * equivalent to a categorical proposition on the modern profile. Prefers the
 * reading whose subject comes first in the formula.
 */
export function folToLetters(lines: { formula: Formula; text: string }[]): string | undefined {
  const out: string[] = [];
  for (const { formula, text } of lines) {
    const matches = recognise(formula, "modern");
    if (matches.length === 0) return undefined;
    const first = [...matches].sort((a, b) => text.indexOf(a.subject) - text.indexOf(b.subject))[0] as Match;
    out.push(`${first.subject}${first.form.toLowerCase()}${first.predicate}`);
  }
  if (out.length < 2) return undefined;
  const last = out.pop() as string;
  return [...out, `∴ ${last}`].join("\n");
}
