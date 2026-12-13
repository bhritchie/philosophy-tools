/**
 * The tool's toy language of first-order arithmetic: a lenient parser for what
 * people type, and a canonical printer that gives the exact string of symbols
 * that gets coded.
 *
 * Terms:    numerals 0 1 2 … (decimal, primitive), variables x y z with primes,
 *           S t, (t + s), (t × s), d(t)
 * Formulas: t = s, P(t, …), ¬A, (A ∧ B), (A ∨ B), (A → B), (A ↔ B), ∀x A, ∃x A
 *
 * The canonical string brackets every binary connective, + and ×. Variables and
 * predicate letters are single tokens here ("x′′"); a coding with a finite
 * alphabet spells them out as a letter followed by primes.
 */

export type Term =
  | { k: "num"; n: bigint }
  | { k: "var"; name: string }
  | { k: "S"; t: Term }
  | { k: "+" | "×"; l: Term; r: Term }
  | { k: "d"; t: Term };

export type Binary = "∧" | "∨" | "→" | "↔";

export type Formula =
  | { k: "="; l: Term; r: Term }
  | { k: "pred"; name: string; args: Term[] }
  | { k: "¬"; f: Formula }
  | { k: Binary; l: Formula; r: Formula }
  | { k: "∀" | "∃"; v: string; f: Formula };

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string; column: number };

export const VARIABLE_LETTERS = ["x", "y", "z"] as const;
export const PREDICATE_LETTERS = ["P", "Q", "R"] as const;
export const PRIME = "′";

type TokKind =
  | "¬"
  | Binary
  | "∀"
  | "∃"
  | "="
  | "("
  | ")"
  | ","
  | "S"
  | "+"
  | "×"
  | "d"
  | "num"
  | "var"
  | "pred"
  | "end";

interface Tok {
  kind: TokKind;
  text: string;
  column: number;
}

class ParseError extends Error {
  constructor(
    message: string,
    readonly column: number,
  ) {
    super(message);
  }
}

const ALIASES: [string, TokKind][] = [
  ["<->", "↔"],
  ["->", "→"],
  ["/\\", "∧"],
  ["\\/", "∨"],
  ["↔", "↔"],
  ["→", "→"],
  ["⊃", "→"],
  ["∧", "∧"],
  ["&", "∧"],
  ["∨", "∨"],
  ["|", "∨"],
  ["¬", "¬"],
  ["~", "¬"],
  ["!", "¬"],
  ["∀", "∀"],
  ["∃", "∃"],
  ["=", "="],
  ["(", "("],
  [")", ")"],
  [",", ","],
  ["S", "S"],
  ["+", "+"],
  ["×", "×"],
  ["*", "×"],
  ["·", "×"],
  ["d", "d"],
];

function isPrimeMark(c: string | undefined): boolean {
  return c === "′" || c === "'";
}

function lex(text: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  outer: while (i < text.length) {
    const c = text[i] as string;
    const column = i + 1;
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    // ASCII quantifiers: A or E directly before a variable letter.
    if ((c === "A" || c === "E") && /[xyz]/.test(text[i + 1] ?? "")) {
      toks.push({ kind: c === "A" ? "∀" : "∃", text: c, column });
      i++;
      continue;
    }
    for (const [alias, kind] of ALIASES) {
      if (text.startsWith(alias, i)) {
        toks.push({ kind, text: alias, column });
        i += alias.length;
        continue outer;
      }
    }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < text.length && /[0-9]/.test(text[j] as string)) j++;
      toks.push({ kind: "num", text: text.slice(i, j), column });
      i = j;
      continue;
    }
    if (/[xyzPQR]/.test(c)) {
      let j = i + 1;
      while (isPrimeMark(text[j])) j++;
      const name = c + PRIME.repeat(j - i - 1);
      toks.push({ kind: /[xyz]/.test(c) ? "var" : "pred", text: name, column });
      i = j;
      continue;
    }
    if (isPrimeMark(c)) throw new ParseError("A prime mark must follow a variable (x, y, z) or a predicate letter (P, Q, R).", column);
    throw new ParseError(`“${c}” is not a symbol of the language.`, column);
  }
  toks.push({ kind: "end", text: "", column: text.length + 1 });
  return toks;
}

const NAMES: Partial<Record<TokKind, string>> = {
  end: "the end of the formula",
  ")": "“)”",
  "(": "“(”",
  "=": "“=”",
};

class Parser {
  pos = 0;
  /** The error that got furthest, for reporting after backtracking. */
  best: ParseError | undefined;

  constructor(private readonly toks: Tok[]) {}

  peek(): Tok {
    return this.toks[this.pos] as Tok;
  }

  next(): Tok {
    const t = this.peek();
    if (t.kind !== "end") this.pos++;
    return t;
  }

  fail(message: string, tok: Tok = this.peek()): never {
    const err = new ParseError(message, tok.column);
    if (!this.best || err.column >= this.best.column) this.best = err;
    throw err;
  }

  expect(kind: TokKind): Tok {
    const t = this.peek();
    if (t.kind !== kind) this.fail(`Expected ${NAMES[kind] ?? `“${kind}”`} here.`);
    return this.next();
  }

  attempt<T>(fn: () => T): T | undefined {
    const start = this.pos;
    try {
      return fn();
    } catch (e) {
      if (!(e instanceof ParseError)) throw e;
      this.pos = start;
      return undefined;
    }
  }

  formula(): Formula {
    const l = this.implication();
    if (this.peek().kind === "↔") {
      this.next();
      return { k: "↔", l, r: this.formula() };
    }
    return l;
  }

  implication(): Formula {
    const l = this.disjunction();
    if (this.peek().kind === "→") {
      this.next();
      return { k: "→", l, r: this.implication() };
    }
    return l;
  }

  disjunction(): Formula {
    let l = this.conjunction();
    while (this.peek().kind === "∨") {
      this.next();
      l = { k: "∨", l, r: this.conjunction() };
    }
    return l;
  }

  conjunction(): Formula {
    let l = this.unary();
    while (this.peek().kind === "∧") {
      this.next();
      l = { k: "∧", l, r: this.unary() };
    }
    return l;
  }

  unary(): Formula {
    const t = this.peek();
    if (t.kind === "¬") {
      this.next();
      return { k: "¬", f: this.unary() };
    }
    if (t.kind === "∀" || t.kind === "∃") {
      this.next();
      const v = this.peek();
      if (v.kind !== "var") this.fail("A quantifier must be followed by a variable (x, y, z).");
      this.next();
      return { k: t.kind, v: v.text, f: this.unary() };
    }
    if (t.kind === "pred") {
      this.next();
      this.expect("(");
      const args = [this.term()];
      while (this.peek().kind === ",") {
        this.next();
        args.push(this.term());
      }
      this.expect(")");
      return { k: "pred", name: t.text, args };
    }
    if (t.kind === "(") {
      const atom = this.attempt(() => this.equation());
      if (atom) return atom;
      this.next();
      const f = this.formula();
      this.expect(")");
      return f;
    }
    if (t.kind === "end") this.fail("The formula is incomplete.");
    return this.equation();
  }

  equation(): Formula {
    const l = this.term();
    this.expect("=");
    return { k: "=", l, r: this.term() };
  }

  term(): Term {
    let l = this.product();
    while (this.peek().kind === "+") {
      this.next();
      l = { k: "+", l, r: this.product() };
    }
    return l;
  }

  product(): Term {
    let l = this.successor();
    while (this.peek().kind === "×") {
      this.next();
      l = { k: "×", l, r: this.successor() };
    }
    return l;
  }

  successor(): Term {
    const t = this.next();
    switch (t.kind) {
      case "S":
        return { k: "S", t: this.successor() };
      case "num":
        return { k: "num", n: BigInt(t.text) };
      case "var":
        return { k: "var", name: t.text };
      case "d": {
        this.expect("(");
        const inner = this.term();
        this.expect(")");
        return { k: "d", t: inner };
      }
      case "(": {
        const inner = this.term();
        this.expect(")");
        return inner;
      }
      case "end":
        return this.fail("The formula is incomplete.", t);
      default:
        return this.fail(`Expected a term (a numeral, a variable, S, d or “(”) but found “${t.text}”.`, t);
    }
  }
}

function run<T>(text: string, fn: (p: Parser) => T): Parsed<T> {
  let p: Parser | undefined;
  try {
    p = new Parser(lex(text));
    const value = fn(p);
    if (p.peek().kind !== "end") p.fail(`Unexpected “${p.peek().text}”.`);
    return { ok: true, value };
  } catch (e) {
    if (!(e instanceof ParseError)) throw e;
    const err = p?.best && p.best.column > e.column ? p.best : e;
    return { ok: false, error: err.message, column: err.column };
  }
}

export function parseFormula(text: string): Parsed<Formula> {
  if (text.trim() === "") return { ok: false, error: "Type a formula.", column: 1 };
  return run(text, (p) => p.formula());
}

export function parseTerm(text: string): Parsed<Term> {
  if (text.trim() === "") return { ok: false, error: "Type a term.", column: 1 };
  return run(text, (p) => p.term());
}

/** The canonical tokens of a term. Numerals are spelled digit by digit. */
export function termTokens(t: Term): string[] {
  switch (t.k) {
    case "num":
      return [...t.n.toString()];
    case "var":
      return [t.name];
    case "S":
      return ["S", ...termTokens(t.t)];
    case "d":
      return ["d", "(", ...termTokens(t.t), ")"];
    default:
      return ["(", ...termTokens(t.l), t.k, ...termTokens(t.r), ")"];
  }
}

/** The canonical tokens of a formula: the string of symbols that gets coded. */
export function formulaTokens(f: Formula): string[] {
  switch (f.k) {
    case "=":
      return [...termTokens(f.l), "=", ...termTokens(f.r)];
    case "pred":
      return [f.name, "(", ...f.args.flatMap((a, i) => (i === 0 ? termTokens(a) : [",", ...termTokens(a)])), ")"];
    case "¬":
      return ["¬", ...formulaTokens(f.f)];
    case "∀":
    case "∃":
      return [f.k, f.v, ...formulaTokens(f.f)];
    default:
      return ["(", ...formulaTokens(f.l), f.k, ...formulaTokens(f.r), ")"];
  }
}

const SPACED = new Set(["=", "+", "×", "∧", "∨", "→", "↔"]);
const WORDISH = /^[0-9xyzPQRSd]/;

/** Tokens as readable text: spaces around binary signs, after commas and between a quantified variable and a word. */
export function spaced(tokens: readonly string[]): string {
  let out = "";
  tokens.forEach((tok, i) => {
    const prev = tokens[i - 1];
    const beforePrev = tokens[i - 2];
    if (SPACED.has(tok)) out += ` ${tok} `;
    else if (prev === ",") out += ` ${tok}`;
    else if (prev !== undefined && /^[xyz]/.test(prev) && (beforePrev === "∀" || beforePrev === "∃") && WORDISH.test(tok))
      out += ` ${tok}`;
    else out += tok;
  });
  return out.trim().replace(/ {2,}/g, " ");
}

export function showFormula(f: Formula): string {
  return spaced(formulaTokens(f));
}

export function showTerm(t: Term): string {
  return spaced(termTokens(t));
}

export function sameFormula(a: Formula, b: Formula): boolean {
  return formulaTokens(a).join(" ") === formulaTokens(b).join(" ");
}

function termVars(t: Term, out: Set<string>): void {
  switch (t.k) {
    case "num":
      return;
    case "var":
      out.add(t.name);
      return;
    case "S":
    case "d":
      termVars(t.t, out);
      return;
    default:
      termVars(t.l, out);
      termVars(t.r, out);
  }
}

/** The free variables of a formula. */
export function freeVariables(f: Formula): Set<string> {
  const out = new Set<string>();
  switch (f.k) {
    case "=":
      termVars(f.l, out);
      termVars(f.r, out);
      break;
    case "pred":
      for (const a of f.args) termVars(a, out);
      break;
    case "¬":
      return freeVariables(f.f);
    case "∀":
    case "∃": {
      const inner = freeVariables(f.f);
      inner.delete(f.v);
      return inner;
    }
    default:
      for (const v of freeVariables(f.l)) out.add(v);
      for (const v of freeVariables(f.r)) out.add(v);
  }
  return out;
}

function substTerm(t: Term, v: string, by: Term): Term {
  switch (t.k) {
    case "num":
      return t;
    case "var":
      return t.name === v ? by : t;
    case "S":
    case "d":
      return { k: t.k, t: substTerm(t.t, v, by) };
    default:
      return { k: t.k, l: substTerm(t.l, v, by), r: substTerm(t.r, v, by) };
  }
}

/**
 * Put a term in for the free occurrences of a variable. The tool only
 * substitutes numerals and d(x) for x, so no variable can be captured.
 */
export function substitute(f: Formula, v: string, by: Term): Formula {
  switch (f.k) {
    case "=":
      return { k: "=", l: substTerm(f.l, v, by), r: substTerm(f.r, v, by) };
    case "pred":
      return { k: "pred", name: f.name, args: f.args.map((a) => substTerm(a, v, by)) };
    case "¬":
      return { k: "¬", f: substitute(f.f, v, by) };
    case "∀":
    case "∃":
      return f.v === v ? f : { k: f.k, v: f.v, f: substitute(f.f, v, by) };
    default:
      return { k: f.k, l: substitute(f.l, v, by), r: substitute(f.r, v, by) };
  }
}

/**
 * The value of a closed term, or undefined if it has a variable. `d` is
 * evaluated with the given diagonal function.
 */
export function evaluateTerm(t: Term, diag: (n: bigint) => bigint): bigint | undefined {
  switch (t.k) {
    case "num":
      return t.n;
    case "var":
      return undefined;
    case "S": {
      const n = evaluateTerm(t.t, diag);
      return n === undefined ? undefined : n + 1n;
    }
    case "d": {
      const n = evaluateTerm(t.t, diag);
      return n === undefined ? undefined : diag(n);
    }
    default: {
      const l = evaluateTerm(t.l, diag);
      const r = evaluateTerm(t.r, diag);
      if (l === undefined || r === undefined) return undefined;
      return t.k === "+" ? l + r : l * r;
    }
  }
}

/**
 * The truth value of a closed formula without quantifiers or predicate
 * letters; undefined for anything else.
 */
export function evaluate(f: Formula, diag: (n: bigint) => bigint): boolean | undefined {
  switch (f.k) {
    case "=": {
      const l = evaluateTerm(f.l, diag);
      const r = evaluateTerm(f.r, diag);
      return l === undefined || r === undefined ? undefined : l === r;
    }
    case "¬": {
      const v = evaluate(f.f, diag);
      return v === undefined ? undefined : !v;
    }
    case "∧":
    case "∨":
    case "→":
    case "↔": {
      const l = evaluate(f.l, diag);
      const r = evaluate(f.r, diag);
      if (l === undefined || r === undefined) return undefined;
      if (f.k === "∧") return l && r;
      if (f.k === "∨") return l || r;
      if (f.k === "→") return !l || r;
      return l === r;
    }
    default:
      return undefined;
  }
}
