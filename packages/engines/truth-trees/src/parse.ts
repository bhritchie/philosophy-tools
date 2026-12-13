/**
 * A parser for sentences typed in Unicode or ASCII.
 *
 *   sentence := iff
 *   iff      := imp (↔ imp)*
 *   imp      := or (→ imp)?            right-associative
 *   or       := and (∨ and)*
 *   and      := unary (∧ unary)*
 *   unary    := ¬ unary | ∀v unary | ∃v unary | (v) unary | (∃v) unary | primary
 *   primary  := ( sentence ) | Capital term* | Capital(term, …) | term = term | term ≠ term
 *
 * Names are a to t, variables u to z; both may carry digits or primes.
 */
import { type Binary, type Formula, type Term, freeVariables, not } from "./formula";

export interface ParseError {
  message: string;
  /** 1-based column of the problem. */
  column: number;
}

export type ParseResult = { ok: true; formula: Formula } | { ok: false; error: ParseError };

type Op = "lp" | "rp" | "comma" | "not" | "and" | "or" | "imp" | "iff" | "eq" | "neq" | "all" | "some";
type Token = { t: Op; col: number } | { t: "upper" | "lower"; col: number; text: string } | { t: "end"; col: number };

const SYMBOLS: [string, Op][] = [
  ["<->", "iff"],
  ["<=>", "iff"],
  ["->", "imp"],
  ["=>", "imp"],
  ["/\\", "and"],
  ["\\/", "or"],
  ["!=", "neq"],
  ["↔", "iff"],
  ["≡", "iff"],
  ["→", "imp"],
  ["⊃", "imp"],
  [">", "imp"],
  ["∧", "and"],
  ["&", "and"],
  ["^", "and"],
  ["·", "and"],
  ["∨", "or"],
  ["|", "or"],
  ["¬", "not"],
  ["~", "not"],
  ["-", "not"],
  ["!", "not"],
  ["≠", "neq"],
  ["=", "eq"],
  ["∀", "all"],
  ["∃", "some"],
  ["(", "lp"],
  [")", "rp"],
  ["[", "lp"],
  ["]", "rp"],
  [",", "comma"],
];

const KEYWORDS: Record<string, Op> = {
  not: "not",
  and: "and",
  or: "or",
  iff: "iff",
  forall: "all",
  all: "all",
  exists: "some",
  some: "some",
};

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
    if (/[A-Za-z]/.test(ch)) {
      // A run of letters is a keyword, or else one token per letter (Rab is R, a, b).
      let j = i;
      while (j < chars.length && /[A-Za-z]/.test(chars[j] as string)) j++;
      const word = chars.slice(i, j).join("");
      const keyword = KEYWORDS[word.toLowerCase()];
      if (keyword && word.length > 1) {
        tokens.push({ t: keyword, col });
        i = j;
        continue;
      }
      let text = ch;
      i++;
      while (i < chars.length && MARK.test(chars[i] as string)) text += chars[i++];
      tokens.push({ t: /[A-Z]/.test(ch) ? "upper" : "lower", col, text });
      continue;
    }
    if (/\p{L}/u.test(ch)) throw new Failure(`Use the letters A to Z; “${ch}” isn’t one.`, col);
    const rest = chars.slice(i, i + 3).join("");
    const match = SYMBOLS.find(([s]) => rest.startsWith(s));
    if (!match) throw new Failure(`Unexpected character “${ch}”.`, col);
    tokens.push({ t: match[1], col });
    i += Array.from(match[0]).length;
  }
  tokens.push({ t: "end", col: chars.length + 1 });
  return tokens;
}

const isVariable = (text: string) => /^[u-z]/.test(text);

class Parser {
  private i = 0;
  constructor(private readonly tokens: Token[]) {}

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.i + offset, this.tokens.length - 1)] as Token;
  }

  private next(): Token {
    const t = this.peek();
    if (t.t !== "end") this.i++;
    return t;
  }

  private expect(t: Op, message: string): Token {
    const tok = this.peek();
    if (tok.t !== t) throw new Failure(message, tok.col);
    return this.next();
  }

  sentence(): Formula {
    const f = this.iff();
    const tok = this.peek();
    if (tok.t !== "end") {
      if (tok.t === "rp") throw new Failure("This bracket closes nothing.", tok.col);
      throw new Failure("Expected a connective here, or the end of the sentence.", tok.col);
    }
    return f;
  }

  private binaryLoop(op: Binary, sub: () => Formula): Formula {
    let left = sub();
    while (this.peek().t === op) {
      this.next();
      left = { kind: op, left, right: sub() };
    }
    return left;
  }

  private iff(): Formula {
    return this.binaryLoop("iff", () => this.imp());
  }

  private imp(): Formula {
    const left = this.or();
    if (this.peek().t !== "imp") return left;
    this.next();
    return { kind: "imp", left, right: this.imp() };
  }

  private or(): Formula {
    return this.binaryLoop("or", () => this.and());
  }

  private and(): Formula {
    return this.binaryLoop("and", () => this.unary());
  }

  private variable(): string {
    const tok = this.peek();
    if (tok.t !== "lower") throw new Failure("Expected a variable (u to z) after the quantifier.", tok.col);
    if (!isVariable(tok.text)) throw new Failure(`Quantify over a variable u to z, not the name “${tok.text}”.`, tok.col);
    this.next();
    return tok.text;
  }

  private unary(): Formula {
    const tok = this.peek();
    if (tok.t === "not") {
      this.next();
      return not(this.unary());
    }
    if (tok.t === "all" || tok.t === "some") {
      this.next();
      const v = this.variable();
      return { kind: tok.t, v, body: this.unary() };
    }
    // Quine-style quantifiers: (x) and (∃x).
    if (tok.t === "lp") {
      const a = this.peek(1);
      const b = this.peek(2);
      const c = this.peek(3);
      if (a.t === "lower" && isVariable(a.text) && b.t === "rp") {
        this.i += 3;
        return { kind: "all", v: a.text, body: this.unary() };
      }
      if ((a.t === "some" || a.t === "all") && b.t === "lower" && c.t === "rp") {
        this.i += 2;
        const v = this.variable();
        this.next();
        return { kind: a.t, v, body: this.unary() };
      }
    }
    return this.primary();
  }

  private term(): Term {
    const tok = this.next();
    if (tok.t !== "lower") throw new Failure("Expected a name (a to t) or a variable (u to z).", tok.col);
    return { kind: isVariable(tok.text) ? "var" : "name", name: tok.text };
  }

  private primary(): Formula {
    const tok = this.peek();
    if (tok.t === "lp") {
      this.next();
      if (this.peek().t === "rp") throw new Failure("Empty brackets.", this.peek().col);
      const f = this.iff();
      if (this.peek().t !== "rp") throw new Failure("This bracket is never closed.", tok.col);
      this.next();
      return f;
    }
    if (tok.t === "upper") {
      this.next();
      const args: Term[] = [];
      if (this.peek().t === "lp" && this.peek(1).t === "lower") {
        this.next();
        args.push(this.term());
        while (this.peek().t === "comma") {
          this.next();
          args.push(this.term());
        }
        this.expect("rp", "Expected “)” to close the list of terms.");
      } else {
        while (this.peek().t === "lower") args.push(this.term());
      }
      return { kind: "atom", pred: tok.text, args };
    }
    if (tok.t === "lower") {
      const left = this.term();
      const op = this.peek();
      if (op.t !== "eq" && op.t !== "neq")
        throw new Failure(`“${left.name}” is a name or variable; a sentence starts with a capital letter, ¬, a quantifier or “(”.`, tok.col);
      this.next();
      const eq: Formula = { kind: "eq", left, right: this.term() };
      return op.t === "neq" ? not(eq) : eq;
    }
    if (tok.t === "end") throw new Failure("The sentence ends too soon.", tok.col);
    throw new Failure("Expected a sentence here.", tok.col);
  }
}

/** Parse one sentence. Free variables are an error: a tree works on sentences only. */
export function parse(input: string): ParseResult {
  if (input.trim() === "") return { ok: false, error: { message: "Type a sentence.", column: 1 } };
  try {
    const formula = new Parser(tokenize(input)).sentence();
    const free = freeVariables(formula);
    if (free.length > 0) {
      const v = free[0] as string;
      const column = Array.from(input).findIndex((c) => c === v) + 1;
      return {
        ok: false,
        error: { message: `The variable “${v}” isn’t bound by a quantifier. Use a name (a to t) instead.`, column: column || 1 },
      };
    }
    return { ok: true, formula };
  } catch (e) {
    if (e instanceof Failure) return { ok: false, error: { message: e.message, column: e.column } };
    throw e;
  }
}
