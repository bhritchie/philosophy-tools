/**
 * Bayesian updating on a hypothesis H and its negation, one piece of evidence
 * at a time. Everything is a plain probability in [0, 1].
 */

/** A piece of evidence: how likely it is if H is true, and if H is false. */
export interface Evidence {
  label: string;
  /** P(E | H). */
  ifH: number;
  /** P(E | ¬H). */
  ifNotH: number;
  /** True if E was observed; false if E was observed *not* to happen (then ¬E is conditioned on). */
  observed: boolean;
}

export interface Scenario {
  /** What H says, e.g. "The patient has the disease". */
  hypothesis: string;
  /** What ¬H says, e.g. "The patient doesn't". */
  alternative: string;
  /** P(H) before any evidence. */
  prior: number;
  evidence: Evidence[];
}

/** One update: the square before and after conditioning on what was observed. */
export interface Step {
  /** P(H) before this evidence. */
  prior: number;
  /** P(what was observed | H): P(E|H), or 1 − P(E|H) when E didn't happen. */
  ifH: number;
  /** P(what was observed | ¬H). */
  ifNotH: number;
  /** P(H ∧ observed): the surviving area of the H strip. */
  jointH: number;
  /** P(¬H ∧ observed): the surviving area of the ¬H strip. */
  jointNotH: number;
  /** P(observed): the total surviving area. */
  total: number;
  /** P(H | observed). */
  posterior: number;
  /** P(observed | H) / P(observed | ¬H). Infinity if only H allows it. */
  bayesFactor: number;
  /** P(H) / P(¬H) before; Infinity if P(H) = 1. */
  priorOdds: number;
  /** P(H) / P(¬H) after. */
  posteriorOdds: number;
  /** 10·log10 of the Bayes factor: Turing's decibans. */
  decibans: number;
}

export type StepResult = { ok: true; step: Step } | { ok: false; error: string };

export function isProbability(p: number): boolean {
  return Number.isFinite(p) && p >= 0 && p <= 1;
}

export function odds(p: number): number {
  return p === 1 ? Number.POSITIVE_INFINITY : p / (1 - p);
}

/** Condition a prior on one piece of evidence. */
export function update(prior: number, evidence: Pick<Evidence, "ifH" | "ifNotH" | "observed">): StepResult {
  if (!isProbability(prior)) return { ok: false, error: "The prior must be a probability between 0 and 1." };
  if (!isProbability(evidence.ifH) || !isProbability(evidence.ifNotH)) {
    return { ok: false, error: "Each likelihood must be a probability between 0 and 1." };
  }
  const ifH = evidence.observed ? evidence.ifH : 1 - evidence.ifH;
  const ifNotH = evidence.observed ? evidence.ifNotH : 1 - evidence.ifNotH;
  const jointH = prior * ifH;
  const jointNotH = (1 - prior) * ifNotH;
  const total = jointH + jointNotH;
  if (total === 0) {
    return {
      ok: false,
      error: "This evidence is impossible on every hypothesis that is still open, so there is nothing to condition on.",
    };
  }
  const posterior = jointH / total;
  const bayesFactor =
    ifNotH === 0 ? (ifH === 0 ? Number.NaN : Number.POSITIVE_INFINITY) : ifH / ifNotH;
  return {
    ok: true,
    step: {
      prior,
      ifH,
      ifNotH,
      jointH,
      jointNotH,
      total,
      posterior,
      bayesFactor,
      priorOdds: odds(prior),
      posteriorOdds: odds(posterior),
      decibans: 10 * Math.log10(bayesFactor),
    },
  };
}

export interface Run {
  steps: Step[];
  /** P(H) after all the evidence that could be applied. */
  posterior: number;
  /** Set when a step failed; `steps` holds those before it. */
  error?: { index: number; message: string };
}

/** Apply the evidence in order: each posterior is the next prior. */
export function run(scenario: Pick<Scenario, "prior" | "evidence">): Run {
  const steps: Step[] = [];
  let current = scenario.prior;
  for (const [index, e] of scenario.evidence.entries()) {
    const result = update(current, e);
    if (!result.ok) return { steps, posterior: current, error: { index, message: result.error } };
    steps.push(result.step);
    current = result.step.posterior;
  }
  return { steps, posterior: current };
}

/**
 * Bayes' theorem for any number of rival hypotheses: priors and likelihoods
 * in the same order. Undefined if the evidence is impossible on all of them.
 */
export function updateMany(priors: readonly number[], likelihoods: readonly number[]): number[] | undefined {
  if (priors.length !== likelihoods.length) throw new Error("Need one likelihood per hypothesis.");
  const joints = priors.map((p, i) => p * (likelihoods[i] as number));
  const total = joints.reduce((a, b) => a + b, 0);
  if (total === 0) return undefined;
  return joints.map((j) => j / total);
}
