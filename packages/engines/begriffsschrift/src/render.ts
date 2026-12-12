/** The whole pipeline: modern text in, diagram and readings out. */
import { describeJudgement } from "./describe";
import { type Diagram, STYLES, layout } from "./layout";
import type { Judgement, Modern, Profile, Reading } from "./model";
import { type ParseError, parseModern } from "./modern";
import { type Lowered, NotationError, lower, raiseLiteral, raiseTidy } from "./translate";

export type Rendered =
  | {
      ok: true;
      profile: Profile;
      modern: Modern;
      judgement: Judgement;
      rewrites: Lowered["rewrites"];
      diagram: Diagram;
      literal: Reading;
      tidy: Reading;
      description: string;
    }
  | { ok: false; error: ParseError };

export function render(input: string, asserted = true, profile: Profile = "1879"): Rendered {
  const parsed = parseModern(input);
  if (!parsed.ok) return parsed;
  let lowered: Lowered;
  try {
    lowered = lower(parsed.formula, asserted, profile);
  } catch (e) {
    if (e instanceof NotationError) return { ok: false, error: { message: e.message, column: e.column } };
    throw e;
  }
  const { judgement, rewrites } = lowered;
  return {
    ok: true,
    profile,
    modern: parsed.formula,
    judgement,
    rewrites,
    diagram: layout(judgement, STYLES[profile]),
    literal: raiseLiteral(judgement.content),
    tidy: raiseTidy(judgement.content),
    description: describeJudgement(judgement),
  };
}
