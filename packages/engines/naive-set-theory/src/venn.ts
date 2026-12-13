/**
 * Venn diagram expressions over up to three sets A, B, C inside a
 * universe E. A region of the diagram is a bitmask: bit 0 means "in A",
 * bit 1 "in B", bit 2 "in C"; region 0 lies outside every circle.
 */

export type VennExpr =
  | { op: "set"; name: string }
  | { op: "empty" }
  | { op: "universe" }
  | { op: "complement"; of: VennExpr }
  | { op: "union" | "intersection" | "difference" | "symmetric"; left: VennExpr; right: VennExpr };

export type BinaryOp = "union" | "intersection" | "difference" | "symmetric";

export const SET_NAMES = ["A", "B", "C"] as const;

const BINARY: Record<string, BinaryOp> = {
  "∪": "union",
  "|": "union",
  "∩": "intersection",
  "&": "intersection",
  "−": "difference",
  "-": "difference",
  "\\": "difference",
  "△": "symmetric",
  "^": "symmetric",
};

export const SYMBOL: Record<BinaryOp, string> = {
  union: "∪",
  intersection: "∩",
  difference: "−",
  symmetric: "△",
};

export type VennParse = { ok: true; expr: VennExpr; sets: number } | { ok: false; error: string; column: number };

/**
 * Parse an expression such as `A ∩ (B ∪ C)` or `(A ∪ B)′`. ASCII stand-ins:
 * `|` union, `&` intersection, `-` or `\` difference, `^` symmetric
 * difference, `'` complement. Mixing different operators without brackets
 * is an error, so every expression has one reading. `sets` is how many
 * circles the diagram needs (2 unless C appears).
 */
export function parseVenn(text: string): VennParse {
  const chars = [...text];
  let i = 0;
  let maxSet = 1;
  const skip = () => {
    while (i < chars.length && /\s/.test(chars[i] as string)) i++;
  };
  type R = { ok: true; expr: VennExpr } | { ok: false; error: string; column: number };
  const fail = (error: string, at = i): R => ({ ok: false, error, column: at + 1 });

  function postfix(e: VennExpr): VennExpr {
    for (;;) {
      skip();
      const c = chars[i];
      if (c === "′" || c === "'") {
        i++;
        e = { op: "complement", of: e };
      } else return e;
    }
  }

  function primary(): R {
    skip();
    const c = chars[i];
    if (c === undefined) return fail("Expected a set name such as A here.");
    if (c === "(") {
      const open = i;
      i++;
      const inner = expr();
      if (!inner.ok) return inner;
      skip();
      if (chars[i] !== ")") return fail("This bracket is never closed.", open);
      i++;
      return { ok: true, expr: postfix(inner.expr) };
    }
    if (c === "∅") {
      i++;
      return { ok: true, expr: postfix({ op: "empty" }) };
    }
    if (c === "E") {
      i++;
      return { ok: true, expr: postfix({ op: "universe" }) };
    }
    const index = (SET_NAMES as readonly string[]).indexOf(c.toUpperCase());
    if (index >= 0) {
      i++;
      maxSet = Math.max(maxSet, index);
      return { ok: true, expr: postfix({ op: "set", name: c.toUpperCase() }) };
    }
    return fail(`“${c}” isn’t a set here. Use A, B, C, E or ∅.`);
  }

  function expr(): R {
    const first = primary();
    if (!first.ok) return first;
    let left = first.expr;
    let seen: BinaryOp | undefined;
    for (;;) {
      skip();
      const c = chars[i];
      if (c === undefined || c === ")") return { ok: true, expr: left };
      const op = BINARY[c];
      if (!op) return fail(`Expected an operation such as ∪ or ∩, not “${c}”.`);
      if (seen && seen !== op) {
        return fail(`Add brackets: ${SYMBOL[seen]} and ${SYMBOL[op]} together could be read two ways.`);
      }
      seen = op;
      i++;
      const right = primary();
      if (!right.ok) return right;
      left = { op, left, right: right.expr };
    }
  }

  const result = expr();
  if (!result.ok) return { ok: false, error: result.error, column: result.column };
  skip();
  if (i < chars.length) return { ok: false, error: "This closing bracket has no opening bracket.", column: i + 1 };
  return { ok: true, expr: result.expr, sets: maxSet >= 2 ? 3 : 2 };
}

/** Is the region (a bitmask) part of the set the expression names? */
export function contains(e: VennExpr, region: number): boolean {
  switch (e.op) {
    case "set":
      return (region & (1 << SET_NAMES.indexOf(e.name as (typeof SET_NAMES)[number]))) !== 0;
    case "empty":
      return false;
    case "universe":
      return true;
    case "complement":
      return !contains(e.of, region);
    case "union":
      return contains(e.left, region) || contains(e.right, region);
    case "intersection":
      return contains(e.left, region) && contains(e.right, region);
    case "difference":
      return contains(e.left, region) && !contains(e.right, region);
    case "symmetric":
      return contains(e.left, region) !== contains(e.right, region);
  }
}

/** The regions an expression shades, in a diagram of `sets` circles. */
export function regions(e: VennExpr, sets: number): number[] {
  const out: number[] = [];
  for (let r = 0; r < 1 << sets; r++) if (contains(e, r)) out.push(r);
  return out;
}

/** Print with the book's symbols and only the brackets the parser needs. */
export function showVenn(e: VennExpr): string {
  const binary = (x: VennExpr) =>
    x.op === "union" || x.op === "intersection" || x.op === "difference" || x.op === "symmetric";
  switch (e.op) {
    case "set":
      return e.name;
    case "empty":
      return "∅";
    case "universe":
      return "E";
    case "complement": {
      const of = showVenn(e.of);
      return binary(e.of) ? `(${of})′` : `${of}′`;
    }
    default:
      {
        // Left-associative: a left operand with the same operation needs no brackets.
        const left = binary(e.left) && e.left.op !== e.op ? `(${showVenn(e.left)})` : showVenn(e.left);
        const right = binary(e.right) ? `(${showVenn(e.right)})` : showVenn(e.right);
        return `${left} ${SYMBOL[e.op]} ${right}`;
      }
  }
}

/** Do two expressions name the same set for every choice of A, B, C? */
export function sameRegions(x: VennExpr, y: VennExpr): boolean {
  for (let r = 0; r < 8; r++) if (contains(x, r) !== contains(y, r)) return false;
  return true;
}

/** Plain-language name of a region, for screen readers. */
export function describeRegion(region: number, sets: number): string {
  const names = SET_NAMES.slice(0, sets);
  const inside = names.filter((_, k) => region & (1 << k));
  const outside = names.filter((_, k) => !(region & (1 << k)));
  if (inside.length === 0) return `outside ${names.join(", ")}`;
  if (outside.length === 0) return `in ${names.join(", ")}`;
  return `in ${inside.join(" and ")}, not ${outside.join(" or ")}`;
}

/** One operation in working out an expression, with the operands it combines. */
export interface VennStep {
  expr: VennExpr;
  /** The operands: one for a complement, two otherwise. */
  operands: VennExpr[];
}

/**
 * The operations of an expression in the order you would carry them out:
 * inner brackets first, left before right, the whole expression last.
 * Bare set names are not steps.
 */
export function steps(e: VennExpr): VennStep[] {
  switch (e.op) {
    case "set":
    case "empty":
    case "universe":
      return [];
    case "complement":
      return [...steps(e.of), { expr: e, operands: [e.of] }];
    default:
      return [...steps(e.left), ...steps(e.right), { expr: e, operands: [e.left, e.right] }];
  }
}
