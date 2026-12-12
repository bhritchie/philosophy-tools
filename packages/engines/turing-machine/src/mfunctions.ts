/**
 * Turing's m-functions (§4): m-configurations with variables, like
 * f(C, B, α). A machine using them is expanded, by repeated substitution,
 * into ordinary rows, exactly as Turing describes: "All we want is the
 * complete table for the m-configurations of the machine. This is obtained by
 * repeated substitution in the skeleton tables."
 */
import { BLANK, type Op, type Rule, type SymbolCondition } from "./model";
import { ParseError } from "./notations/common";
import { normaliseSymbol, toFraktur } from "./turing-script";

export interface Expr {
  name: string;
  args: Expr[];
}

/** A row as written, before substitution. */
export interface RawRow {
  head: Expr;
  cond: SymbolCondition;
  ops: Op[];
  next: Expr;
  line: number;
  origin?: "library";
}

const GREEK_NAMES: Record<string, string> = {
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  epsilon: "ε",
  zeta: "ζ",
  eta: "η",
  theta: "θ",
  lambda: "λ",
  mu: "μ",
};

/** `beta` → β; other tokens unchanged. */
export function greekAlias(token: string): string {
  return GREEK_NAMES[token] ?? token;
}

export function isGreek(token: string): boolean {
  return /^[α-ω]$/.test(token);
}

/** Canonical identifier: Fraktur → ASCII is done by the caller; primes normalised. */
function normaliseName(name: string): string {
  return name.replace(/″/g, "''").replace(/′/g, "'");
}

/** Parse `f(e1(C, B, α), B, α)`. Identifiers are any run of characters other than space, `(`, `)` and `,`. */
export function parseExpr(text: string, line: number): Expr {
  const tokens = text.match(/[(),]|[^\s(),]+/g) ?? [];
  let i = 0;
  const expr = (): Expr => {
    const name = tokens[i++];
    if (!name || "(),".includes(name)) throw new ParseError(`Expected an m-configuration in “${text.trim()}”.`, line);
    const node: Expr = { name: greekAlias(normaliseName(name)), args: [] };
    if (tokens[i] === "(") {
      i++;
      for (;;) {
        node.args.push(expr());
        const t = tokens[i++];
        if (t === ")") break;
        if (t !== ",") throw new ParseError(`Expected “,” or “)” in “${text.trim()}”.`, line);
      }
    }
    return node;
  };
  const result = expr();
  if (i !== tokens.length) throw new ParseError(`Unexpected “${tokens[i]}” in “${text.trim()}”.`, line);
  return result;
}

/** Turing's typography for a name: Fraktur letters, primes, subscript digits (pe1 → 𝔭𝔢₁). */
export function prettyName(name: string): string {
  const m = /^(.*?)(\d*)$/.exec(name) as RegExpExecArray;
  const base = (m[1] as string).replace(/''/g, "″").replace(/'/g, "′");
  const sub = [...(m[2] as string)].map((d) => String.fromCharCode(0x2080 + Number(d))).join("");
  return (isGreek(base) ? base : toFraktur(base)) + sub;
}

export interface Def {
  name: string;
  params: string[];
  rows: RawRow[];
  origin?: "library";
}

type Kind = "state" | "symbol";

function kindOf(param: string): Kind {
  return isGreek(param) ? "symbol" : "state";
}

export interface Expansion {
  rules: Rule[];
  start: string;
  /** Display names for expanded m-configurations, in Turing's typography. */
  labels: Record<string, string>;
  /** Definitions actually used, by `name/arity`. */
  used: Set<string>;
}

type Value = { kind: "state"; key: string; label: string } | { kind: "symbol"; symbol: string };

export const MAX_INSTANCES = 2000;

/** Group rows into definitions keyed by `name/arity`; later definitions of the same key replace earlier ones. */
export function definitions(rows: RawRow[]): Map<string, Def> {
  const defs = new Map<string, Def>();
  for (const row of rows) {
    const key = `${row.head.name}/${row.head.args.length}`;
    const params = row.head.args.map((a) => {
      if (a.args.length) throw new ParseError(`The variables of ${row.head.name} must be plain letters.`, row.line);
      return a.name;
    });
    if (new Set(params).size !== params.length) throw new ParseError(`${row.head.name} repeats a variable.`, row.line);
    let def = defs.get(key);
    if (!def || def.origin !== row.origin) {
      def = { name: row.head.name, params, rows: [], origin: row.origin };
      defs.set(key, def);
    }
    def.rows.push(row);
  }
  return defs;
}

/** Expand m-functions into ordinary rules, starting from `start`. */
export function expand(defs: Map<string, Def>, start: Expr, baseAlphabet: string[], roots: Expr[] = []): Expansion {
  let alphabet = [...new Set(baseAlphabet.filter((s) => s !== BLANK))];
  for (let round = 0; round < 4; round++) {
    const result = expandOnce(defs, start, alphabet, roots);
    const grown = [...new Set([...alphabet, ...result.symbols])];
    if (grown.length === alphabet.length) return result.expansion;
    alphabet = grown;
  }
  throw new ParseError("The m-functions keep introducing new symbols.");
}

function expandOnce(
  defs: Map<string, Def>,
  start: Expr,
  alphabet: string[],
  roots: Expr[],
): { expansion: Expansion; symbols: Set<string> } {
  const rules: Rule[] = [];
  const labels: Record<string, string> = {};
  const used = new Set<string>();
  const symbols = new Set<string>();
  const done = new Set<string>();
  const queue: { def: Def; env: Map<string, Value>; key: string }[] = [];

  const evalSymbol = (e: Expr, env: Map<string, Value>, line: number): string => {
    if (e.args.length) throw new ParseError(`“${e.name}(…)” is used where a symbol is expected.`, line);
    const v = env.get(e.name);
    if (v) {
      if (v.kind !== "symbol") throw new ParseError(`${e.name} is an m-configuration, but a symbol is expected.`, line);
      return v.symbol;
    }
    if (isGreek(e.name)) throw new ParseError(`The symbol variable ${e.name} has no value here.`, line);
    if (/^none$/i.test(e.name) || e.name === "_") return BLANK;
    const s = normaliseSymbol(e.name);
    symbols.add(s);
    return s;
  };

  const evalState = (e: Expr, env: Map<string, Value>, line: number): { key: string; label: string } => {
    if (!e.args.length) {
      const v = env.get(e.name);
      if (v) {
        if (v.kind !== "state") throw new ParseError(`${e.name} is a symbol, but an m-configuration is expected.`, line);
        return v;
      }
    }
    const defKey = `${e.name}/${e.args.length}`;
    const def = defs.get(defKey);
    if (!def) {
      if (e.args.length) throw new ParseError(`There is no m-function ${e.name} with ${e.args.length} variables.`, line);
      return { key: e.name, label: prettyName(e.name) };
    }
    const args: Value[] = e.args.map((a, i) =>
      kindOf(def.params[i] as string) === "symbol"
        ? { kind: "symbol", symbol: evalSymbol(a, env, line) }
        : { kind: "state", ...evalState(a, env, line) },
    );
    const show = (v: Value) => (v.kind === "state" ? v.key : v.symbol === BLANK ? "None" : v.symbol);
    const label = (v: Value) => (v.kind === "state" ? v.label : v.symbol === BLANK ? "None" : v.symbol);
    const key = args.length ? `${e.name}(${args.map(show).join(",")})` : e.name;
    if (!done.has(key)) {
      done.add(key);
      if (done.size > MAX_INSTANCES) {
        throw new ParseError(
          `The m-functions expand to more than ${MAX_INSTANCES} m-configurations. Turing warns that substitution can go on forever.`,
          line,
        );
      }
      labels[key] = args.length ? `${prettyName(e.name)}(${args.map(label).join(", ")})` : prettyName(e.name);
      used.add(defKey);
      queue.push({ def, env: new Map(def.params.map((p, i) => [p, args[i] as Value])), key });
    }
    return { key, label: labels[key] as string };
  };

  const startValue = evalState(start, new Map(), 0);
  for (const root of roots) evalState(root, new Map(), 0);
  while (queue.length) {
    const { def, env, key } = queue.shift() as (typeof queue)[number];
    for (const row of def.rows) {
      for (const [cond, rowEnv] of substituteCondition(row, env, alphabet)) {
        const ops = row.ops.map((op): Op => {
          if (op.kind !== "print") return op;
          const s = isGreek(op.symbol) ? evalSymbol({ name: op.symbol, args: [] }, rowEnv, row.line) : op.symbol;
          symbols.add(s);
          return s === BLANK ? { kind: "erase" } : { kind: "print", symbol: s };
        });
        const next = evalState(row.next, rowEnv, row.line);
        rules.push({ state: key, cond, ops, next: next.key, line: row.line, origin: row.origin });
      }
    }
  }
  return { expansion: { rules, start: startValue.key, labels, used }, symbols };
}

/** Substitute symbol variables in a condition; an unbound Greek letter matches any non-blank symbol and binds it. */
function substituteCondition(
  row: RawRow,
  env: Map<string, Value>,
  alphabet: string[],
): [SymbolCondition, Map<string, Value>][] {
  const { cond } = row;
  if (cond.kind !== "symbols" && cond.kind !== "not") return [[cond, env]];
  const unbound = cond.symbols.filter((s) => isGreek(s) && !env.has(s));
  if (unbound.length) {
    if (cond.kind !== "symbols" || cond.symbols.length !== 1) {
      throw new ParseError(`The symbol variable ${unbound[0]} has no value here.`, row.line);
    }
    const name = unbound[0] as string;
    return alphabet.map((s) => [
      { kind: "symbols", symbols: [s] },
      new Map([...env, [name, { kind: "symbol", symbol: s } as Value]]),
    ]);
  }
  const symbols = cond.symbols.map((s) => {
    const v = env.get(s);
    if (!v) return s;
    if (v.kind !== "symbol") throw new ParseError(`${s} is an m-configuration, not a symbol.`, row.line);
    return v.symbol;
  });
  return [[{ ...cond, symbols }, env]];
}

/** An expression as Turing would print it, given which variables are symbols. */
export function displayExpr(e: Expr, defs: Map<string, Def>, symbolPosition = false): string {
  if (symbolPosition) return /^none$/i.test(e.name) ? "None" : normaliseSymbol(e.name);
  if (!e.args.length) return isGreek(e.name) ? e.name : prettyName(e.name);
  const def = defs.get(`${e.name}/${e.args.length}`);
  const args = e.args.map((a, i) => displayExpr(a, defs, def ? kindOf(def.params[i] as string) === "symbol" : false));
  return `${prettyName(e.name)}(${args.join(", ")})`;
}
