/**
 * Stoic analysis (analysis): showing that an argument is a syllogism by
 * reducing it to indemonstrables with the themata.
 *
 * The rules, after Bobzien’s reconstruction (“Stoic Syllogistic”, 1996):
 *
 * - Thema 1 (extant): if from A and B, C follows, then from A and the
 *   contradictory of C, the contradictory of B follows. Here it is applied
 *   to any number of premisses: Γ, B ⊢ C gives Γ, C* ⊢ B*.
 * - Themata 2, 3, 4 (3 extant, 2 and 4 reconstructed): if from Δ, B follows,
 *   and from B together with some of Δ (thema 2), with external premisses
 *   (thema 3) or with both (thema 4), C follows, then C follows from Δ and
 *   the externals.
 *
 * Premisses are a set: an argument’s premisses are exactly those used, which
 * matches the Stoic rule that a redundant premiss spoils an argument.
 */
import { type Argument, type Formula, and, contradictory, key, opposes, or, subformulas } from "./formula";
import { type IndemonstrableMatch, type IndemonstrableNumber, matchIndemonstrable } from "./indemonstrables";

export type Step =
  | {
      rule: "indemonstrable";
      number: IndemonstrableNumber;
      extended: boolean;
      premisses: Formula[];
      conclusion: Formula;
    }
  | {
      rule: "thema1";
      /** The argument this one comes from by the first thema. */
      from: Step;
      premisses: Formula[];
      conclusion: Formula;
    }
  | {
      rule: "thema2" | "thema3" | "thema4";
      /** Δ ⊢ B. */
      left: Step;
      /** B with some of Δ and/or externals ⊢ C. */
      right: Step;
      premisses: Formula[];
      conclusion: Formula;
    };

export type Analysis =
  | { found: true; step: Step; themata: number }
  | { found: false; reason: "one-premiss" | "not-found" | "too-big" };

/** Most premisses the search will take. */
export const MAX_PREMISSES = 6;
/** Most themata in one analysis. */
export const MAX_THEMATA = 5;
const BUDGET = 200_000;

function uniq(fs: readonly Formula[]): Formula[] {
  const seen = new Map<string, Formula>();
  for (const f of fs) if (!seen.has(key(f))) seen.set(key(f), f);
  return [...seen.values()];
}

function seqKey(ps: readonly Formula[], c: Formula): string {
  return `${ps.map(key).sort().join("|")}⊢${key(c)}`;
}

/** All subsets of xs of size at least min, as index masks. */
function* masks(n: number, min: number): Generator<number> {
  for (let m = 1; m < 1 << n; m++) {
    let bits = 0;
    for (let x = m; x; x &= x - 1) bits++;
    if (bits >= min) yield m;
  }
}

const pick = <T>(xs: readonly T[], m: number): T[] => xs.filter((_, i) => (m >> i) & 1);

class Search {
  steps = 0;
  /** Sequents known to fail at a given depth (or less). */
  failed = new Map<string, number>();
  universe: Formula[];

  constructor(arg: Argument) {
    const subs = uniq([...arg.premisses, arg.conclusion].flatMap(subformulas));
    // A long conjunction or disjunction less one item, which the extended
    // third and fifth indemonstrables conclude.
    const shorter = subs.flatMap((f) =>
      (f.kind === "and" || f.kind === "or") && f.args.length > 2
        ? f.args.map((_, i) => ({ kind: f.kind, args: f.args.filter((_, j) => j !== i) }) as Formula)
        : [],
    );
    const all = uniq([...subs, ...shorter]);
    this.universe = uniq([...all, ...all.map(contradictory)]);
  }

  derive(ps: Formula[], c: Formula, depth: number, path: Set<string>): Step | undefined {
    if (++this.steps > BUDGET) throw new TooBig();
    const k = seqKey(ps, c);
    if (path.has(k)) return undefined;
    if ((this.failed.get(k) ?? -1) >= depth) return undefined;

    const m = matchIndemonstrable(ps, c);
    if (m) return { rule: "indemonstrable", number: m.number, extended: m.extended, premisses: ps, conclusion: c };

    if (depth > 0 && ps.length >= 2) {
      path.add(k);
      const found = this.byThema1(ps, c, depth, path) ?? this.byCut(ps, c, depth, path);
      path.delete(k);
      if (found) return found;
    }
    this.failed.set(k, depth);
    return undefined;
  }

  byThema1(ps: Formula[], c: Formula, depth: number, path: Set<string>): Step | undefined {
    for (const b of ps) {
      const others = ps.filter((p) => p !== b);
      const from = this.derive(uniq([...others, contradictory(c)]), contradictory(b), depth - 1, path);
      if (from) return { rule: "thema1", from, premisses: ps, conclusion: c };
    }
    return undefined;
  }

  byCut(ps: Formula[], c: Formula, depth: number, path: Set<string>): Step | undefined {
    const inPs = new Set(ps.map(key));
    const middles = this.universe.filter((b) => !inPs.has(key(b)) && key(b) !== key(c));
    for (let d = 0; d < depth; d++) {
      // Spend d themata on the left and the rest on the right; small left first.
      const leftDepth = d;
      const rightDepth = depth - 1 - d;
      for (const dm of masks(ps.length, 2)) {
        const delta = pick(ps, dm);
        const outside = ps.filter((_, i) => !((dm >> i) & 1));
        for (const b of middles) {
          const left = this.derive(delta, b, leftDepth, path);
          if (!left) continue;
          // Any subset of Δ may be used again on the right.
          for (let sm = 0; sm < 1 << delta.length; sm++) {
            const again = pick(delta, sm);
            if (outside.length === 0 && again.length === 0) continue;
            const right = this.derive(uniq([b, ...again, ...outside]), c, rightDepth, path);
            if (!right) continue;
            const rule = again.length === 0 ? "thema3" : outside.length === 0 ? "thema2" : "thema4";
            return { rule, left, right, premisses: ps, conclusion: c };
          }
        }
      }
    }
    return undefined;
  }
}

class TooBig extends Error {}

/** What the indemonstrables conclude from a leading premiss and a co-premiss. */
function conclusions(lead: Formula, co: Formula): Formula[] {
  const out: Formula[] = [];
  if (lead.kind === "if") {
    if (key(co) === key(lead.ante)) out.push(lead.cons);
    if (opposes(co, lead.cons)) out.push(contradictory(lead.ante));
  } else if (lead.kind === "not" && lead.arg.kind === "and") {
    const xs = lead.arg.args;
    xs.forEach((x, i) => {
      if (key(co) !== key(x)) return;
      const others = xs.filter((_, j) => j !== i);
      out.push(contradictory(others.length === 1 ? (others[0] as Formula) : and(...others)));
    });
  } else if (lead.kind === "or") {
    const xs = lead.args;
    xs.forEach((x, i) => {
      if (key(co) === key(x)) xs.forEach((y, j) => j !== i && out.push(contradictory(y)));
      if (opposes(co, x)) {
        const others = xs.filter((_, j) => j !== i);
        out.push(others.length === 1 ? (others[0] as Formula) : or(...others));
      }
    });
  }
  return out;
}

function cut(left: Step, right: Step): Step {
  const delta = new Set(left.premisses.map(key));
  const b = key(left.conclusion);
  const rest = right.premisses.filter((p) => key(p) !== b);
  const again = rest.filter((p) => delta.has(key(p)));
  const outside = rest.filter((p) => !delta.has(key(p)));
  const rule = again.length === 0 ? "thema3" : outside.length === 0 ? "thema2" : "thema4";
  return { rule, left, right, premisses: uniq([...left.premisses, ...outside]), conclusion: right.conclusion };
}

/**
 * Chain indemonstrables forward from the premisses, joining them with
 * themata 2 to 4. Fast for long chains; it never uses the first thema.
 */
function forward(ps: Formula[], c: Formula): Step | undefined {
  const known = new Map<string, { f: Formula; step?: Step }>();
  for (const p of ps) known.set(key(p), { f: p });
  for (let round = 0; round < 2 * MAX_PREMISSES; round++) {
    let added = false;
    const now = [...known.values()];
    for (const x of now) {
      for (const y of now) {
        if (x === y) continue;
        for (const z of conclusions(x.f, y.f)) {
          if (known.has(key(z))) continue;
          const m = matchIndemonstrable([x.f, y.f], z) as IndemonstrableMatch;
          let step: Step = { rule: "indemonstrable", number: m.number, extended: m.extended, premisses: [x.f, y.f], conclusion: z };
          if (x.step) step = cut(x.step, step);
          if (y.step) step = cut(y.step, step);
          known.set(key(z), { f: z, step });
          added = true;
        }
      }
    }
    const goal = known.get(key(c))?.step;
    if (goal) return seqKey(goal.premisses, c) === seqKey(ps, c) ? goal : undefined;
    if (!added) return undefined;
  }
  return undefined;
}

/** Find an analysis with as few themata as possible. */
export function analyse(arg: Argument): Analysis {
  const ps = uniq(arg.premisses);
  if (ps.length < 2) return { found: false, reason: "one-premiss" };
  if (ps.length > MAX_PREMISSES) return { found: false, reason: "too-big" };
  const search = new Search({ premisses: ps, conclusion: arg.conclusion });
  const leaf = matchIndemonstrable(ps, arg.conclusion);
  if (leaf) return { found: true, step: { rule: "indemonstrable", ...leaf, premisses: ps, conclusion: arg.conclusion }, themata: 0 };
  const chained = forward(ps, arg.conclusion);
  if (chained) return { found: true, step: chained, themata: countThemata(chained) };
  try {
    for (let depth = 1; depth <= MAX_THEMATA; depth++) {
      const step = search.derive(ps, arg.conclusion, depth, new Set());
      if (step) return { found: true, step, themata: countThemata(step) };
    }
  } catch (e) {
    if (e instanceof TooBig) return { found: false, reason: "too-big" };
    throw e;
  }
  return { found: false, reason: "not-found" };
}

export function countThemata(s: Step): number {
  switch (s.rule) {
    case "indemonstrable":
      return 0;
    case "thema1":
      return 1 + countThemata(s.from);
    default:
      return 1 + countThemata(s.left) + countThemata(s.right);
  }
}

/** The indemonstrables an analysis ends in, left to right. */
export function leaves(s: Step): Extract<Step, { rule: "indemonstrable" }>[] {
  switch (s.rule) {
    case "indemonstrable":
      return [s];
    case "thema1":
      return leaves(s.from);
    default:
      return [...leaves(s.left), ...leaves(s.right)];
  }
}
