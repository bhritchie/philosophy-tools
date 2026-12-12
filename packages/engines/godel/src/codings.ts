/**
 * Codings: a table from symbols to numbers, and a way to pack a string of
 * codes into one number (prime powers, or the codes written one after another).
 */
import { PREDICATE_LETTERS, PRIME, VARIABLE_LETTERS } from "./arithmetic";
import { GODEL_LETTERS, subscript } from "./system-p";
import { isSmallPrime, prime } from "./primes";

export type CodingId = "prime" | "two-digit" | "nagel-newman" | "godel-1931";
export type Language = "arithmetic" | "system-p";
export type Packing = "prime-powers" | "two-digit";

export interface TableRow {
  symbol: string;
  code: string;
  note?: string;
}

export interface Coding {
  id: CodingId;
  name: string;
  /** One sentence on where the coding comes from. */
  about: string;
  language: Language;
  packing: Packing;
  /** Whether the diagonal lemma walkthrough and proofs run in this coding. */
  diagonal: boolean;
  /** The table, for display. */
  table: TableRow[];
  /** Split a token (a variable may be several symbols) into this coding's symbols. */
  symbols(token: string): string[];
  /** A symbol's code, or a reason it has none. */
  code(symbol: string): number | { error: string };
  /** The symbol with this code, if any. */
  symbol(code: number): string | undefined;
}

/** The finite alphabet of the toy language, in code order (prime-power codes 1 to 32). */
export const ALPHABET = [
  "¬",
  "∧",
  "∨",
  "→",
  "↔",
  "∀",
  "∃",
  "=",
  "(",
  ")",
  ",",
  "S",
  "+",
  "×",
  "d",
  "0",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  ...VARIABLE_LETTERS,
  PRIME,
  ...PREDICATE_LETTERS,
] as const;

/** Spell a variable or predicate letter with primes as separate symbols. */
function spellOut(token: string): string[] {
  return [...token];
}

function alphabetCoding(
  id: "prime" | "two-digit",
  name: string,
  about: string,
  packing: Packing,
  offset: number,
): Coding {
  const codes = new Map<string, number>(ALPHABET.map((s, i) => [s, i + 1 + offset]));
  const symbols = new Map<number, string>(ALPHABET.map((s, i) => [i + 1 + offset, s]));
  return {
    id,
    name,
    about,
    language: "arithmetic",
    packing,
    diagonal: true,
    table: ALPHABET.map((s, i) => ({ symbol: s, code: String(i + 1 + offset) })),
    symbols: spellOut,
    code: (s) => codes.get(s) ?? { error: `“${s}” has no code.` },
    symbol: (c) => symbols.get(c),
  };
}

export const PRIME_POWERS = alphabetCoding(
  "prime",
  "Prime powers",
  "This tool’s own table for its toy arithmetic, packed with prime powers as Gödel did.",
  "prime-powers",
  0,
);

export const TWO_DIGIT = alphabetCoding(
  "two-digit",
  "Two-digit codes",
  "The same table with 9 added, so every code has two digits, written one after another. Short numbers you can read by eye.",
  "two-digit",
  9,
);

/** Nagel and Newman’s constant signs, keyed by the toy language’s symbols. */
const NN_SIGNS: [string, string, number][] = [
  ["¬", "~", 1],
  ["∨", "∨", 2],
  ["→", "⊃", 3],
  ["∃", "∃", 4],
  ["=", "=", 5],
  ["0", "0", 6],
  ["S", "s", 7],
  ["(", "(", 8],
  [")", ")", 9],
  [",", ",", 10],
  ["+", "+", 11],
  ["×", "×", 12],
];
const NN_CODES = new Map(NN_SIGNS.map(([s, , c]) => [s, c]));
const NN_SYMBOLS = new Map(NN_SIGNS.map(([s, , c]) => [c, s]));

/** The i-th prime above 12 (13, 17, 19, …). */
function primeAbove(floor: number, i: number): number {
  let k = 0;
  while (prime(k) <= floor) k++;
  return prime(k + i);
}

/** Index of a variable or predicate letter with primes: x 0, y 1, z 2, x′ 3, … */
function letterIndex(token: string, letters: readonly string[]): number | undefined {
  const at = letters.indexOf(token[0] ?? "");
  if (at < 0 || ![...token.slice(1)].every((c) => c === PRIME)) return undefined;
  return at + letters.length * (token.length - 1);
}

function fromIndex(i: number, letters: readonly string[]): string {
  return (letters[i % letters.length] as string) + PRIME.repeat(Math.floor(i / letters.length));
}

/** Integer k-th root of n if n is an exact k-th power of a prime above floor. */
function primeRoot(n: number, k: number, floor: number): number | undefined {
  const r = Math.round(n ** (1 / k));
  return r > floor && r ** k === n && isSmallPrime(r) ? r : undefined;
}

const NN_MISSING: Record<string, string> = {
  "∀": "Nagel and Newman have no sign for ∀: write ¬∃x¬ instead.",
  "∧": "Nagel and Newman have no sign for ∧: write ¬(¬A ∨ ¬B) instead.",
  "↔": "Nagel and Newman have no sign for ↔.",
  d: "Nagel and Newman have no sign for d, the diagonal function.",
};

export const NAGEL_NEWMAN: Coding = {
  id: "nagel-newman",
  name: "Nagel and Newman (1958)",
  about:
    "The table in Nagel and Newman’s Gödel’s Proof: twelve constant signs, numerical variables as primes above 12, predicate variables as their cubes.",
  language: "arithmetic",
  packing: "prime-powers",
  diagonal: false,
  table: [
    ...NN_SIGNS.map(([, shown, c]) => ({ symbol: shown, code: String(c) })),
    { symbol: "x, y, z, x′, …", code: "13, 17, 19, 23, …", note: "primes above 12" },
    { symbol: "P, Q, R, P′, …", code: "13³, 17³, 19³, 23³, …", note: "cubes of those primes" },
  ],
  symbols: (token) => [token],
  code(symbol) {
    const fixed = NN_CODES.get(symbol);
    if (fixed !== undefined) return fixed;
    const v = letterIndex(symbol, VARIABLE_LETTERS);
    if (v !== undefined) return primeAbove(12, v);
    const p = letterIndex(symbol, PREDICATE_LETTERS);
    if (p !== undefined) return primeAbove(12, p) ** 3;
    if (/^[0-9]$/.test(symbol)) return { error: "Nagel and Newman have only 0 as a numeral: write S0, SS0, … instead." };
    return { error: NN_MISSING[symbol] ?? `Nagel and Newman have no sign for “${symbol}”.` };
  },
  symbol(code) {
    const fixed = NN_SYMBOLS.get(code);
    if (fixed !== undefined) return fixed;
    const asVar = primeRoot(code, 1, 12);
    if (asVar !== undefined) return fromIndex(primeIndexAbove(asVar, 12), VARIABLE_LETTERS);
    const asPred = primeRoot(code, 3, 12);
    if (asPred !== undefined) return fromIndex(primeIndexAbove(asPred, 12), PREDICATE_LETTERS);
    return undefined;
  },
};

function primeIndexAbove(p: number, floor: number): number {
  let i = 0;
  while (primeAbove(floor, i) < p) i++;
  return i;
}

const GODEL_SIGNS: [string, number][] = [
  ["0", 1],
  ["f", 3],
  ["~", 5],
  ["∨", 7],
  ["Π", 9],
  ["(", 11],
  [")", 13],
];
const G_CODES = new Map(GODEL_SIGNS);
const G_SYMBOLS = new Map(GODEL_SIGNS.map(([s, c]) => [c, s]));
/** The largest type the decoder looks for. */
const MAX_TYPE = 9;

export const GODEL_1931: Coding = {
  id: "godel-1931",
  name: "Gödel (1931), system P",
  about:
    "Gödel’s own table, for the signs of his system P: 0, f (successor), ~, ∨, Π (for all) and brackets get 1 to 13; a variable of type n gets pⁿ for a prime p above 13.",
  language: "system-p",
  packing: "prime-powers",
  diagonal: false,
  table: [
    ...GODEL_SIGNS.map(([s, c]) => ({ symbol: s, code: String(c) })),
    { symbol: "x₁, y₁, z₁, u₁", code: "17, 19, 23, 29", note: "type 1: primes above 13" },
    { symbol: "x₂, y₂, z₂, u₂", code: "17², 19², 23², 29²", note: "type 2: their squares" },
    { symbol: "xₙ, …", code: "17ⁿ, …", note: "type n: n-th powers" },
  ],
  symbols: (token) => [token],
  code(symbol) {
    const fixed = G_CODES.get(symbol);
    if (fixed !== undefined) return fixed;
    const m = /^([a-z])([₀-₉]+)$/.exec(symbol);
    const letter = m ? GODEL_LETTERS.indexOf(m[1] as (typeof GODEL_LETTERS)[number]) : -1;
    if (!m || letter < 0) return { error: `“${symbol}” is not a sign of system P.` };
    const type = Number([...(m[2] as string)].map((c) => c.charCodeAt(0) - 0x2080).join(""));
    return primeAbove(13, letter) ** type;
  },
  symbol(code) {
    const fixed = G_SYMBOLS.get(code);
    if (fixed !== undefined) return fixed;
    for (let type = 1; type <= MAX_TYPE; type++) {
      const root = primeRoot(code, type, 13);
      if (root === undefined) continue;
      const letter = GODEL_LETTERS[primeIndexAbove(root, 13)];
      if (letter) return letter + subscript(type);
    }
    return undefined;
  },
};

export const CODINGS: readonly Coding[] = [PRIME_POWERS, TWO_DIGIT, NAGEL_NEWMAN, GODEL_1931];

export function coding(id: string): Coding | undefined {
  return CODINGS.find((c) => c.id === id);
}
