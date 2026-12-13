/**
 * Encoding a formula as one number, and decoding a number back.
 */
import { type Formula, type Term, formulaTokens, parseFormula, parseTerm, spaced, substitute, termTokens } from "./arithmetic";
import type { Coding } from "./codings";
import { prime } from "./primes";
import { type PFormula, parseP, pTokens } from "./system-p";

/** Inputs longer than this many digits are refused, to keep the page responsive. */
export const MAX_DIGITS = 100_000;

export interface Position {
  /** The symbol, as the coding writes it. */
  symbol: string;
  code: number;
  /** The prime for this position (prime-power packing only). */
  prime?: number;
}

export type Encoded =
  | {
      ok: true;
      /** The canonical formula as readable text. */
      text: string;
      positions: Position[];
      number: bigint;
    }
  | { ok: false; error: string; column?: number };

/** Split tokens into the coding’s symbols and look up their codes. */
export function codesOf(tokens: readonly string[], coding: Coding): { ok: true; positions: Position[] } | { ok: false; error: string } {
  const positions: Position[] = [];
  for (const symbol of tokens.flatMap((t) => coding.symbols(t))) {
    const code = coding.code(symbol);
    if (typeof code !== "number") return { ok: false, error: code.error };
    positions.push({ symbol, code, ...(coding.packing === "prime-powers" ? { prime: prime(positions.length) } : {}) });
  }
  return { ok: true, positions };
}

/** Pack codes into one number. */
export function pack(codes: readonly number[], coding: Coding): bigint {
  if (coding.packing === "two-digit") return codes.length === 0 ? 0n : BigInt(codes.map((c) => String(c)).join(""));
  let n = 1n;
  codes.forEach((c, i) => {
    n *= BigInt(prime(i)) ** BigInt(c);
  });
  return n;
}

/** Encode a list of canonical tokens. */
export function encodeTokens(tokens: readonly string[], coding: Coding, text = spaced(tokens)): Encoded {
  const codes = codesOf(tokens, coding);
  if (!codes.ok) return codes;
  return { ok: true, text, positions: codes.positions, number: pack(codes.positions.map((p) => p.code), coding) };
}

export function encodeFormulaTree(f: Formula, coding: Coding): Encoded {
  return encodeTokens(formulaTokens(f), coding);
}

/** Parse what was typed in the coding’s language and encode it. */
export function encode(text: string, coding: Coding): Encoded {
  if (coding.language === "system-p") {
    const parsed = parseP(text);
    if (!parsed.ok) return parsed;
    const tokens = pTokens(parsed.value);
    return encodeTokens(tokens, coding, tokens.join(""));
  }
  const parsed = parseFormula(text);
  if (!parsed.ok) return parsed;
  return encodeFormulaTree(parsed.value, coding);
}

export interface Factor {
  prime: number;
  exponent: number;
}

/**
 * Read a number: plain digits (spaces, commas and underscores ignored), or a
 * product of powers such as 2^6 × 3^5 × 5^6.
 */
export function readNumber(text: string): { ok: true; value: bigint } | { ok: false; error: string } {
  const t = text.trim();
  if (t === "") return { ok: false, error: "Paste or type a number." };
  if (/[\^×*·]/.test(t)) {
    let n = 1n;
    for (const part of t.split(/[×*·]/)) {
      const m = /^\s*(\d+)\s*(?:\^\s*(\d+)\s*)?$/.exec(part);
      if (!m) return { ok: false, error: `“${part.trim()}” is not a power like 2^6.` };
      const exponent = Number(m[2] ?? "1");
      if (exponent > MAX_DIGITS * 4) return { ok: false, error: "That exponent is too large for this tool." };
      n *= BigInt(m[1] as string) ** BigInt(exponent);
    }
    if (n.toString().length > MAX_DIGITS) return { ok: false, error: `This tool handles numbers up to ${MAX_DIGITS.toLocaleString("en")} digits.` };
    return { ok: true, value: n };
  }
  const digits = t.replace(/[\s,_]/g, "");
  if (!/^\d+$/.test(digits)) return { ok: false, error: "A number has only digits (or write a product such as 2^6 × 3^5)." };
  if (digits.length > MAX_DIGITS) return { ok: false, error: `This tool handles numbers up to ${MAX_DIGITS.toLocaleString("en")} digits.` };
  return { ok: true, value: BigInt(digits) };
}

/** Divide out p as often as possible, in big steps (p, p², p⁴, …) so large exponents stay fast. */
function divideOut(n: bigint, p: bigint): [bigint, number] {
  let exponent = 0;
  while (n % p === 0n) {
    let power = p;
    let e = 1;
    while (n % (power * power) === 0n) {
      power *= power;
      e *= 2;
    }
    n /= power;
    exponent += e;
  }
  return [n, exponent];
}

export type Factored = { ok: true; factors: Factor[] } | { ok: false; factors: Factor[]; error: string };

/** Factor n as 2^a × 3^b × 5^c × … with no prime skipped. */
export function factorConsecutive(n: bigint): Factored {
  if (n < 1n) return { ok: false, factors: [], error: "0 is not the number of anything: every code is at least 1." };
  const factors: Factor[] = [];
  let rest = n;
  for (let i = 0; rest > 1n; i++) {
    const p = prime(i);
    const [left, exponent] = divideOut(rest, BigInt(p));
    if (exponent === 0) {
      return {
        ok: false,
        factors,
        error:
          i === 0
            ? "Not a code: it is odd, and every code starts with a power of 2."
            : `Not a code: it is not divisible by ${p}, but it has a larger prime factor, so the string would have a gap at position ${i + 1}.`,
      };
    }
    factors.push({ prime: p, exponent });
    rest = left;
  }
  return { ok: true, factors };
}

export type Reading =
  | { kind: "formula"; text: string; formula?: Formula; pFormula?: PFormula }
  | { kind: "term"; text: string; term: Term }
  | { kind: "string"; text: string; why: string };

export type Decoded =
  | {
      ok: true;
      positions: Position[];
      /** For two-digit codes, a proof: one reading per line (separated by 00). */
      lines: Reading[];
    }
  | { ok: false; error: string; positions: Position[] };

/** Read a string of symbols in the coding’s language. */
export function read(symbols: readonly string[], coding: Coding): Reading {
  const joined = symbols.join("");
  const shown = coding.language === "system-p" ? joined : spaced(symbols);
  if (symbols.length === 0) return { kind: "string", text: "", why: "This is the empty string: no symbols at all." };
  if (coding.language === "system-p") {
    const p = parseP(joined);
    if (p.ok && pTokens(p.value).join("") === joined) return { kind: "formula", text: shown, pFormula: p.value };
    return { kind: "string", text: shown, why: p.ok ? "It is not a formula of system P as Gödel writes it." : `It is not a formula of system P. ${p.error}` };
  }
  const canonical = (tokens: string[]) => tokens.flatMap((t) => coding.symbols(t)).join(" ") === symbols.join(" ");
  const f = parseFormula(joined);
  if (f.ok) {
    const tokens = formulaTokens(f.value);
    if (canonical(tokens)) return { kind: "formula", text: shown, formula: f.value };
    return {
      kind: "string",
      text: shown,
      why: `It is not a formula in the strict form the coding uses, which would be ${spaced(tokens)}.`,
    };
  }
  const t = parseTerm(joined);
  if (t.ok && canonical(termTokens(t.value))) return { kind: "term", text: shown, term: t.value };
  return { kind: "string", text: shown, why: `It is not a formula: ${f.error}` };
}

/** Decode a number into symbols, then read them. */
export function decode(n: bigint, coding: Coding): Decoded {
  const positions: Position[] = [];
  const lines: string[][] = [[]];
  if (coding.packing === "two-digit") {
    const digits = n === 0n ? "" : n.toString();
    if (digits.length % 2 === 1)
      return { ok: false, positions, error: "Not a code: it has an odd number of digits, and every code has two." };
    for (let i = 0; i < digits.length; i += 2) {
      const code = Number(digits.slice(i, i + 2));
      if (code === 0) {
        positions.push({ symbol: "line break", code });
        lines.push([]);
        continue;
      }
      const symbol = coding.symbol(code);
      if (symbol === undefined)
        return { ok: false, positions, error: `Not a code: ${digits.slice(i, i + 2)} (digits ${i + 1}–${i + 2}) is not the code of any symbol.` };
      positions.push({ symbol, code });
      lines[lines.length - 1]?.push(symbol);
    }
  } else {
    const factored = factorConsecutive(n);
    for (const { prime: p, exponent } of factored.factors) {
      const symbol = coding.symbol(exponent);
      if (symbol === undefined)
        return {
          ok: false,
          positions,
          error: `Not a code: the exponent of ${p} is ${exponent}, which is not the code of any symbol.`,
        };
      positions.push({ symbol, code: exponent, prime: p });
      lines[0]?.push(symbol);
    }
    if (!factored.ok) return { ok: false, positions, error: factored.error };
  }
  return { ok: true, positions, lines: lines.map((l) => read(l, coding)) };
}

/** The diagonal function: the number of F(n̄), where F is the formula numbered n; 0 if n numbers no formula. */
export function diag(n: bigint, coding: Coding): bigint {
  const d = decode(n, coding);
  if (!d.ok || d.lines.length !== 1) return 0n;
  const reading = d.lines[0] as Reading;
  if (reading.kind !== "formula" || !reading.formula) return 0n;
  const e = encodeFormulaTree(substitute(reading.formula, "x", { k: "num", n }), coding);
  return e.ok ? e.number : 0n;
}

/** Number of decimal digits. */
export function digitCount(n: bigint): number {
  return n < 0n ? n.toString().length - 1 : n.toString().length;
}

/** log10 of a positive bigint, accurate to about 15 significant figures. */
export function log10(n: bigint): number {
  const s = n.toString();
  const head = Number(s.slice(0, 17));
  return Math.log10(head) + (s.length - Math.min(s.length, 17));
}
