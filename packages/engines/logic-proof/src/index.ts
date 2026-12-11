/**
 * Placeholder logic engine: checks that one line is a syntactically valid
 * propositional formula.
 *
 * Grammar (lowest to highest precedence; binary connectives must be
 * parenthesised when mixed, except that ¬ binds tightest):
 *   formula     := biconditional
 *   biconditional := conditional ( "↔" conditional )?
 *   conditional := disjunction ( "→" conditional )?      (right-associative)
 *   disjunction := conjunction ( "∨" conjunction )*
 *   conjunction := unary ( "∧" unary )*
 *   unary       := "¬" unary | atom | "(" formula ")"
 *   atom        := lowercase letter, optionally followed by digits (p, q, r1)
 *
 * ASCII alternatives: ~ or ! for ¬, & for ∧, | for ∨, -> for →, <-> for ↔.
 */

export type Formula =
  | { kind: "atom"; name: string }
  | { kind: "not"; operand: Formula }
  | { kind: "and" | "or" | "implies" | "iff"; left: Formula; right: Formula };

export type ParseResult =
  | { ok: true; formula: Formula }
  | { ok: false; error: string; position: number };

type TokenKind = "atom" | "not" | "and" | "or" | "implies" | "iff" | "lparen" | "rparen" | "end";
interface Token {
  kind: TokenKind;
  value: string;
  position: number;
}

class ParseError extends Error {
  constructor(
    message: string,
    readonly position: number,
  ) {
    super(message);
  }
}

const SYMBOLS: ReadonlyArray<[string, TokenKind]> = [
  ["<->", "iff"],
  ["->", "implies"],
  ["↔", "iff"],
  ["→", "implies"],
  ["¬", "not"],
  ["~", "not"],
  ["!", "not"],
  ["∧", "and"],
  ["&", "and"],
  ["∨", "or"],
  ["|", "or"],
  ["(", "lparen"],
  [")", "rparen"],
];

export function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  outer: while (i < input.length) {
    const ch = input[i] as string;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    for (const [sym, kind] of SYMBOLS) {
      if (input.startsWith(sym, i)) {
        tokens.push({ kind, value: sym, position: i });
        i += sym.length;
        continue outer;
      }
    }
    const atom = /^[a-z][0-9]*/.exec(input.slice(i));
    if (atom) {
      tokens.push({ kind: "atom", value: atom[0], position: i });
      i += atom[0].length;
      continue;
    }
    throw new ParseError(`Unexpected character "${ch}"`, i);
  }
  tokens.push({ kind: "end", value: "", position: input.length });
  return tokens;
}

class Parser {
  private index = 0;
  constructor(private readonly tokens: Token[]) {}

  private peek(): Token {
    return this.tokens[this.index] as Token;
  }

  private next(): Token {
    const t = this.peek();
    this.index++;
    return t;
  }

  parse(): Formula {
    const f = this.biconditional();
    const t = this.peek();
    if (t.kind !== "end") {
      throw new ParseError(`Unexpected "${t.value}"`, t.position);
    }
    return f;
  }

  private biconditional(): Formula {
    const left = this.conditional();
    if (this.peek().kind === "iff") {
      this.next();
      const right = this.conditional();
      if (this.peek().kind === "iff") {
        throw new ParseError("Chained ↔ is ambiguous; add parentheses", this.peek().position);
      }
      return { kind: "iff", left, right };
    }
    return left;
  }

  private conditional(): Formula {
    const left = this.disjunction();
    if (this.peek().kind === "implies") {
      this.next();
      return { kind: "implies", left, right: this.conditional() };
    }
    return left;
  }

  private disjunction(): Formula {
    let left = this.conjunction();
    while (this.peek().kind === "or") {
      this.next();
      left = { kind: "or", left, right: this.conjunction() };
    }
    return left;
  }

  private conjunction(): Formula {
    let left = this.unary();
    while (this.peek().kind === "and") {
      this.next();
      left = { kind: "and", left, right: this.unary() };
    }
    return left;
  }

  private unary(): Formula {
    const t = this.next();
    switch (t.kind) {
      case "not":
        return { kind: "not", operand: this.unary() };
      case "atom":
        return { kind: "atom", name: t.value };
      case "lparen": {
        const inner = this.biconditional();
        const close = this.next();
        if (close.kind !== "rparen") {
          throw new ParseError('Expected ")"', close.position);
        }
        return inner;
      }
      case "end":
        throw new ParseError("Unexpected end of formula", t.position);
      default:
        throw new ParseError(`Unexpected "${t.value}"`, t.position);
    }
  }
}

export function parseFormula(input: string): ParseResult {
  if (input.trim() === "") {
    return { ok: false, error: "Enter a formula", position: 0 };
  }
  try {
    return { ok: true, formula: new Parser(tokenize(input)).parse() };
  } catch (e) {
    if (e instanceof ParseError) {
      return { ok: false, error: e.message, position: e.position };
    }
    throw e;
  }
}

export function isWellFormed(input: string): boolean {
  return parseFormula(input).ok;
}

const SHOW: Record<"and" | "or" | "implies" | "iff", string> = {
  and: "∧",
  or: "∨",
  implies: "→",
  iff: "↔",
};

/** Render a formula with standard symbols and full parenthesisation of binaries. */
export function formatFormula(f: Formula): string {
  switch (f.kind) {
    case "atom":
      return f.name;
    case "not":
      return `¬${formatFormula(f.operand)}`;
    default:
      return `(${formatFormula(f.left)} ${SHOW[f.kind]} ${formatFormula(f.right)})`;
  }
}
