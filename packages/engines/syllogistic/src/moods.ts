/**
 * Figures, moods and their medieval names.
 *
 * Roles: the minor term S is the conclusion's subject, the major term P its
 * predicate, and the middle term M appears in both premises but not the
 * conclusion. The major premise contains P, the minor premise S. Figures, by
 * where M stands (major premise; minor premise):
 *   1: M–P; S–M    2: P–M; S–M    3: M–P; M–S    4: P–M; M–S
 * A mood is the forms of the major premise, minor premise and conclusion, in
 * that order (Barbara = AAA in figure 1).
 */
import { type Argument, type Form, type Proposition, FORMS } from "./model";

export type Figure = 1 | 2 | 3 | 4;

export interface Shape {
  figure: Figure;
  /** Three letters: major premise, minor premise, conclusion. */
  mood: string;
  minor: string;
  major: string;
  middle: string;
  /** Index in arg.premises of the major and minor premise. */
  majorPremise: number;
  minorPremise: number;
}

export interface MoodInfo {
  name: string;
  mood: string;
  figure: Figure;
  /** Subaltern ("weakened") moods: a particular conclusion where a universal one follows. */
  subaltern: boolean;
}

/** The 24 traditional moods: Aristotle's 14, the five of the fourth figure, and five subaltern moods. */
export const MOODS: readonly MoodInfo[] = [
  ["Barbara", "AAA", 1],
  ["Celarent", "EAE", 1],
  ["Darii", "AII", 1],
  ["Ferio", "EIO", 1],
  ["Barbari", "AAI", 1, true],
  ["Celaront", "EAO", 1, true],
  ["Cesare", "EAE", 2],
  ["Camestres", "AEE", 2],
  ["Festino", "EIO", 2],
  ["Baroco", "AOO", 2],
  ["Cesaro", "EAO", 2, true],
  ["Camestrop", "AEO", 2, true],
  ["Darapti", "AAI", 3],
  ["Disamis", "IAI", 3],
  ["Datisi", "AII", 3],
  ["Felapton", "EAO", 3],
  ["Bocardo", "OAO", 3],
  ["Ferison", "EIO", 3],
  ["Bramantip", "AAI", 4],
  ["Camenes", "AEE", 4],
  ["Dimaris", "IAI", 4],
  ["Fesapo", "EAO", 4],
  ["Fresison", "EIO", 4],
  ["Camenop", "AEO", 4, true],
].map(([name, mood, figure, subaltern]) => ({
  name: name as string,
  mood: mood as string,
  figure: figure as Figure,
  subaltern: subaltern === true,
}));

/** Other names found in textbooks, accepted as input only. */
const ALIASES: Record<string, string> = {
  bamalip: "Bramantip",
  calemes: "Camenes",
  calemos: "Camenop",
  dimatis: "Dimaris",
};

export function nameOf(mood: string, figure: Figure): string | undefined {
  return MOODS.find((m) => m.mood === mood && m.figure === figure)?.name;
}

/**
 * Look a mood up by name ("Ferio", "bamalip") or by letters and figure
 * ("EIO-1", "EIO1", "eio 1").
 */
export function findMood(text: string): { mood: string; figure: Figure } | undefined {
  const t = text.trim().toLowerCase();
  const byName = MOODS.find((m) => m.name.toLowerCase() === (ALIASES[t]?.toLowerCase() ?? t));
  if (byName) return { mood: byName.mood, figure: byName.figure };
  const m = /^([aeio]{3})\s*[-–]?\s*([1-4])$/.exec(t);
  if (!m) return undefined;
  return { mood: (m[1] as string).toUpperCase(), figure: Number(m[2]) as Figure };
}

export type ShapeResult = { ok: true; shape: Shape } | { ok: false; reason: string };

/** Work out the terms' roles, the figure and the mood, or say why this isn't a standard syllogism. */
export function shapeOf(arg: Argument): ShapeResult {
  if (arg.premises.length !== 2) {
    return { ok: false, reason: `A syllogism has two premises; this argument has ${arg.premises.length}.` };
  }
  const all = [...arg.premises, arg.conclusion];
  if (all.some((p) => p.subject === p.predicate)) {
    return { ok: false, reason: "A proposition has the same term as its subject and predicate." };
  }
  const { subject: minor, predicate: major } = arg.conclusion;
  const terms = new Set(all.flatMap((p) => [p.subject, p.predicate]));
  if (terms.size !== 3) {
    return { ok: false, reason: `A syllogism has exactly three terms; this argument has ${terms.size}.` };
  }
  const has = (p: Proposition, t: string) => p.subject === t || p.predicate === t;
  const [p0, p1] = arg.premises as [Proposition, Proposition];
  const majorPremise = has(p0, major) && !has(p0, minor) ? 0 : has(p1, major) && !has(p1, minor) ? 1 : -1;
  const minorPremise = 1 - majorPremise;
  const minorProp = arg.premises[minorPremise];
  if (majorPremise < 0 || !minorProp || !has(minorProp, minor) || has(minorProp, major)) {
    return {
      ok: false,
      reason: "Each premise must join the middle term to one of the conclusion’s terms.",
    };
  }
  const majorProp = arg.premises[majorPremise] as Proposition;
  const middle = majorProp.subject === major ? majorProp.predicate : majorProp.subject;
  const mFirstInMajor = majorProp.subject === middle;
  const mFirstInMinor = minorProp.subject === middle;
  const figure: Figure = mFirstInMajor ? (mFirstInMinor ? 3 : 1) : mFirstInMinor ? 4 : 2;
  return {
    ok: true,
    shape: {
      figure,
      mood: majorProp.form + minorProp.form + arg.conclusion.form,
      minor,
      major,
      middle,
      majorPremise,
      minorPremise,
    },
  };
}

export interface RoleLabels {
  S: string;
  M: string;
  P: string;
}

export const LETTER_LABELS: RoleLabels = { S: "S", M: "M", P: "P" };

/** Build the standard-form argument for a mood and figure: major premise, minor premise, conclusion. */
export function fromMood(mood: string, figure: Figure, labels: RoleLabels = LETTER_LABELS): Argument {
  const forms = mood.toUpperCase().split("") as Form[];
  if (forms.length !== 3 || !forms.every((f) => FORMS.includes(f))) throw new Error(`Not a mood: ${mood}`);
  const keys = { S: "S", M: "M", P: "P" };
  const [a, b, c] = forms as [Form, Form, Form];
  const major: Proposition =
    figure === 1 || figure === 3 ? { form: a, subject: keys.M, predicate: keys.P } : { form: a, subject: keys.P, predicate: keys.M };
  const minor: Proposition =
    figure === 1 || figure === 2 ? { form: b, subject: keys.S, predicate: keys.M } : { form: b, subject: keys.M, predicate: keys.S };
  return {
    premises: [major, minor],
    conclusion: { form: c, subject: keys.S, predicate: keys.P },
    labels: { S: labels.S, M: labels.M, P: labels.P },
  };
}

/** Every one of the 256 mood-figure combinations, for exhaustive checks. */
export function allCombinations(): { mood: string; figure: Figure }[] {
  const out: { mood: string; figure: Figure }[] = [];
  for (const figure of [1, 2, 3, 4] as Figure[]) {
    for (const a of FORMS) for (const b of FORMS) for (const c of FORMS) out.push({ mood: a + b + c, figure });
  }
  return out;
}

/** The same argument with the major premise first, as syllogisms are traditionally written. */
export function standardOrder(arg: Argument, shape: Shape): Argument {
  return {
    ...arg,
    premises: [arg.premises[shape.majorPremise] as Proposition, arg.premises[shape.minorPremise] as Proposition],
  };
}
