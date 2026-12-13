/**
 * Sentential formulas: the abstract syntax, and a parser that accepts the
 * symbols of modern and older textbooks in Unicode or ASCII.
 *
 * Grouping, from tightest: ¬; ∧; ∨; ⊕ ↑ ↓; → (groups to the right); ↔.
 * Chained ↔, ↑ or ↓, and ⊕ ↑ ↓ mixed with each other, need brackets.
 */

export type BinaryKind = "and" | "or" | "implies" | "iff" | "xor" | "nand" | "nor";

export type Formula =
  | { kind: "atom"; name: string }
  | { kind: "const"; value: boolean }
  | { kind: "not"; operand: Formula }
  | { kind: BinaryKind; left: Formula; right: Formula };

export type Binary = Extract<Formula, { left: Formula }>;

export const BINARY_KINDS: readonly BinaryKind[] = ["and", "or", "implies", "iff", "xor", "nand", "nor"];

export function isBinary(f: Formula): f is Binary {
  return "left" in f;
}

export interface ParseError {
  message: string;
  /** 1-based column (in characters) of the problem. */
  column: number;
}

export type ParseResult = { ok: true; formula: Formula } | { ok: false; error: ParseError };

type OpKind = "not" | BinaryKind | "top" | "bottom" | "open" | "close";
type Token =
  | { t: OpKind; col: number; raw: string; bracket?: string }
  | { t: "atom"; col: number; raw: string; name: string }
  | { t: "end"; col: number; raw: string };

const SYMBOLS: [string, OpKind][] = [
  ["<->", "iff"],
  ["<=>", "iff"],
  ["->", "implies"],
  ["=>", "implies"],
  ["/\\", "and"],
  ["\\/", "or"],
  ["↔", "iff"],
  ["≡", "iff"],
  ["⇔", "iff"],
  ["→", "implies"],
  ["⊃", "implies"],
  ["⇒", "implies"],
  [">", "implies"],
  ["∧", "and"],
  ["&", "and"],
  ["·", "and"],
  [".", "and"],
  ["^", "and"],
  ["∨", "or"],
  ["|", "or"],
  ["¬", "not"],
  ["~", "not"],
  ["-", "not"],
  ["!", "not"],
  ["⊕", "xor"],
  ["⊻", "xor"],
  ["↑", "nand"],
  ["⊼", "nand"],
  ["↓", "nor"],
  ["⊽", "nor"],
  ["⊤", "top"],
  ["⊥", "bottom"],
  ["(", "open"],
  ["[", "open"],
  ["{", "open"],
  [")", "close"],
  ["]", "close"],
  ["}", "close"],
];

const KEYWORDS: Record<string, OpKind> = {
  not: "not",
  and: "and",
  or: "or",
  implies: "implies",
  iff: "iff",
  xor: "xor",
  nand: "nand",
  nor: "nor",
  true: "top",
  false: "bottom",
};

const CLOSER: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉";
const SIGN: Record<BinaryKind, string> = {
  and: "∧",
  or: "∨",
  implies: "→",
  iff: "↔",
  xor: "⊕",
  nand: "↑",
  nor: "↓",
};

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
  outer: while (i < chars.length) {
    const ch = chars[i] as string;
    const col = i + 1;
    if (/\s/u.test(ch)) {
      i++;
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      // A run of letters is a keyword if the whole run is one; otherwise each letter is a sentence letter.
      let end = i;
      while (end < chars.length && /[A-Za-z]/.test(chars[end] as string)) end++;
      const word = chars.slice(i, end).join("");
      const keyword = KEYWORDS[word.toLowerCase()];
      if (word.length > 1 && keyword) {
        tokens.push({ t: keyword, col, raw: word });
        i = end;
        continue;
      }
      let name = ch;
      let j = i + 1;
      while (j < chars.length) {
        const m = chars[j] as string;
        if (/[0-9]/.test(m)) name += m;
        else if (SUBSCRIPTS.includes(m)) name += String(SUBSCRIPTS.indexOf(m));
        else if (m === "'" || m === "′") name += "′";
        else break;
        j++;
      }
      tokens.push({ t: "atom", col, raw: chars.slice(i, j).join(""), name });
      i = j;
      continue;
    }
    const rest = chars.slice(i, i + 3).join("");
    for (const [sym, kind] of SYMBOLS) {
      if (rest.startsWith(sym)) {
        tokens.push({ t: kind, col, raw: sym, bracket: kind === "open" || kind === "close" ? sym : undefined });
        i += Array.from(sym).length;
        continue outer;
      }
    }
    if (/[0-9₀-₉]/u.test(ch)) throw new Failure(`A number must follow a sentence letter, as in p1`, col);
    if (ch === "," || ch === "⊨" || ch === "⊢" || ch === "∴") {
      throw new Failure(`“${ch}” can’t appear inside a formula`, col);
    }
    throw new Failure(`“${ch}” is not a symbol this tool knows`, col);
  }
  tokens.push({ t: "end", col: chars.length + 1, raw: "" });
  return tokens;
}

function describe(t: Token): string {
  return t.t === "end" ? "the end" : `“${t.raw}”`;
}

class Parser {
  private index = 0;
  constructor(private readonly tokens: Token[]) {}

  private peek(): Token {
    return this.tokens[this.index] as Token;
  }

  /** The connective at the current position, reading a bare letter v as “or”. */
  private peekBinary(): BinaryKind | undefined {
    const t = this.peek();
    if (t.t === "atom" && t.raw === "v") return "or";
    return (BINARY_KINDS as readonly string[]).includes(t.t) ? (t.t as BinaryKind) : undefined;
  }

  private next(): Token {
    const t = this.peek();
    this.index++;
    return t;
  }

  parse(): Formula {
    const f = this.iff();
    const t = this.peek();
    if (t.t !== "end") this.unexpected(t);
    return f;
  }

  private unexpected(t: Token): never {
    if (t.t === "close") throw new Failure(`“${t.raw}” has no matching opening bracket`, t.col);
    if (t.t === "atom" || t.t === "open" || t.t === "not" || t.t === "top" || t.t === "bottom") {
      throw new Failure(`Expected a connective before ${describe(t)}`, t.col);
    }
    throw new Failure(`Unexpected ${describe(t)}`, t.col);
  }

  private iff(): Formula {
    const left = this.implies();
    if (this.peekBinary() !== "iff") return left;
    this.next();
    const right = this.implies();
    if (this.peekBinary() === "iff") {
      throw new Failure("Add brackets to show how a chain of ↔ groups", this.peek().col);
    }
    return { kind: "iff", left, right };
  }

  private implies(): Formula {
    const left = this.alternative();
    if (this.peekBinary() !== "implies") return left;
    this.next();
    return { kind: "implies", left, right: this.implies() };
  }

  /** ⊕, ↑ and ↓: ⊕ chains, ↑ and ↓ don’t, and the three don’t mix without brackets. */
  private alternative(): Formula {
    let left = this.or();
    let first: BinaryKind | undefined;
    for (;;) {
      const op = this.peekBinary();
      if (op !== "xor" && op !== "nand" && op !== "nor") return left;
      if (first && (op !== first || op !== "xor")) {
        throw new Failure(`Add brackets to show how ${SIGN[first]} and ${SIGN[op]} group`, this.peek().col);
      }
      first = op;
      this.next();
      left = { kind: op, left, right: this.or() };
    }
  }

  private or(): Formula {
    let left = this.and();
    while (this.peekBinary() === "or") {
      this.next();
      left = { kind: "or", left, right: this.and() };
    }
    return left;
  }

  private and(): Formula {
    let left = this.unary();
    while (this.peekBinary() === "and") {
      this.next();
      left = { kind: "and", left, right: this.unary() };
    }
    return left;
  }

  private unary(): Formula {
    const t = this.next();
    switch (t.t) {
      case "not":
        return { kind: "not", operand: this.unary() };
      case "atom":
        return { kind: "atom", name: t.name };
      case "top":
        return { kind: "const", value: true };
      case "bottom":
        return { kind: "const", value: false };
      case "open": {
        const inner = this.iff();
        const close = this.next();
        const want = CLOSER[t.bracket ?? "("] as string;
        if (close.t !== "close") {
          if (close.t === "end") throw new Failure(`The bracket at column ${t.col} is never closed`, close.col);
          this.index--;
          this.unexpected(close);
        }
        if (close.bracket !== want) {
          throw new Failure(`“${close.raw}” doesn’t match the “${t.raw}” at column ${t.col}`, close.col);
        }
        return inner;
      }
      case "end":
        throw new Failure("The formula is incomplete", t.col);
      case "close":
        throw new Failure(`Expected a formula before “${t.raw}”`, t.col);
      default:
        throw new Failure(`Expected a formula before ${describe(t)}`, t.col);
    }
  }
}

export function parse(input: string): ParseResult {
  if (input.trim() === "") return { ok: false, error: { message: "Type a formula", column: 1 } };
  try {
    return { ok: true, formula: new Parser(tokenize(input)).parse() };
  } catch (e) {
    if (e instanceof Failure) return { ok: false, error: { message: e.message, column: e.column } };
    throw e;
  }
}

/** Parse a formula, throwing on error. For presets and tests. */
export function formula(input: string): Formula {
  const r = parse(input);
  if (!r.ok) throw new Error(`${r.error.message} (column ${r.error.column}) in ${input}`);
  return r.formula;
}

/** Structural equality. */
export function same(a: Formula, b: Formula): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case "atom":
      return a.name === (b as typeof a).name;
    case "const":
      return a.value === (b as typeof a).value;
    case "not":
      return same(a.operand, (b as typeof a).operand);
    default:
      return same(a.left, (b as Binary).left) && same(a.right, (b as Binary).right);
  }
}
