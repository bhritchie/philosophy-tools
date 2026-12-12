/** The whole pipeline: modern text in, diagram and readings out. */
import { describeJudgement } from "./describe";
import { type Diagram, layout } from "./layout";
import type { Judgement, Modern, Reading } from "./model";
import { type ParseError, parseModern } from "./modern";
import { type Lowered, lower, raiseLiteral, raiseTidy } from "./translate";

export type Rendered =
  | {
      ok: true;
      modern: Modern;
      judgement: Judgement;
      rewrites: Lowered["rewrites"];
      diagram: Diagram;
      literal: Reading;
      tidy: Reading;
      description: string;
    }
  | { ok: false; error: ParseError };

export function render(input: string, asserted = true): Rendered {
  const parsed = parseModern(input);
  if (!parsed.ok) return parsed;
  const { judgement, rewrites } = lower(parsed.formula, asserted);
  return {
    ok: true,
    modern: parsed.formula,
    judgement,
    rewrites,
    diagram: layout(judgement),
    literal: raiseLiteral(judgement.content),
    tidy: raiseTidy(judgement.content),
    description: describeJudgement(judgement),
  };
}
