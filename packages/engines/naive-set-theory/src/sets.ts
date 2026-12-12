/**
 * Hereditarily finite sets, with named atoms for illustration.
 *
 * Halmos's universe contains only sets, but pictures are easier to read
 * when some members are plain letters, so an atom is any name such as
 * `a`, `x` or `3`. Every value is kept canonical: members sorted and
 * without repeats, so two sets are equal exactly when they print the same.
 */

export type Atom = { kind: "atom"; name: string };
export type FiniteSet = { kind: "set"; members: readonly Value[] };
export type Value = Atom | FiniteSet;

export const EMPTY: FiniteSet = { kind: "set", members: [] };

export function atom(name: string): Atom {
  return { kind: "atom", name };
}

/** Compare by printed form, with atoms before sets. Total and stable. */
export function compare(x: Value, y: Value): number {
  if (x.kind !== y.kind) return x.kind === "atom" ? -1 : 1;
  const a = show(x);
  const b = show(y);
  if (a.length !== b.length && x.kind === "set") return a.length - b.length;
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Build a set from any members: sorts and removes repeats. */
export function set(...members: Value[]): FiniteSet {
  const sorted = [...members].sort(compare);
  const out: Value[] = [];
  for (const m of sorted) {
    const last = out[out.length - 1];
    if (!last || compare(last, m) !== 0) out.push(m);
  }
  return { kind: "set", members: out };
}

/** Print in the book's style: `∅` for the empty set, braces otherwise. */
export function show(v: Value): string {
  if (v.kind === "atom") return v.name;
  if (v.members.length === 0) return "∅";
  return `{${v.members.map(show).join(", ")}}`;
}

/** The axiom of extension: same members, same set. */
export function equals(x: Value, y: Value): boolean {
  return compare(x, y) === 0;
}

export function isMember(x: Value, s: FiniteSet): boolean {
  return s.members.some((m) => equals(m, x));
}

export function isSubset(a: FiniteSet, b: FiniteSet): boolean {
  return a.members.every((m) => isMember(m, b));
}

export function union(...sets: FiniteSet[]): FiniteSet {
  return set(...sets.flatMap((s) => s.members));
}

export function intersection(first: FiniteSet, ...rest: FiniteSet[]): FiniteSet {
  return set(...first.members.filter((m) => rest.every((s) => isMember(m, s))));
}

/** Relative complement A − B. */
export function difference(a: FiniteSet, b: FiniteSet): FiniteSet {
  return set(...a.members.filter((m) => !isMember(m, b)));
}

export function symmetricDifference(a: FiniteSet, b: FiniteSet): FiniteSet {
  return union(difference(a, b), difference(b, a));
}

/** Every subset of `s`, smallest first. */
export function powerSet(s: FiniteSet): FiniteSet {
  const n = s.members.length;
  if (n > 10) throw new RangeError("Power sets are limited to sets of at most 10 members.");
  const subsets: FiniteSet[] = [];
  for (let mask = 0; mask < 1 << n; mask++) {
    subsets.push(set(...s.members.filter((_, i) => mask & (1 << i))));
  }
  return set(...subsets);
}

/** The unordered pair {a, b}; {a, a} is the singleton {a}. */
export function pair(a: Value, b: Value): FiniteSet {
  return set(a, b);
}

/** Kuratowski's ordered pair: (a, b) = {{a}, {a, b}}. */
export function orderedPair(a: Value, b: Value): FiniteSet {
  return set(set(a), set(a, b));
}

/**
 * Read a Kuratowski pair back into its coordinates, or undefined if `p`
 * is not an ordered pair.
 */
export function coordinates(p: Value): [Value, Value] | undefined {
  if (p.kind !== "set") return undefined;
  const parts = p.members;
  if (parts.length === 1) {
    const only = parts[0] as Value;
    if (only.kind === "set" && only.members.length === 1) {
      const a = only.members[0] as Value;
      return [a, a];
    }
    return undefined;
  }
  if (parts.length !== 2) return undefined;
  const [small, big] = parts as [Value, Value];
  if (small.kind !== "set" || big.kind !== "set") return undefined;
  if (small.members.length !== 1 || big.members.length !== 2) return undefined;
  const a = small.members[0] as Value;
  if (!isMember(a, big)) return undefined;
  const b = big.members.find((m) => !equals(m, a)) as Value;
  return [a, b];
}

/** A × B as Kuratowski pairs, row by row. */
export function product(a: FiniteSet, b: FiniteSet): FiniteSet[][] {
  return a.members.map((x) => b.members.map((y) => orderedPair(x, y)));
}

/** The successor x⁺ = x ∪ {x}. */
export function successor(x: FiniteSet): FiniteSet {
  return union(x, set(x));
}

/** The von Neumann numeral for n: 0 = ∅, n + 1 = n⁺. */
export function numeral(n: number): FiniteSet {
  if (!Number.isInteger(n) || n < 0 || n > 8) throw new RangeError("Numerals run from 0 to 8.");
  let x: FiniteSet = EMPTY;
  for (let i = 0; i < n; i++) x = successor(x);
  return x;
}

/** How deeply braces nest: an atom is 0, ∅ is 1, {∅} is 2. */
export function depth(v: Value): number {
  if (v.kind === "atom") return 0;
  return 1 + Math.max(0, ...v.members.map(depth));
}

/** A reason two sets differ, for the axiom-of-extension illustration. */
export type ExtensionVerdict =
  | { equal: true }
  | { equal: false; witness: Value; inLeft: boolean };

export function compareByExtension(left: FiniteSet, right: FiniteSet): ExtensionVerdict {
  for (const m of left.members) if (!isMember(m, right)) return { equal: false, witness: m, inLeft: true };
  for (const m of right.members) if (!isMember(m, left)) return { equal: false, witness: m, inLeft: false };
  return { equal: true };
}

export type ParseResult = { ok: true; value: Value } | { ok: false; error: string; column: number };

/**
 * Read set notation: `{a, {b, c}, ∅}`. `{}` and `∅` both mean the empty
 * set. Atoms are runs of letters, digits and primes (so `0` is an atom,
 * not the empty set). Whitespace is ignored. Columns count from 1.
 */
export function parseSet(text: string): ParseResult {
  const chars = [...text];
  let i = 0;
  const fail = (error: string, at = i): ParseResult => ({ ok: false, error, column: at + 1 });
  const skip = () => {
    while (i < chars.length && /\s/.test(chars[i] as string)) i++;
  };
  const isName = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}'′_]/u.test(c) && c !== "∅";

  function value(): ParseResult {
    skip();
    const c = chars[i];
    if (c === undefined) return fail("Expected a set or a name here.");
    if (c === "∅") {
      i++;
      return { ok: true, value: EMPTY };
    }
    if (isName(c)) {
      const start = i;
      while (isName(chars[i])) i++;
      return { ok: true, value: atom(chars.slice(start, i).join("")) };
    }
    if (c !== "{") return fail(`“${c}” can’t start a member. Use braces, ∅ or a name.`);
    const open = i;
    i++;
    const members: Value[] = [];
    skip();
    if (chars[i] === "}") {
      i++;
      return { ok: true, value: EMPTY };
    }
    for (;;) {
      const m = value();
      if (!m.ok) return m;
      members.push(m.value);
      skip();
      const next = chars[i];
      if (next === ",") {
        i++;
        continue;
      }
      if (next === "}") {
        i++;
        return { ok: true, value: set(...members) };
      }
      if (next === undefined) return fail("This brace is never closed.", open);
      return fail("Expected a comma or a closing brace.");
    }
  }

  const result = value();
  if (!result.ok) return result;
  skip();
  if (i < chars.length) return fail("Unexpected text after the set.");
  return result;
}
