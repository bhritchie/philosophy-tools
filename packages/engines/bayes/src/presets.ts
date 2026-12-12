import type { Scenario } from "./update";

export interface Preset {
  id: string;
  title: string;
  scenario: Scenario;
  /** What the example teaches, in a sentence or two. */
  lesson: string;
  /** Where the numbers come from. */
  source?: { text: string; url: string };
}

export const presets: readonly Preset[] = [
  {
    id: "screening",
    title: "A screening test",
    scenario: {
      hypothesis: "Pat has the disease",
      alternative: "Pat doesn't",
      prior: 0.01,
      evidence: [{ label: "The test is positive", ifH: 0.9, ifNotH: 0.09, observed: true }],
    },
    lesson:
      "A test that catches 90% of cases and wrongly flags 9% of healthy people still leaves a positive result more likely to be a false alarm, because so few people have the disease.",
  },
  {
    id: "test-again",
    title: "Test again",
    scenario: {
      hypothesis: "Pat has the disease",
      alternative: "Pat doesn't",
      prior: 0.01,
      evidence: [
        { label: "The first test is positive", ifH: 0.9, ifNotH: 0.09, observed: true },
        { label: "A second, independent test is positive", ifH: 0.9, ifNotH: 0.09, observed: true },
      ],
    },
    lesson:
      "Yesterday’s posterior is today’s prior. A second positive moves 9% to about 50%, but only if the two tests’ errors are independent.",
  },
  {
    id: "casscells",
    title: "Rare disease (Casscells et al. 1978)",
    scenario: {
      hypothesis: "The patient has the disease",
      alternative: "The patient doesn't",
      prior: 0.001,
      evidence: [{ label: "The test is positive", ifH: 1, ifNotH: 0.05, observed: true }],
    },
    lesson:
      "Physicians were told the disease affects 1 in 1,000 and the test has a 5% false positive rate. The most common answer was 95%; the right one is about 2%. The problem didn’t give the test’s sensitivity, so it is taken as 100% here.",
    source: {
      text: "Casscells, Schoenberger & Graboys (1978), as reported with its 2014 replication",
      url: "https://www.sciencenews.org/blog/context/doctors-flunk-quiz-screening-test-math",
    },
  },
  {
    id: "mammography",
    title: "Mammography (Gigerenzer & Hoffrage 1995)",
    scenario: {
      hypothesis: "She has breast cancer",
      alternative: "She doesn't",
      prior: 0.01,
      evidence: [{ label: "The mammogram is positive", ifH: 0.8, ifNotH: 0.096, observed: true }],
    },
    lesson:
      "Put as probabilities, few people got this right; put as counts of women, about half did. Compare the counts line with the formula.",
    source: {
      text: "Gigerenzer & Hoffrage, Psychological Review 102 (1995)",
      url: "https://pages.ucsd.edu/~scoulson/203/GG_How_1995.pdf",
    },
  },
  {
    id: "cab",
    title: "The cab (Tversky & Kahneman 1982)",
    scenario: {
      hypothesis: "The cab was Blue",
      alternative: "It was Green",
      prior: 0.15,
      evidence: [{ label: "The witness says it was Blue", ifH: 0.8, ifNotH: 0.2, observed: true }],
    },
    lesson:
      "85% of the city’s cabs are Green. A witness who is right 80% of the time says the cab was Blue, yet it is still more likely to have been Green.",
    source: {
      text: "Tversky & Kahneman, “Evidential impact of base rates” (1982)",
      url: "https://www.cut-the-knot.org/Probability/RedBlueTaxicabs.shtml",
    },
  },
  {
    id: "librarian",
    title: "Librarian or farmer?",
    scenario: {
      hypothesis: "Steve is a librarian",
      alternative: "Steve is a farmer",
      prior: 1 / 21,
      evidence: [{ label: "Steve is described as meek and tidy", ifH: 0.4, ifNotH: 0.1, observed: true }],
    },
    lesson:
      "The description fits librarians four times as well, but farmers outnumber librarians twenty to one, so Steve is still probably a farmer.",
    source: {
      text: "Kahneman and Tversky’s “Steve”, with numbers from 3Blue1Brown (2019)",
      url: "https://3blue1brown.com/lessons/bayes-theorem",
    },
  },
  {
    id: "coin",
    title: "Order of evidence: a biased coin",
    scenario: {
      hypothesis: "The coin lands heads 75% of the time",
      alternative: "The coin is fair",
      prior: 0.5,
      evidence: [
        { label: "Heads", ifH: 0.75, ifNotH: 0.5, observed: true },
        { label: "Tails", ifH: 0.25, ifNotH: 0.5, observed: true },
        { label: "Heads", ifH: 0.75, ifNotH: 0.5, observed: true },
      ],
    },
    lesson:
      "Move the tosses up and down: the steps change but the end is always the same. Conditioning doesn’t care about the order in which evidence arrives.",
  },
];

export const DEFAULT_PRESET = "screening";

export function preset(id: string): Preset | undefined {
  return presets.find((p) => p.id === id);
}
