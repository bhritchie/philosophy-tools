/**
 * Set-theoretic semantics by brute force. A model for n terms says which of
 * the 2^n Venn regions are inhabited; region r contains the things that fall
 * under term i exactly when bit i of r is set. Truth of a categorical
 * proposition depends only on which regions are inhabited, so checking every
 * model decides validity exactly. For n terms there are 2^(2^n) models: 256 for
 * three terms, 65,536 for four.
 */
import { type Argument, type Profile, type Proposition, termsOf } from "./model";

export const MAX_TERMS = 4;

export interface Model {
  terms: string[];
  /** inhabited[r] is true when region r has something in it. */
  inhabited: boolean[];
}

function bit(terms: readonly string[], term: string): number {
  const i = terms.indexOf(term);
  if (i < 0) throw new Error(`Unknown term ${term}`);
  return 1 << i;
}

function some(model: Model, test: (r: number) => boolean): boolean {
  return model.inhabited.some((on, r) => on && test(r));
}

/** Does the term denote anything in this model? */
export function nonEmpty(model: Model, term: string): boolean {
  const b = bit(model.terms, term);
  return some(model, (r) => (r & b) !== 0);
}

export function holds(p: Proposition, model: Model, profile: Profile): boolean {
  const s = bit(model.terms, p.subject);
  const q = bit(model.terms, p.predicate);
  const sp = some(model, (r) => (r & s) !== 0 && (r & q) !== 0);
  const sNotP = some(model, (r) => (r & s) !== 0 && (r & q) === 0);
  const sExists = nonEmpty(model, p.subject);
  switch (p.form) {
    case "A":
      return profile === "medieval" ? !sNotP && sExists : !sNotP;
    case "E":
      return !sp;
    case "I":
      return sp;
    case "O":
      return profile === "medieval" ? sNotP || !sExists : sNotP;
  }
}

const orders = new Map<number, number[]>();

/**
 * Every mask over `regions` bits, fewest inhabited regions first, so
 * counterexamples are as small as possible. The empty universe comes last:
 * standard first-order logic has no such model, and a counterexample where
 * something exists is easier to read.
 */
function masks(regions: number): number[] {
  let list = orders.get(regions);
  if (!list) {
    const count = (m: number) => {
      let c = 0;
      for (let x = m; x; x &= x - 1) c++;
      return c;
    };
    list = Array.from({ length: 2 ** regions }, (_, m) => m).sort((a, b) => (a === 0 ? 1 : 0) - (b === 0 ? 1 : 0) || count(a) - count(b) || a - b);
    orders.set(regions, list);
  }
  return list;
}

/** Every model over these terms, smallest first. */
export function* models(terms: readonly string[]): Generator<Model> {
  const regions = 2 ** terms.length;
  for (const m of masks(regions)) {
    yield { terms: [...terms], inhabited: Array.from({ length: regions }, (_, r) => (m >> r) % 2 === 1) };
  }
}

/** Models where every premise holds on the profile (and every term in `assume` is non-empty). */
export function* premiseModels(arg: Argument, profile: Profile, assume: readonly string[] = []): Generator<Model> {
  const terms = termsOf(arg);
  const required = profile === "nonempty" ? terms : assume;
  for (const model of models(terms)) {
    if (!required.every((t) => nonEmpty(model, t))) continue;
    if (arg.premises.every((p) => holds(p, model, profile))) yield model;
  }
}

export type Verdict = { valid: true } | { valid: false; counterexample: Model };

/**
 * Is the argument valid on this profile? `assume` adds "this term is
 * non-empty" for each listed term. Throws if the argument has more than
 * MAX_TERMS terms.
 */
export function check(arg: Argument, profile: Profile, assume: readonly string[] = []): Verdict {
  if (termsOf(arg).length > MAX_TERMS) throw new Error(`At most ${MAX_TERMS} terms.`);
  for (const model of premiseModels(arg, profile, assume)) {
    if (!holds(arg.conclusion, model, profile)) return { valid: false, counterexample: model };
  }
  return { valid: true };
}

/**
 * The smallest sets of terms whose non-emptiness makes an argument valid on
 * the modern profile. Empty list: valid already, or not valid even with every
 * term non-empty. A list holding [[]] never happens.
 */
export function existenceNeeded(arg: Argument): string[][] {
  if (check(arg, "modern").valid) return [];
  const terms = termsOf(arg);
  for (let size = 1; size <= terms.length; size++) {
    const found = subsets(terms, size).filter((s) => check(arg, "modern", s).valid);
    if (found.length > 0) return found;
  }
  return [];
}

function subsets<T>(items: readonly T[], size: number): T[][] {
  if (size === 0) return [[]];
  const out: T[][] = [];
  items.forEach((item, i) => {
    for (const rest of subsets(items.slice(i + 1), size - 1)) out.push([item, ...rest]);
  });
  return out;
}

/** The terms that fall under each inhabited region, for showing a model as sets. */
export function asSets(model: Model): { members: Record<string, number[]>; regionOf: number[] } {
  const members: Record<string, number[]> = Object.fromEntries(model.terms.map((t) => [t, []]));
  const regionOf: number[] = [];
  model.inhabited.forEach((on, r) => {
    if (!on) return;
    regionOf.push(r);
    const individual = regionOf.length;
    model.terms.forEach((t, i) => {
      if ((r >> i) % 2 === 1) members[t]?.push(individual);
    });
  });
  return { members, regionOf };
}
