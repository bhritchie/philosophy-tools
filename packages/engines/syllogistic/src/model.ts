/**
 * The canonical model. Every notation (words, letters, mood names, predicate
 * logic) parses into these types and prints from them.
 */

/** The four categorical forms: universal/particular × affirmative/negative. */
export type Form = "A" | "E" | "I" | "O";

export const FORMS: readonly Form[] = ["A", "E", "I", "O"];

export function isUniversal(form: Form): boolean {
  return form === "A" || form === "E";
}

export function isNegative(form: Form): boolean {
  return form === "E" || form === "O";
}

/** A categorical proposition. Subject and predicate are term keys (see Argument.labels). */
export interface Proposition {
  form: Form;
  subject: string;
  predicate: string;
}

/** Premises and a conclusion, with the display label of every term key. */
export interface Argument {
  premises: Proposition[];
  conclusion: Proposition;
  labels: Record<string, string>;
}

/**
 * Assumption profiles.
 * - modern: Boolean truth conditions; any term may be empty.
 * - nonempty: Boolean truth conditions; every term in the argument denotes something.
 * - medieval: any term may be empty, affirmatives carry existential import
 *   (A adds "and some S exists"), and O means "not every S is P", so it is true
 *   when S is empty.
 */
export type Profile = "modern" | "nonempty" | "medieval";

export const PROFILES: readonly Profile[] = ["nonempty", "modern", "medieval"];

export const PROFILE_NAMES: Record<Profile, string> = {
  nonempty: "Non-empty terms",
  modern: "Modern",
  medieval: "Medieval",
};

export const DEFAULT_PROFILE: Profile = "nonempty";

/** Terms in order of first appearance: premises first, then the conclusion. */
export function termsOf(arg: Argument): string[] {
  const seen: string[] = [];
  for (const p of [...arg.premises, arg.conclusion]) {
    for (const t of [p.subject, p.predicate]) if (!seen.includes(t)) seen.push(t);
  }
  return seen;
}

export function label(arg: Argument, term: string): string {
  return arg.labels[term] ?? term;
}
