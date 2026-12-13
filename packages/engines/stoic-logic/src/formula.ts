/**
 * Stoic assertibles (axiōmata) as formulas, with a parser for plain English
 * ("if it is day, it is light", "not: the first", "either the first or the
 * second") and for modern symbols (p → q, ¬p, p ⊻ q), and printers for both.
 */

export type Formula =
  | { kind: "atom"; name: string }
  | { kind: "not"; arg: Formula }
  /** Conjunction: all conjuncts true. Two or more conjuncts. */
  | { kind: "and"; args: Formula[] }
  /** Stoic disjunction: exactly one disjunct true. Two or more disjuncts. */
  | { kind: "or"; args: Formula[] }
  /** Inclusive (“quasi-”) disjunction, a later Stoic addition: at least one true. */
  | { kind: "ior"; args: Formula[] }
  | { kind: "if"; ante: Formula; cons: Formula };

export const atom = (name: string): Formula => ({ kind: "atom", name });
export const not = (arg: Formula): Formula => ({ kind: "not", arg });
export const and = (...args: Formula[]): Formula => ({ kind: "and", args });
export const or = (...args: Formula[]): Formula => ({ kind: "or", args });
export const ior = (...args: Formula[]): Formula => ({ kind: "ior", args });
export const cond = (ante: Formula, cons: Formula): Formula => ({ kind: "if", ante, cons });

/** A canonical string for comparing formulas. */
export function key(f: Formula): string {
  switch (f.kind) {
    case "atom":
      return JSON.stringify(f.name);
    case "not":
      return `¬${key(f.arg)}`;
    case "and":
    case "or":
    case "ior":
      return `${f.kind}(${f.args.map(key).join(",")})`;
    case "if":
      return `if(${key(f.ante)},${key(f.cons)})`;
  }
}

export const same = (a: Formula, b: Formula): boolean => key(a) === key(b);

/**
 * The contradictory: the Stoics formed it by putting “not” in front, and
 * took a negation and the assertible it negates to be each other’s
 * contradictories. So the contradictory of “not: p” is p.
 */
export function contradictory(f: Formula): Formula {
  return f.kind === "not" ? f.arg : not(f);
}

/** Whether one is the contradictory of the other. */
export function opposes(a: Formula, b: Formula): boolean {
  return same(b, contradictory(a)) || same(a, contradictory(b));
}

/** Atom names in order of first appearance. */
export function atomsOf(fs: readonly Formula[]): string[] {
  const out: string[] = [];
  const walk = (f: Formula) => {
    switch (f.kind) {
      case "atom":
        if (!out.includes(f.name)) out.push(f.name);
        return;
      case "not":
        return walk(f.arg);
      case "if":
        walk(f.ante);
        return walk(f.cons);
      default:
        f.args.forEach(walk);
    }
  };
  fs.forEach(walk);
  return out;
}

/** Every subformula, the formula itself included. */
export function subformulas(f: Formula): Formula[] {
  switch (f.kind) {
    case "atom":
      return [f];
    case "not":
      return [f, ...subformulas(f.arg)];
    case "if":
      return [f, ...subformulas(f.ante), ...subformulas(f.cons)];
    default:
      return [f, ...f.args.flatMap(subformulas)];
  }
}

/** Rename atoms. */
export function rename(f: Formula, names: (name: string) => string): Formula {
  switch (f.kind) {
    case "atom":
      return atom(names(f.name));
    case "not":
      return not(rename(f.arg, names));
    case "if":
      return cond(rename(f.ante, names), rename(f.cons, names));
    default:
      return { kind: f.kind, args: f.args.map((a) => rename(a, names)) };
  }
}

// ---------------------------------------------------------------- printing

const ORDINALS = [
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
  "eleventh",
  "twelfth",
];

/** “the first”, “the second”…, the Stoics’ way of writing a mode (tropos). */
export function ordinal(i: number): string {
  return `the ${ORDINALS[i] ?? `${i + 1}th`}`;
}

const LETTERS = ["p", "q", "r", "s", "t", "u", "v", "w"];
export function letter(i: number): string {
  return LETTERS[i] ?? `p${i + 1}`;
}

/** English, in the style of the Stoic examples: “if it is day, it is light”. */
export function english(f: Formula): string {
  const inner = (g: Formula) => (g.kind === "atom" || g.kind === "not" ? english(g) : `(${english(g)})`);
  switch (f.kind) {
    case "atom":
      return f.name;
    case "not":
      if (f.arg.kind === "and") return `not ${english(f.arg)}`;
      // “not the first”, “not p”, but “not: it is day”, to keep the scope plain.
      if (f.arg.kind === "atom") return /^(\S+|the \S+)$/.test(f.arg.name) ? `not ${f.arg.name}` : `not: ${f.arg.name}`;
      return `not: ${inner(f.arg)}`;
    case "and":
      return `both ${f.args.map(inner).join(" and ")}`;
    case "or":
      return `either ${f.args.map(inner).join(" or ")}`;
    case "ior":
      return `either ${f.args.map(inner).join(" or ")} or both`;
    case "if": {
      const ante = f.ante.kind === "if" ? `(${english(f.ante)})` : english(f.ante);
      const cons = f.cons.kind === "if" ? `then ${english(f.cons)}` : english(f.cons);
      return `if ${ante}, ${cons}`;
    }
  }
}

const SYMBOL = { and: " ∧ ", or: " ⊻ ", ior: " ∨ " } as const;

/** Modern symbols: ¬, ∧, ⊻ (Stoic, exclusive), ∨ (inclusive), →. */
export function symbolic(f: Formula): string {
  const inner = (g: Formula) => (g.kind === "atom" || g.kind === "not" ? symbolic(g) : `(${symbolic(g)})`);
  switch (f.kind) {
    case "atom":
      return /^[\p{L}\d]+$/u.test(f.name) ? f.name : `‘${f.name}’`;
    case "not":
      return `¬${inner(f.arg)}`;
    case "and":
    case "or":
    case "ior":
      return f.args.map(inner).join(SYMBOL[f.kind]);
    case "if":
      return `${inner(f.ante)} → ${inner(f.cons)}`;
  }
}

/** Capitalise the first letter, for a formula that starts a sentence. */
export function sentence(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ----------------------------------------------------------------- parsing

export class ParseError extends Error {
  constructor(
    message: string,
    /** Zero-based character offset in the parsed text. */
    readonly at: number,
  ) {
    super(message);
  }
}

type Tok =
  | { t: "word"; w: string; at: number }
  | { t: "sym"; s: "¬" | "∧" | "⊻" | "∨" | "→" | "(" | ")" | "," | ":"; at: number }
  | { t: "end"; at: number };

const SYMBOLS: Record<string, "¬" | "∧" | "⊻" | "∨" | "→" | "(" | ")" | "," | ":"> = {
  "¬": "¬",
  "~": "¬",
  "!": "¬",
  "∧": "∧",
  "&": "∧",
  "⊻": "⊻",
  "⊕": "⊻",
  "∨": "∨",
  "|": "∨",
  "→": "→",
  "⊃": "→",
  "(": "(",
  ")": ")",
  "[": "(",
  "]": ")",
  ",": ",",
  ":": ":",
};

function tokenize(text: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i] as string;
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (text.startsWith("->", i)) {
      out.push({ t: "sym", s: "→", at: i });
      i += 2;
      continue;
    }
    const s = SYMBOLS[c];
    if (s) {
      out.push({ t: "sym", s, at: i });
      i++;
      continue;
    }
    if (c === ".") {
      // A full stop ends nothing in particular; ignore it.
      i++;
      continue;
    }
    // Everything else up to a space or a symbol is a word.
    const w = (/^[^\s~!&|,:()[\]¬∧⊻⊕∨→⊃.]+/u.exec(text.slice(i)) as RegExpExecArray)[0];
    out.push({ t: "word", w, at: i });
    i += w.length;
  }
  out.push({ t: "end", at: text.length });
  return out;
}

/** Words that end a simple assertible. */
const STOPS = new Set(["and", "or", "then"]);

type Op = "and" | "or" | "ior" | "if";

class Parser {
  i = 0;
  constructor(readonly toks: Tok[]) {}

  peek(n = 0): Tok {
    return this.toks[Math.min(this.i + n, this.toks.length - 1)] as Tok;
  }
  word(n = 0): string | undefined {
    const t = this.peek(n);
    return t.t === "word" ? t.w.toLowerCase() : undefined;
  }
  sym(n = 0): string | undefined {
    const t = this.peek(n);
    return t.t === "sym" ? t.s : undefined;
  }
  next(): Tok {
    const t = this.peek();
    this.i++;
    return t;
  }
  fail(message: string): never {
    throw new ParseError(message, this.peek().at);
  }

  /** formula := junction ('→' formula)? */
  formula(no?: Op): Formula {
    const left = this.junction(no);
    if (this.sym() === "→" && no !== "if") {
      this.next();
      return cond(left, this.formula());
    }
    return left;
  }

  /** junction := unit (op unit)*, one kind of op without brackets. */
  junction(no?: Op): Formula {
    const first = this.unit();
    const parts = [first];
    let op: Op | undefined;
    for (;;) {
      const here = this.infix();
      if (!here || here === no) break;
      if (op && here !== op) this.fail("Brackets needed: “and” and “or” are mixed here.");
      op = here;
      this.next();
      if (here === "or" && this.word() === "both" && this.endsAfterBoth()) {
        // “either p or q or both”: inclusive.
        this.next();
        op = "ior";
        break;
      }
      parts.push(this.unit());
    }
    if (!op || parts.length === 1) return first;
    return { kind: op as "and" | "or" | "ior", args: parts };
  }

  endsAfterBoth(): boolean {
    const t = this.peek(1);
    return t.t === "end" || (t.t === "sym" && (t.s === ")" || t.s === ","));
  }

  infix(): Op | undefined {
    const w = this.word();
    if (w === "and") return "and";
    if (w === "or") return "or";
    const s = this.sym();
    if (s === "∧") return "and";
    if (s === "⊻") return "or";
    if (s === "∨") return "ior";
    return undefined;
  }

  unit(): Formula {
    const t = this.peek();
    if (t.t === "end") this.fail("Something is missing here.");
    if (t.t === "sym") {
      if (t.s === "¬") {
        this.next();
        return not(this.unit());
      }
      if (t.s === "(") {
        this.next();
        const f = this.formula();
        if (this.sym() !== ")") this.fail("A closing bracket is missing.");
        this.next();
        return f;
      }
      this.fail(`Unexpected “${t.s}”.`);
    }
    const w = this.word();
    if (w === "not") {
      this.next();
      if (this.sym() === ":") this.next();
      return not(this.unit());
    }
    if (w === "it" && this.word(1) === "is" && this.word(2) === "not" && this.word(3) === "the" && this.word(4) === "case" && this.word(5) === "that") {
      this.i += 6;
      return not(this.unit());
    }
    if (w === "if") {
      this.next();
      const ante = this.formula("if");
      if (this.sym() === ",") this.next();
      else if (this.word() !== "then") this.fail("After “if …”, put a comma or “then” before the consequent.");
      if (this.word() === "then") this.next();
      return cond(ante, this.formula());
    }
    if (w === "either") {
      this.next();
      return this.listed("or", "either");
    }
    if (w === "both") {
      this.next();
      return this.listed("and", "both");
    }
    return this.simple();
  }

  /** “either A or B or C”, “both A and B”: the items, then the op word between them. */
  listed(op: "and" | "or", lead: string): Formula {
    const word = op;
    const args = [this.formula(op)];
    let inclusive = false;
    while (this.word() === word) {
      this.next();
      if (op === "or" && this.word() === "both" && this.endsAfterBoth()) {
        this.next();
        inclusive = true;
        break;
      }
      args.push(this.formula(op));
    }
    if (args.length < 2) this.fail(`“${lead}” needs “${word}” and a second part.`);
    return { kind: inclusive ? "ior" : op, args };
  }

  simple(): Formula {
    const words: string[] = [];
    while (this.peek().t === "word") {
      const w = this.word() as string;
      if (words.length > 0 && STOPS.has(w)) break;
      if (words.length === 0 && STOPS.has(w)) this.fail(`Something is missing before “${w}”.`);
      words.push((this.next() as { w: string }).w);
    }
    if (words.length === 0) this.fail("Something is missing here.");
    return atom(normalise(words.join(" ")));
  }
}

const STARTERS = new Set(["it", "the", "there", "a", "an", "this", "that", "he", "she", "they", "we", "you", "some", "every", "all", "no", "if"]);

/**
 * Atom names: single spaces, and a capital at the start of a sentence
 * lowered (“It is day” and “it is day” are the same), but not a name’s.
 */
function normalise(name: string): string {
  const single = name.trim().replace(/\s+/g, " ");
  const first = single.split(" ")[0] as string;
  return STARTERS.has(first.toLowerCase()) ? first.toLowerCase() + single.slice(first.length) : single;
}

/** Parse one assertible. Throws ParseError. */
export function parseFormula(text: string): Formula {
  const p = new Parser(tokenize(text));
  const f = p.formula();
  if (p.peek().t !== "end") p.fail(`Unexpected “${describe(p.peek())}”: is a connective missing?`);
  return f;
}

function describe(t: Tok): string {
  return t.t === "word" ? t.w : t.t === "sym" ? t.s : "end";
}

// --------------------------------------------------------------- arguments

export interface Argument {
  premisses: Formula[];
  conclusion: Formula;
}

export interface ArgumentError {
  /** One-based line in the input. */
  line: number;
  message: string;
}

const CONCLUDERS = /^(therefore|so|hence|thus|∴|⊢)\s*,?\s*/i;
const OPENERS = /^(but|and also|now)\s*,?\s+/i;

/**
 * Parse an argument: premisses one per line (or separated by “;”), the
 * conclusion on a line starting “therefore”, “so”, “∴” or “⊢”. A line
 * “p → q, p ⊢ q” also works.
 */
export function parseArgument(text: string): { ok: true; argument: Argument } | { ok: false; error: ArgumentError } {
  const premisses: Formula[] = [];
  let conclusion: Formula | undefined;
  const lines = text.split("\n");
  for (let n = 0; n < lines.length; n++) {
    const raw = lines[n] as string;
    for (let piece of splitLine(raw)) {
      piece = piece.trim().replace(/[.]+$/, "");
      if (piece === "") continue;
      const concludes = CONCLUDERS.exec(piece);
      if (conclusion) return { ok: false, error: { line: n + 1, message: "Nothing can come after the conclusion." } };
      const body = concludes ? piece.slice(concludes[0].length) : piece.replace(OPENERS, "");
      if (body.trim() === "") return { ok: false, error: { line: n + 1, message: "The conclusion is missing after “therefore”." } };
      try {
        const f = parseFormula(body);
        if (concludes) conclusion = f;
        else premisses.push(f);
      } catch (e) {
        if (e instanceof ParseError) return { ok: false, error: { line: n + 1, message: e.message } };
        throw e;
      }
    }
  }
  if (!conclusion) return { ok: false, error: { line: lines.length, message: "Add a conclusion on a line starting “therefore” (or ∴)." } };
  if (premisses.length === 0) return { ok: false, error: { line: 1, message: "Add at least one premiss." } };
  return { ok: true, argument: { premisses, conclusion } };
}

/** Split on “;”, and for a symbolic line with ⊢ or ∴, on commas and the turnstile. */
function splitLine(line: string): string[] {
  return line.split(";").flatMap((part) => {
    const turn = /[⊢∴]/.exec(part);
    if (!turn || /\bif\b/i.test(part)) return [part];
    const before = part.slice(0, turn.index);
    const after = part.slice(turn.index + 1);
    const pieces = before.trim() === "" ? [] : topLevelCommas(before);
    return [...pieces, `∴ ${after}`];
  });
}

function topLevelCommas(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (c === "," && depth === 0) {
      out.push(text.slice(start, i));
      start = i + 1;
    }
  }
  out.push(text.slice(start));
  return out;
}
