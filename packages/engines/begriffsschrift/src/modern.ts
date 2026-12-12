/**
 * Modern notation: a parser for ASCII and Unicode first- and second-order
 * formulas, and printers that keep track of which Frege node each piece of
 * text came from.
 */
import { type Letter, type Modern, type ModernTerm, type Reading, type ReadingTerm, breathing, display, gothic } from "./model";

export interface ParseError {
  message: string;
  /** 1-based column of the problem. */
  column: number;
}

export type ParseResult = { ok: true; formula: Modern } | { ok: false; error: ParseError };

type Op = "lp" | "rp" | "lb" | "rb" | "comma" | "not" | "and" | "or" | "imp" | "iff" | "eq" | "neq" | "equiv" | "all" | "some" | "dot";

type Token = { t: Op; col: number; raw: string } | { t: "word"; col: number; raw: string; names: string[] } | { t: "end"; col: number; raw: string };

const SYMBOLS: [string, Op][] = [
  ["<->", "iff"],
  ["<=>", "iff"],
  ["->", "imp"],
  ["=>", "imp"],
  ["/\\", "and"],
  ["\\/", "or"],
  ["!=", "neq"],
  ["==", "equiv"],
  ["↔", "iff"],
  ["≡", "equiv"],
  ["→", "imp"],
  ["⊃", "imp"],
  [">", "imp"],
  ["∧", "and"],
  ["&", "and"],
  ["∨", "or"],
  ["|", "or"],
  ["¬", "not"],
  ["~", "not"],
  ["!", "not"],
  ["≠", "neq"],
  ["=", "eq"],
  ["∀", "all"],
  ["∃", "some"],
  ["(", "lp"],
  ["{", "lb"],
  ["}", "rb"],
  [")", "rp"],
  [",", "comma"],
  [".", "dot"],
  [":", "dot"],
];

const KEYWORDS: Record<string, Op> = {
  all: "all",
  forall: "all",
  some: "some",
  exists: "some",
  not: "not",
  and: "and",
  or: "or",
  iff: "iff",
};

const LETTER = /\p{L}/u;
const MARK = /[0-9′'₀-₉]/u;

class Failure extends Error {
  constructor(
    message: string,
    readonly column: number,
  ) {
    super(message);
  }
}

function tokenize(input: string): Token[] {
  const chars = Array.from(input);
  const tokens: Token[] = [];
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i] as string;
    const col = i + 1;
    if (/\s/u.test(ch)) {
      i++;
      continue;
    }
    if (LETTER.test(ch)) {
      const names: string[] = [];
      let raw = "";
      while (i < chars.length && LETTER.test(chars[i] as string)) {
        let name = chars[i++] as string;
        while (i < chars.length && MARK.test(chars[i] as string)) name += chars[i++];
        names.push(name);
        raw += name;
      }
      const keyword = KEYWORDS[raw.toLowerCase()];
      tokens.push(keyword ? { t: keyword, col, raw } : { t: "word", col, raw, names });
      continue;
    }
    const rest = chars.slice(i, i + 3).join("");
    const match = SYMBOLS.find(([s]) => rest.startsWith(s));
    if (!match) throw new Failure(`Unexpected character “${ch}”.`, col);
    tokens.push({ t: match[1], col, raw: match[0] });
    i += Array.from(match[0]).length;
  }
  tokens.push({ t: "end", col: chars.length + 1, raw: "" });
  return tokens;
}

const STARTS_FORMULA = new Set<Token["t"]>(["word", "lp", "lb", "not", "all", "some"]);

function isLower(name: string): boolean {
  return /^\p{Ll}/u.test(name);
}

class Parser {
  private i = 0;
  constructor(private readonly tokens: Token[]) {}

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.i + offset, this.tokens.length - 1)] as Token;
  }

  private next(): Token {
    const tok = this.peek();
    this.i++;
    return tok;
  }

  private expect(t: Token["t"], what: string): Token {
    const tok = this.peek();
    if (tok.t !== t) throw new Failure(`Expected ${what}${tok.t === "end" ? " before the end" : ` but found “${tok.raw}”`}.`, tok.col);
    return this.next();
  }

  parse(): Modern {
    if (this.peek().t === "end") throw new Failure("Type a formula.", 1);
    const f = this.iff();
    const tok = this.peek();
    if (tok.t === "rp") throw new Failure("This closing bracket has no matching opening bracket.", tok.col);
    if (tok.t !== "end") throw new Failure(`Unexpected “${tok.raw}”. Is an operator missing?`, tok.col);
    return f;
  }

  private iff(): Modern {
    let l = this.imp();
    // ↔, or = between formulas (as in Grundgesetze), is the biconditional;
    // ≡ between formulas is Frege's identity of content (§8, proposition 68).
    while (this.peek().t === "iff" || this.peek().t === "equiv" || this.peek().t === "eq") {
      const op = this.next().t;
      l = { k: op === "equiv" ? "same" : "iff", l, r: this.imp() };
    }
    return l;
  }

  private imp(): Modern {
    const l = this.or();
    if (this.peek().t !== "imp") return l;
    this.next();
    return { k: "imp", l, r: this.imp() };
  }

  private or(): Modern {
    let l = this.and();
    for (;;) {
      const tok = this.peek();
      if (tok.t !== "or" && !(tok.t === "word" && tok.raw === "v")) return l;
      this.next();
      l = { k: "or", l, r: this.and() };
    }
  }

  private and(): Modern {
    let l = this.unary();
    while (this.peek().t === "and") {
      this.next();
      l = { k: "and", l, r: this.unary() };
    }
    return l;
  }

  private variable(): string {
    const tok = this.peek();
    if (tok.t !== "word") throw new Failure("A quantifier needs a variable, such as x or F.", tok.col);
    const v = tok.names[0] as string;
    if (tok.names.length > 1) {
      // ∀xFx: the variable is the first letter and the rest is the formula.
      const names = tok.names.slice(1);
      this.tokens[this.i] = { t: "word", col: tok.col + Array.from(v).length, raw: names.join(""), names };
      return v;
    }
    this.next();
    if (this.peek().t === "dot") this.next();
    return v;
  }

  private quantified(k: "all" | "some", v: string): Modern {
    const tok = this.peek();
    if (!STARTS_FORMULA.has(tok.t)) throw new Failure(`Expected a formula after the quantifier.`, tok.col);
    return { k, v, f: this.unary() };
  }

  private unary(): Modern {
    const tok = this.peek();
    switch (tok.t) {
      case "not":
        this.next();
        if (!STARTS_FORMULA.has(this.peek().t)) throw new Failure("Expected a formula after the negation sign.", this.peek().col);
        return { k: "not", f: this.unary() };
      case "all":
      case "some":
        this.next();
        return this.quantified(tok.t, this.variable());
      case "lp": {
        const q = this.bracketQuantifier();
        if (q) return q;
        this.next();
        const f = this.iff();
        const close = this.peek();
        if (close.t !== "rp") throw new Failure(`This bracket is never closed.`, tok.col);
        this.next();
        return f;
      }
      case "word":
        return this.atom();
      case "lb":
        return this.identity(this.term(), tok.col);
      case "end":
        throw new Failure("The formula stops too early.", tok.col);
      default:
        throw new Failure(`Unexpected “${tok.raw}”.`, tok.col);
    }
  }

  /** (x)Fx for ∀x Fx, and (∃x) or (Ex) for ∃x, as in Quine and older textbooks. */
  private bracketQuantifier(): Modern | undefined {
    const a = this.peek(1);
    const b = this.peek(2);
    const c = this.peek(3);
    if (a.t === "some" && b.t === "word" && b.names.length === 1 && c.t === "rp") {
      this.i += 4;
      return this.quantified("some", b.names[0] as string);
    }
    if (a.t === "word" && b.t === "rp" && STARTS_FORMULA.has(c.t)) {
      if (a.names.length === 1 && isLower(a.names[0] as string)) {
        this.i += 3;
        return this.quantified("all", a.names[0] as string);
      }
      if (a.names.length === 2 && a.names[0] === "E") {
        this.i += 3;
        return this.quantified("some", a.names[1] as string);
      }
    }
    return undefined;
  }

  private name(what: string): string {
    const tok = this.peek();
    if (tok.t !== "word" || tok.names.length !== 1) {
      throw new Failure(`Expected ${what}${tok.t === "end" ? "" : ` but found “${tok.raw}”`}.`, tok.col);
    }
    this.next();
    return tok.names[0] as string;
  }

  /** A name, or an extension {x : φ} (also written {x | φ}). */
  private term(): ModernTerm {
    const tok = this.peek();
    if (tok.t !== "lb") return this.name("a name or an extension {x : …}");
    this.next();
    const v = this.peek();
    if (v.t !== "word" || v.names.length !== 1) throw new Failure("An extension needs one variable: {x : Fx}.", v.col);
    this.next();
    const sep = this.peek();
    if (sep.t !== "dot" && sep.t !== "or") throw new Failure("Separate the variable from the condition with “:” or “|”.", sep.col);
    this.next();
    const f = this.iff();
    this.expect("rb", "a closing brace");
    return { k: "ext", v: v.names[0] as string, f, column: tok.col };
  }

  private identity(l: ModernTerm, col: number): Modern {
    const sign = this.peek();
    if (sign.t !== "eq" && sign.t !== "neq" && sign.t !== "equiv") {
      throw new Failure("An extension can only stand in an identity, such as {x : Fx} = {x : Gx}.", col);
    }
    this.next();
    const eq: Modern = { k: "eq", l, r: this.term() };
    return sign.t === "neq" ? { k: "not", f: eq } : eq;
  }

  private atom(): Modern {
    const tok = this.next() as Extract<Token, { t: "word" }>;
    if (tok.names.length > 1) return { k: "atom", pred: tok.names[0] as string, args: tok.names.slice(1) };
    const name = tok.names[0] as string;
    const after = this.peek();
    if (after.t === "eq" || after.t === "neq" || (after.t === "equiv" && isLower(name))) {
      if (!isLower(name)) throw new Failure("Identity holds between names, written with lower-case letters: a = b.", tok.col);
      return this.identity(name, tok.col);
    }
    if (after.t === "lp") {
      this.next();
      const args = [this.name("a name")];
      while (this.peek().t === "comma") {
        this.next();
        args.push(this.name("a name"));
      }
      this.expect("rp", "a closing bracket");
      return { k: "atom", pred: name, args };
    }
    return { k: "atom", pred: name, args: [] };
  }
}

/** Parse a modern formula. Errors carry the column they were found at. */
export function parseModern(input: string): ParseResult {
  try {
    return { ok: true, formula: new Parser(tokenize(input)).parse() };
  } catch (e) {
    if (e instanceof Failure) return { ok: false, error: { message: e.message, column: e.column } };
    throw e;
  }
}

/** A modern formula with bound letters marked and no Frege references, for printing. */
export function readingOf(m: Modern, bound: ReadonlySet<string> = new Set()): Reading {
  const letter = (name: string): Letter => ({ name, bound: bound.has(name) });
  switch (m.k) {
    case "atom":
      return { ref: "", k: "atom", pred: letter(m.pred), args: m.args.map(letter) };
    case "eq": {
      const term = (t: ModernTerm): ReadingTerm =>
        typeof t === "string" ? letter(t) : { k: "ext", ref: "", v: t.v, f: readingOf(t.f, new Set([...bound, t.v])) };
      return { ref: "", k: "eq", l: term(m.l), r: term(m.r) };
    }
    case "not":
      return { ref: "", k: "not", f: readingOf(m.f, bound) };
    case "all":
    case "some":
      return { ref: "", k: m.k, v: m.v, f: readingOf(m.f, new Set([...bound, m.v])) };
    default:
      return { ref: "", k: m.k, l: readingOf(m.l, bound), r: readingOf(m.r, bound) };
  }
}

/** A piece of printed text and the Frege nodes it belongs to, outermost first. */
export interface Segment {
  text: string;
  refs: string[];
}

/** unicode and ascii print modern letters; frege prints bound letters in Gothic and value-range letters in Greek, as on the diagram. */
export type ModernStyle = "unicode" | "ascii" | "frege";

const SIGNS: Record<ModernStyle, Record<"not" | "and" | "or" | "imp" | "iff" | "same" | "all" | "some" | "neq", string>> = {
  unicode: { not: "¬", and: " ∧ ", or: " ∨ ", imp: " → ", iff: " ↔ ", same: " ≡ ", all: "∀", some: "∃", neq: " ≠ " },
  frege: { not: "¬", and: " ∧ ", or: " ∨ ", imp: " → ", iff: " ↔ ", same: " ≡ ", all: "∀", some: "∃", neq: " ≠ " },
  ascii: { not: "~", and: " & ", or: " v ", imp: " -> ", iff: " <-> ", same: " == ", all: "all ", some: "some ", neq: " != " },
};

const PREC = { iff: 1, same: 1, imp: 2, or: 3, and: 4 } as const;

function precedence(r: Reading): number {
  if (r.k in PREC) return PREC[r.k as keyof typeof PREC];
  return r.k === "atom" || r.k === "eq" ? 6 : 5;
}

function atomText(pred: Letter, args: Letter[], nm: (l: Letter) => string): string {
  if (args.length === 0) return nm(pred);
  const compact = /^\p{Lu}$/u.test(pred.name) && args.every((a) => Array.from(a.name).length === 1);
  return compact ? nm(pred) + args.map(nm).join("") : `${nm(pred)}(${args.map(nm).join(", ")})`;
}

/** The Greek letter that stands for the value-range variable v in its body, if the lowering gave it one. */
function greekFor(r: Reading, v: string): string | undefined {
  const pick = (t: ReadingTerm): string | undefined =>
    "k" in t ? greekFor(t.f, v) : t.name === v && t.greek ? t.greek : undefined;
  switch (r.k) {
    case "atom":
      return [r.pred, ...r.args].map(pick).find(Boolean);
    case "eq":
      return pick(r.l) ?? pick(r.r);
    case "not":
    case "all":
    case "some":
      return greekFor(r.f, v);
    default:
      return greekFor(r.l, v) ?? greekFor(r.r, v);
  }
}

/** Print a reading as segments. In the unicode and ascii styles, concatenating the texts gives a formula `parseModern` reads back. */
export function printSegments(r: Reading, style: ModernStyle = "unicode"): Segment[] {
  const s = SIGNS[style];
  const nm = (l: Letter) => (style === "frege" ? display(l) : l.name);
  const out: Segment[] = [];

  function emit(text: string, refs: string[]) {
    const last = out[out.length - 1];
    if (last && last.refs.join(" ") === refs.join(" ")) last.text += text;
    else out.push({ text, refs });
  }

  function term(t: ReadingTerm, refs: string[]) {
    if (!("k" in t)) {
      emit(nm(t), refs);
      return;
    }
    const inner = t.ref ? [...refs, t.ref] : refs;
    const vowel = style === "frege" ? greekFor(t.f, t.v) : undefined;
    if (vowel) {
      // Frege's own form: the vowel with its smooth breathing, then the function.
      emit(breathing(vowel), inner);
      go(t.f, inner, precedence(t.f) < 6);
      return;
    }
    emit(`{${t.v} : `, inner);
    go(t.f, inner, false);
    emit("}", inner);
  }

  function go(node: Reading, outer: string[], needParens: boolean) {
    const refs = node.ref ? [...outer, node.ref] : outer;
    if (needParens) emit("(", refs);
    switch (node.k) {
      case "atom":
        emit(atomText(node.pred, node.args, nm), refs);
        break;
      case "eq":
        term(node.l, refs);
        emit(" = ", refs);
        term(node.r, refs);
        break;
      case "not":
        if (node.f.k === "eq") {
          const inner = node.f.ref ? [...refs, node.f.ref] : refs;
          term(node.f.l, inner);
          emit(s.neq, inner);
          term(node.f.r, inner);
        } else {
          emit(s.not, refs);
          go(node.f, refs, precedence(node.f) < 5);
        }
        break;
      case "all":
      case "some": {
        const body = node.f;
        const parens = precedence(body) < 5;
        const space = style === "ascii" ? " " : !parens && precedence(body) === 6 ? " " : "";
        emit(`${s[node.k]}${style === "frege" ? gothic(node.v) : node.v}${space}`, refs);
        go(body, refs, parens);
        break;
      }
      default: {
        const p = PREC[node.k];
        const lp = precedence(node.l);
        const rp = precedence(node.r);
        // → groups to the right; ∧ and ∨ to the left; ↔ is always bracketed when nested.
        const leftParens = lp < p || (lp === p && (node.k === "imp" || node.k === "iff" || node.k === "same"));
        const rightParens = rp < p || (rp === p && node.k !== "imp");
        go(node.l, refs, leftParens);
        emit(s[node.k], refs);
        go(node.r, refs, rightParens);
      }
    }
    if (needParens) emit(")", refs);
  }

  go(r, [], false);
  return out;
}

export function printReading(r: Reading, style: ModernStyle = "unicode"): string {
  return printSegments(r, style)
    .map((seg) => seg.text)
    .join("");
}

export function printModern(m: Modern, style: ModernStyle = "unicode"): string {
  return printReading(readingOf(m), style);
}
