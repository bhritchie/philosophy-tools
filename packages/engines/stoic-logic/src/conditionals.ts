/**
 * The ancient debate about when a conditional is true (Sextus Empiricus,
 * Outlines of Pyrrhonism 2.110–112), modelled on a run of moments.
 */

export interface Moment {
  /** Is the antecedent true at this moment? */
  ante: boolean;
  /** Is the consequent true at this moment? */
  cons: boolean;
}

/** Philo: false only when the antecedent is true and the consequent false. */
export function philo(m: Moment): boolean {
  return !m.ante || m.cons;
}

export interface DiodorusVerdict {
  true: boolean;
  /** Moments where the antecedent is true and the consequent false. */
  failures: number[];
}

/**
 * Diodorus: true when it neither was nor is possible for the antecedent to be
 * true and the consequent false. Diodorus counted as possible what is or will
 * be the case, so over a whole history: true when no moment has a true
 * antecedent and a false consequent.
 */
export function diodorus(history: readonly Moment[]): DiodorusVerdict {
  const failures = history.flatMap((m, i) => (philo(m) ? [] : [i]));
  return { true: failures.length === 0, failures };
}

export type View = "philo" | "diodorus" | "chrysippus" | "emphasis";

export interface ConditionalView {
  id: View;
  name: string;
  test: string;
}

export const VIEWS: readonly ConditionalView[] = [
  {
    id: "philo",
    name: "Philo",
    test: "True unless it has a true antecedent and a false consequent.",
  },
  {
    id: "diodorus",
    name: "Diodorus",
    test: "True if it neither was nor is possible for it to have a true antecedent and a false consequent.",
  },
  {
    id: "chrysippus",
    name: "Chrysippus (connection)",
    test: "True if the contradictory of the consequent conflicts with the antecedent.",
  },
  {
    id: "emphasis",
    name: "Inclusion (emphasis)",
    test: "True if the consequent is contained potentially in the antecedent.",
  },
];

export interface ConditionalExample {
  text: string;
  /** The circumstances assumed. */
  setting: string;
  /** Each view’s verdict; undefined where the source does not say. */
  verdicts: Record<View, boolean | undefined>;
  note: string;
}

/** The examples Sextus uses to set the views apart, with each view’s verdict. */
export const EXAMPLES: readonly ConditionalExample[] = [
  {
    text: "If it is day, I am talking.",
    setting: "Said in daytime, while I am talking.",
    verdicts: { philo: true, diodorus: false, chrysippus: false, emphasis: undefined },
    note: "Philo: true now. Diodorus: false, since later it can be day while I am silent. Chrysippus: false, since my being silent does not conflict with its being day.",
  },
  {
    text: "If there are no partless elements of things, there are partless elements of things.",
    setting: "Diodorus held that there are partless elements, so the antecedent is false and always was.",
    verdicts: { philo: true, diodorus: true, chrysippus: false, emphasis: undefined },
    note: "Its antecedent can never be true, so it can never begin with a truth and end with a falsehood: true for Philo and Diodorus alike.",
  },
  {
    text: "If it is day, it is day.",
    setting: "Any time.",
    verdicts: { philo: true, diodorus: true, chrysippus: true, emphasis: false },
    note: "True on the first three views. On the inclusion view false, as is every “duplicated” conditional, since nothing contains itself.",
  },
];

/** A preset history for the moment model. */
export interface History {
  id: string;
  title: string;
  ante: string;
  cons: string;
  moments: Moment[];
}

export const HISTORIES: readonly History[] = [
  {
    id: "talking",
    title: "If it is day, I am talking",
    ante: "it is day",
    cons: "I am talking",
    moments: [
      { ante: false, cons: false },
      { ante: true, cons: true },
      { ante: true, cons: true },
      { ante: true, cons: false },
      { ante: false, cons: false },
      { ante: false, cons: true },
    ],
  },
  {
    id: "light",
    title: "If it is day, it is light",
    ante: "it is day",
    cons: "it is light",
    moments: [
      { ante: false, cons: false },
      { ante: true, cons: true },
      { ante: true, cons: true },
      { ante: false, cons: true },
      { ante: false, cons: false },
      { ante: false, cons: false },
    ],
  },
  {
    id: "night",
    title: "If it is night, it is dark",
    ante: "it is night",
    cons: "it is dark",
    moments: [
      { ante: true, cons: true },
      { ante: false, cons: false },
      { ante: false, cons: true },
      { ante: true, cons: true },
      { ante: true, cons: true },
      { ante: false, cons: false },
    ],
  },
];
