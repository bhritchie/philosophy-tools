/**
 * Gödel’s system P (1931), just enough of it to code formulas as he did.
 *
 * Signs: 0, f (successor), ~, ∨, Π (for all), ( and ), and variables of each
 * type, written here as a letter with the type as a subscript (x₁, y₂).
 * Signs of type 1: f…f0 or f…f before a type-1 variable. Signs of type n > 1:
 * variables of type n. Formulas: a(b) with a of type n+1 and b of type n;
 * ~(A); (A)∨(B); xΠ(A).
 *
 * Input may use ASCII: x1 for x₁, | for ∨, P for Π.
 */
import type { Parsed } from "./arithmetic";

export const GODEL_LETTERS = ["x", "y", "z", "u"] as const;
/** Types above this are refused (their codes would be too large to decode quickly). */
export const MAX_P_TYPE = 9;

export interface PVariable {
  letter: string;
  type: number;
}

/** A sign: a variable, or f…f before 0 or a type-1 variable. */
export interface PSign {
  fs: number;
  base: "0" | PVariable;
}

export type PFormula =
  | { k: "el"; a: PSign; b: PSign }
  | { k: "~"; f: PFormula }
  | { k: "∨"; l: PFormula; r: PFormula }
  | { k: "Π"; v: PVariable; f: PFormula };

const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉";

export function subscript(n: number): string {
  return [...String(n)].map((d) => SUBSCRIPTS[Number(d)]).join("");
}

export function variableName(v: PVariable): string {
  return v.letter + subscript(v.type);
}

export function signType(s: PSign): number {
  return s.base === "0" ? 1 : s.base.type;
}

interface Tok {
  text: string;
  kind: "0" | "f" | "~" | "∨" | "Π" | "(" | ")" | "var" | "end";
  column: number;
  v?: PVariable;
}

class PError extends Error {
  constructor(
    message: string,
    readonly column: number,
  ) {
    super(message);
  }
}

function lex(text: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i] as string;
    const column = i + 1;
    if (/\s/.test(c)) {
      i++;
    } else if ((GODEL_LETTERS as readonly string[]).includes(c)) {
      let j = i + 1;
      let digits = "";
      while (j < text.length && /[0-9₀-₉]/.test(text[j] as string)) {
        const d = text[j] as string;
        digits += /[0-9]/.test(d) ? d : String(SUBSCRIPTS.indexOf(d));
        j++;
      }
      const type = Number(digits);
      if (digits === "" || type < 1)
        throw new PError(`A variable needs its type as a subscript, as in ${c}₁ (type 1) or ${c}₂ (type 2).`, column);
      if (type > MAX_P_TYPE) throw new PError(`This tool handles types up to ${MAX_P_TYPE}.`, column);
      const v = { letter: c, type };
      toks.push({ text: variableName(v), kind: "var", column, v });
      i = j;
    } else {
      const kind = ({ "0": "0", f: "f", "~": "~", "¬": "~", "∨": "∨", "|": "∨", Π: "Π", P: "Π", "(": "(", ")": ")" } as const)[
        c as "0"
      ];
      if (!kind) throw new PError(`“${c}” is not a sign of system P.`, column);
      toks.push({ text: kind, kind, column });
      i++;
    }
  }
  toks.push({ text: "", kind: "end", column: text.length + 1 });
  return toks;
}

class PParser {
  pos = 0;
  constructor(private readonly toks: Tok[]) {}

  peek(offset = 0): Tok {
    return this.toks[Math.min(this.pos + offset, this.toks.length - 1)] as Tok;
  }

  expect(kind: Tok["kind"], what: string): Tok {
    const t = this.peek();
    if (t.kind !== kind) throw new PError(`Expected ${what} here.`, t.column);
    this.pos++;
    return t;
  }

  formula(): PFormula {
    const t = this.peek();
    if (t.kind === "~") {
      this.pos++;
      return { k: "~", f: this.bracketed() };
    }
    if (t.kind === "(") {
      const l = this.bracketed();
      this.expect("∨", "“∨” (Gödel brackets both sides of a disjunction: (A)∨(B))");
      return { k: "∨", l, r: this.bracketed() };
    }
    if (t.kind === "var" && this.peek(1).kind === "Π") {
      this.pos += 2;
      return { k: "Π", v: t.v as PVariable, f: this.bracketed() };
    }
    return this.elementary();
  }

  bracketed(): PFormula {
    this.expect("(", "“(” (Gödel brackets the formula after ~, Π and around each side of ∨)");
    const f = this.formula();
    this.expect(")", "“)”");
    return f;
  }

  sign(): PSign {
    let fs = 0;
    const start = this.peek();
    while (this.peek().kind === "f") {
      fs++;
      this.pos++;
    }
    const t = this.peek();
    if (t.kind === "0") {
      this.pos++;
      return { fs, base: "0" };
    }
    if (t.kind === "var") {
      const v = t.v as PVariable;
      if (fs > 0 && v.type !== 1) throw new PError("f can only stand before 0 or a variable of type 1.", start.column);
      this.pos++;
      return { fs, base: v };
    }
    if (t.kind === "end") throw new PError("The formula is incomplete.", t.column);
    throw new PError(`Expected a sign (0, f or a variable) but found “${t.text}”.`, t.column);
  }

  elementary(): PFormula {
    const start = this.peek();
    const a = this.sign();
    if (a.base === "0" || a.fs > 0 || a.base.type < 2)
      throw new PError("An elementary formula starts with a variable of type 2 or more, as in x₂(0).", start.column);
    this.expect("(", "“(”");
    const at = this.peek();
    const b = this.sign();
    if (signType(b) !== a.base.type - 1)
      throw new PError(
        `${variableName(a.base)} is of type ${a.base.type}, so it applies to a sign of type ${a.base.type - 1}, not of type ${signType(b)}.`,
        at.column,
      );
    this.expect(")", "“)”");
    return { k: "el", a, b };
  }
}

export function parseP(text: string): Parsed<PFormula> {
  if (text.trim() === "") return { ok: false, error: "Type a formula.", column: 1 };
  try {
    const p = new PParser(lex(text));
    const value = p.formula();
    const rest = p.peek();
    if (rest.kind !== "end") throw new PError(`Unexpected “${rest.text}”.`, rest.column);
    return { ok: true, value };
  } catch (e) {
    if (!(e instanceof PError)) throw e;
    return { ok: false, error: e.message, column: e.column };
  }
}

function signTokens(s: PSign): string[] {
  return [...Array<string>(s.fs).fill("f"), s.base === "0" ? "0" : variableName(s.base)];
}

/** The string of signs that Gödel would code. */
export function pTokens(f: PFormula): string[] {
  switch (f.k) {
    case "el":
      return [...signTokens(f.a), "(", ...signTokens(f.b), ")"];
    case "~":
      return ["~", "(", ...pTokens(f.f), ")"];
    case "∨":
      return ["(", ...pTokens(f.l), ")", "∨", "(", ...pTokens(f.r), ")"];
    case "Π":
      return [variableName(f.v), "Π", "(", ...pTokens(f.f), ")"];
  }
}
