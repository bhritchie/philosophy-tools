import { type Evidence, type Scenario, isProbability } from "./update";

export const MAX_EVIDENCE = 12;
export const MAX_LABEL = 200;

function text(x: unknown): string | undefined {
  return typeof x === "string" && x.length <= MAX_LABEL ? x : undefined;
}

/**
 * Check a scenario from outside (a share link). Returns a clean copy, or
 * undefined if anything is missing, out of range or too long.
 */
export function validateScenario(data: unknown): Scenario | undefined {
  if (typeof data !== "object" || data === null) return undefined;
  const d = data as Record<string, unknown>;
  const hypothesis = text(d.hypothesis);
  const alternative = text(d.alternative);
  const prior = d.prior;
  if (hypothesis === undefined || alternative === undefined) return undefined;
  if (typeof prior !== "number" || !isProbability(prior)) return undefined;
  if (!Array.isArray(d.evidence) || d.evidence.length > MAX_EVIDENCE) return undefined;
  const evidence: Evidence[] = [];
  for (const item of d.evidence as unknown[]) {
    if (typeof item !== "object" || item === null) return undefined;
    const e = item as Record<string, unknown>;
    const label = text(e.label);
    if (label === undefined) return undefined;
    if (typeof e.ifH !== "number" || !isProbability(e.ifH)) return undefined;
    if (typeof e.ifNotH !== "number" || !isProbability(e.ifNotH)) return undefined;
    if (typeof e.observed !== "boolean") return undefined;
    evidence.push({ label, ifH: e.ifH, ifNotH: e.ifNotH, observed: e.observed });
  }
  return { hypothesis, alternative, prior, evidence };
}
