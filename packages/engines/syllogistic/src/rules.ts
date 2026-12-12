/**
 * The traditional rules of the syllogism, as explanations. Validity itself is
 * decided by the model search in semantics.ts; tests check that these rules
 * agree with it on all 256 mood-figure combinations, for every profile.
 *
 * Distribution: universals distribute their subject, negatives their
 * predicate, and nothing else is distributed.
 */
import { type Argument, type Form, type Profile, type Proposition, isNegative, isUniversal } from "./model";
import type { Shape } from "./moods";

export function distributes(p: Proposition, term: string): boolean {
  return (term === p.subject && isUniversal(p.form)) || (term === p.predicate && isNegative(p.form));
}

export type RuleId =
  | "middle"
  | "illicit-major"
  | "illicit-minor"
  | "two-negatives"
  | "negative-premise"
  | "negative-conclusion"
  | "existential";

export interface RuleResult {
  id: RuleId;
  /** The rule, stated positively. */
  rule: string;
  /** The traditional name of breaking it. */
  fallacy: string;
  ok: boolean;
  /** False when the rule does not apply on this profile. */
  applies: boolean;
}

export function checkRules(arg: Argument, shape: Shape, profile: Profile): RuleResult[] {
  const major = arg.premises[shape.majorPremise] as Proposition;
  const minor = arg.premises[shape.minorPremise] as Proposition;
  const c = arg.conclusion;
  const forms: Form[] = [major.form, minor.form];
  const negatives = forms.filter(isNegative).length;
  const result = (id: RuleId, rule: string, fallacy: string, ok: boolean, applies = true): RuleResult => ({
    id,
    rule,
    fallacy,
    ok: applies ? ok : true,
    applies,
  });
  return [
    result(
      "middle",
      "The middle term is distributed at least once.",
      "Undistributed middle",
      distributes(major, shape.middle) || distributes(minor, shape.middle),
    ),
    result(
      "illicit-major",
      "If the major term is distributed in the conclusion, it is distributed in the major premise.",
      "Illicit major",
      !distributes(c, shape.major) || distributes(major, shape.major),
    ),
    result(
      "illicit-minor",
      "If the minor term is distributed in the conclusion, it is distributed in the minor premise.",
      "Illicit minor",
      !distributes(c, shape.minor) || distributes(minor, shape.minor),
    ),
    result("two-negatives", "At most one premise is negative.", "Exclusive premises", negatives < 2),
    result(
      "negative-premise",
      "If a premise is negative, the conclusion is negative.",
      "Affirmative conclusion from a negative premise",
      negatives === 0 || isNegative(c.form),
    ),
    result(
      "negative-conclusion",
      "If the conclusion is negative, a premise is negative.",
      "Negative conclusion from affirmative premises",
      !isNegative(c.form) || negatives > 0,
    ),
    result(
      "existential",
      "A particular conclusion needs a particular premise.",
      "Existential fallacy",
      !isUniversal(major.form) || !isUniversal(minor.form) || isUniversal(c.form),
      profile === "modern",
    ),
  ];
}
