/**
 * Journal profiles written by Claude from what a journal has actually
 * published (OpenAlex titles and abstracts). Pure: the prompt, the output
 * schema and the check on the reply. The script makes the API call.
 */
import { AREAS, type AreaId, TOPICS } from "@philosophy-tools/engine-submission-tracker";
import type { TopicCount } from "./openalex";

export const AREA_IDS: readonly AreaId[] = AREAS.map((a) => a.id);
export const TOPIC_IDS: readonly string[] = TOPICS.map((t) => t.id);

export interface AreaShare {
  area: AreaId;
  /** Rough share of the journal's articles in this area, 0 to 1. */
  share: number;
}

/** What Claude says about one journal. */
export interface EvidenceProfile {
  /** general: publishes across philosophy; area: one or a few areas; specialist: one figure, period or subfield. */
  kind: "general" | "area" | "specialist";
  /** Areas with a meaningful share of articles, largest first. */
  areas: AreaShare[];
  /** Topic ids (the engine's topics.ts) the journal clearly publishes on. */
  topics: string[];
  /** Philosophers who recur as subjects. */
  figures: string[];
  /** Periods or traditions it covers, in plain words. */
  periods: string[];
  /** Two sentences at most, in our own words. */
  scope: string;
  confidence: "high" | "medium" | "low";
}

/** JSON schema for structured output: the reply must match it. */
export const PROFILE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "areas", "topics", "figures", "periods", "scope", "confidence"],
  properties: {
    kind: { type: "string", enum: ["general", "area", "specialist"] },
    areas: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["area", "share"],
        properties: { area: { type: "string", enum: [...AREA_IDS] }, share: { type: "number" } },
      },
    },
    topics: { type: "array", items: { type: "string", enum: [...TOPIC_IDS] } },
    figures: { type: "array", items: { type: "string" } },
    periods: { type: "array", items: { type: "string" } },
    scope: { type: "string" },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
  },
} as const;

export const SYSTEM_PROMPT = `You profile philosophy journals for a tool that suggests where a philosopher should submit a paper. You are given what one journal actually published over a recent period: article titles, some abstracts, and OpenAlex's automatic topic labels (coarse and often wrong for philosophy; use them only as a weak hint).

Judge from the titles and abstracts, not from what you already believe about the journal. If the evidence is thin (few articles, unclear titles), say so with a lower confidence rather than filling gaps from memory.

- kind: "general" if it publishes across most areas of philosophy; "area" if it centres on one or a few areas; "specialist" if nearly everything concerns one figure, period, or narrow subfield.
- areas: the areas that account for at least about 5% of articles, each with a rough share of all articles (shares are estimates; they need not sum to exactly 1, and may sum to less when much falls outside these areas). Largest first.
- topics: only topic ids from the list that clearly recur.
- figures: historical philosophers who recur as the subject of articles (at most 10), most frequent first. Leave empty for journals without a historical focus.
- periods: periods or traditions covered, in plain words (for example "ancient Greek", "early modern", "20th-century analytic"). Empty if not a history journal.
- scope: at most two sentences, in your own words, about what the journal publishes.`;

/** The material for one journal, as one user message. */
export function profilePrompt(input: {
  name: string;
  from: string;
  to: string;
  articles: number;
  topics: readonly TopicCount[];
  titles: readonly string[];
  abstracts: readonly string[];
}): string {
  const areas = AREAS.map((a) => `${a.id} (${a.label})`).join(", ");
  const topics = TOPICS.map((t) => `${t.id} (${t.label})`).join(", ");
  const oa = input.topics
    .slice(0, 20)
    .map((t) => `- ${t.topic} [${t.subfield}]: ${t.count}`)
    .join("\n");
  return [
    `Journal: ${input.name}`,
    `Articles from ${input.from} to ${input.to}: ${input.articles}`,
    "",
    `Area ids: ${areas}`,
    `Topic ids: ${topics}`,
    "",
    "OpenAlex primary topics (count):",
    oa || "(none)",
    "",
    `Titles (${input.titles.length}, newest first):`,
    ...input.titles.map((t) => `- ${t}`),
    "",
    `Abstracts (a sample of ${input.abstracts.length}):`,
    ...input.abstracts.map((a, i) => `[${i + 1}] ${a}`),
  ].join("\n");
}

export class ProfileError extends Error {}

/** Checks a reply against what we accept, and tidies it: shares clamped to 0–1, areas largest first, no repeats. */
export function checkProfile(raw: unknown): EvidenceProfile {
  const o = raw as Partial<EvidenceProfile> | null;
  if (!o || typeof o !== "object") throw new ProfileError("Not an object.");
  if (o.kind !== "general" && o.kind !== "area" && o.kind !== "specialist") throw new ProfileError("Bad kind.");
  if (o.confidence !== "high" && o.confidence !== "medium" && o.confidence !== "low") {
    throw new ProfileError("Bad confidence.");
  }
  if (!Array.isArray(o.areas) || !Array.isArray(o.topics) || !Array.isArray(o.figures) || !Array.isArray(o.periods)) {
    throw new ProfileError("Missing lists.");
  }
  if (typeof o.scope !== "string" || !o.scope.trim()) throw new ProfileError("Missing scope.");
  const areas = new Map<AreaId, number>();
  for (const a of o.areas) {
    if (!AREA_IDS.includes(a?.area) || typeof a.share !== "number" || Number.isNaN(a.share)) {
      throw new ProfileError(`Bad area: ${JSON.stringify(a)}`);
    }
    areas.set(a.area, Math.max(areas.get(a.area) ?? 0, Math.min(1, Math.max(0, a.share))));
  }
  for (const t of o.topics) if (!TOPIC_IDS.includes(t)) throw new ProfileError(`Unknown topic: ${t}`);
  const strings = (xs: unknown[]) => [...new Set(xs.filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter(Boolean))];
  return {
    kind: o.kind,
    areas: [...areas.entries()].map(([area, share]) => ({ area, share })).sort((a, b) => b.share - a.share),
    topics: [...new Set(o.topics)],
    figures: strings(o.figures).slice(0, 10),
    periods: strings(o.periods),
    scope: o.scope.trim(),
    confidence: o.confidence,
  };
}
