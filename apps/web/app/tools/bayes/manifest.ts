import type { ToolManifest } from "../types";

export const manifest: ToolManifest = {
  slug: "bayes",
  title: "Bayes’ theorem",
  summary: "How evidence should change a belief, drawn as areas of a square",
  description:
    "Start with a hypothesis and a prior, add evidence with its two likelihoods, and watch the square of possibilities shrink to the posterior, shown again as counts of people, the formula, and odds with the Bayes factor.",
  tier: "free",
  status: "coming-soon",
  savedItemSchemaVersion: 1,
};
