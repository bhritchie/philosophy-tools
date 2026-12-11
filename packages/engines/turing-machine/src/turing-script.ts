/**
 * Turing's typography: Fraktur m-configuration names and the schwa (ə) start
 * marker, with ASCII aliases for typing (`b` for 𝔟, `@` for ə).
 */

const UPPER_EXCEPTIONS: Record<string, number> = { C: 0x212d, H: 0x210c, I: 0x2111, R: 0x211c, Z: 0x2128 };

function frakturChar(c: string): string {
  const code = c.charCodeAt(0);
  if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d51e + code - 97);
  if (code >= 65 && code <= 90) {
    const special = UPPER_EXCEPTIONS[c];
    return String.fromCodePoint(special ?? 0x1d504 + code - 65);
  }
  return c;
}

const FROM_FRAKTUR = new Map<string, string>();
for (let code = 65; code <= 122; code++) {
  if (code > 90 && code < 97) continue;
  const c = String.fromCharCode(code);
  FROM_FRAKTUR.set(frakturChar(c), c);
}

/** `b` → 𝔟, `pe` → 𝔭𝔢. Digits, primes and punctuation are unchanged. */
export function toFraktur(name: string): string {
  return [...name].map(frakturChar).join("");
}

/** 𝔟 → `b`; ASCII is returned unchanged. */
export function fromFraktur(name: string): string {
  return [...name].map((c) => FROM_FRAKTUR.get(c) ?? c).join("");
}

export const SCHWA = "ə";

/** Symbol aliases accepted on input: `@` for ə. */
export function normaliseSymbol(s: string): string {
  return s === "@" ? SCHWA : s;
}

/** The ASCII alias table, for the help text. */
export const ASCII_ALIASES: readonly { ascii: string; turing: string; meaning: string }[] = [
  { ascii: "b, c, e, f …", turing: "𝔟, 𝔠, 𝔢, 𝔣 …", meaning: "m-configuration names (Fraktur)" },
  { ascii: "@", turing: SCHWA, meaning: "Turing's start-of-tape marker" },
  { ascii: "None or _", turing: "None", meaning: "the blank square" },
  { ascii: "Any", turing: "Any", meaning: "any symbol except the blank" },
  { ascii: "not x", turing: "not x", meaning: "any symbol other than x" },
  { ascii: "x or y", turing: "x or y", meaning: "either symbol" },
];
