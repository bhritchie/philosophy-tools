/**
 * Notations as parser/printer pairs over the model:
 * - words: "All men are mortal", "Some S are not P", "Not all S are P"
 * - letters, textbook order: "SaP" (subject, form, predicate)
 * - letters, Aristotle's order: "Aab" ("a belongs to every b": form, predicate, subject)
 * An argument is one proposition per line; the conclusion is the line marked
 * with ∴, "So", "Therefore", "Hence", "Thus" or ⊢, or else the last line.
 * "Aab, Abc ⊢ Aac" on one line also works.
 */
import { type Argument, type Form, type Profile, type Proposition, label } from "./model";
import { type Shape, shapeOf } from "./moods";
import { pluralPhrase, termKey, withoutArticle } from "./terms";

/** A proposition with its terms as written, before terms are matched up across lines. */
export interface RawProposition {
  form: Form;
  subject: string;
  predicate: string;
  /** The copula as written, which says the subject's number: "are" plural, "is" singular. Absent for letters. */
  copula?: "are" | "is";
}

export type PropositionResult =
  | { ok: true; proposition: RawProposition }
  | { ok: false; message: string; alternatives?: string[] };

const tidy = (s: string) => s.trim().replace(/\s+/g, " ");

export function parseLetters(text: string): RawProposition | undefined {
  const t = text.trim();
  const aristotle = /^([AEIO])\s*([a-z])\s*([a-z])$/.exec(t);
  if (aristotle && aristotle[2] !== aristotle[3]) {
    return { form: aristotle[1] as Form, predicate: aristotle[2] as string, subject: aristotle[3] as string };
  }
  const textbook = /^([A-Z])\s*([aeio])\s*([A-Z])$/.exec(t);
  if (textbook) {
    return {
      form: (textbook[2] as string).toUpperCase() as Form,
      subject: textbook[1] as string,
      predicate: textbook[3] as string,
    };
  }
  return undefined;
}

/** Split "S copula P" at the last copula, so "All men who are wise are happy" keeps the relative clause. */
function split(rest: string, negated: boolean): { subject: string; predicate: string; copula: "are" | "is" } | undefined {
  const copula = negated ? /\s(?:are|is)\s+not\s|\s(?:aren['’]t|isn['’]t)\s/gi : /\s(?:are|is)\s/gi;
  let last: RegExpExecArray | undefined;
  for (let m = copula.exec(rest); m; m = copula.exec(rest)) last = m;
  if (!last) return undefined;
  const subject = tidy(rest.slice(0, last.index));
  const predicate = tidy(rest.slice(last.index + last[0].length));
  if (!subject || !predicate) return undefined;
  return { subject, predicate, copula: /are/i.test(last[0]) ? "are" : "is" };
}

export function parseWords(text: string): PropositionResult {
  const t = tidy(text);
  let m = /^not\s+(?:all|every|each)\s+(.+)$/i.exec(t);
  if (m) {
    const parts = split(` ${m[1] as string} `, false);
    if (parts) return { ok: true, proposition: { form: "O", ...trimmed(parts) } };
  }
  m = /^(?:all|every|each)\s+(.+)$/i.exec(t);
  if (m) {
    const rest = ` ${m[1] as string} `;
    const neg = split(rest, true);
    if (neg) {
      return {
        ok: false,
        message: `“${t}” is ambiguous. Did you mean that none are, or that not all are?`,
        alternatives: [`No ${neg.subject} are ${neg.predicate}`, `Not all ${neg.subject} are ${neg.predicate}`],
      };
    }
    const parts = split(rest, false);
    if (parts) return { ok: true, proposition: { form: "A", ...trimmed(parts) } };
  }
  m = /^no\s+(.+)$/i.exec(t);
  if (m) {
    const parts = split(` ${m[1] as string} `, false);
    if (parts) return { ok: true, proposition: { form: "E", ...trimmed(parts) } };
  }
  m = /^some\s+(.+)$/i.exec(t);
  if (m) {
    const rest = ` ${m[1] as string} `;
    const neg = split(rest, true);
    if (neg) return { ok: true, proposition: { form: "O", ...trimmed(neg) } };
    const parts = split(rest, false);
    if (parts) return { ok: true, proposition: { form: "I", ...trimmed(parts) } };
  }
  if (/^(?:all|every|each|no|some|not)\b/i.test(t)) {
    return { ok: false, message: `“${t}” needs “are” or “is” between its two terms.` };
  }
  return {
    ok: false,
    message: `“${t}” should start with All, Every, No, Some or Not all, or be letters such as SaP or Aab. Singular propositions such as “Socrates is mortal” come in a later version.`,
  };
}

function trimmed(parts: { subject: string; predicate: string; copula: "are" | "is" }) {
  return { subject: tidy(parts.subject), predicate: tidy(parts.predicate), copula: parts.copula };
}

export function parseProposition(text: string): PropositionResult {
  const letters = parseLetters(text);
  return letters ? { ok: true, proposition: letters } : parseWords(text);
}

export interface LineError {
  /** 1-based line in the input. */
  line: number;
  message: string;
  alternatives?: string[];
}

export type ArgumentResult = { ok: true; argument: Argument } | { ok: false; errors: LineError[] };

const CONCLUSION = /^(?:∴|⊢|\|-|(?:therefore|so|hence|thus)\b,?)\s*/i;

/**
 * Term keys: case and spacing ignored, the head word in the singular, and an
 * article dropped from a predicate ("is a man"). Labels are plural, as standard
 * form prints them: the plural as written where there is one, otherwise the
 * singular made plural if the term was used as a noun (a subject, or after an
 * article), otherwise the word as written ("mortal").
 */
function keyed(raws: RawProposition[]): { props: Proposition[]; labels: Record<string, string> } {
  interface Seen {
    first: string;
    pluralForm?: string;
    singularNoun?: string;
  }
  const seen = new Map<string, Seen>();
  const note = (text: string, role: "subject" | "predicate", copula: RawProposition["copula"]): string => {
    const { phrase, article } = role === "predicate" ? withoutArticle(text) : { phrase: text, article: false };
    const key = termKey(phrase);
    const s = seen.get(key) ?? { first: phrase };
    seen.set(key, s);
    const looksPlural = termKey(phrase) !== phrase.toLowerCase() || /^[a-z]$/i.test(phrase);
    if (role === "subject" && copula === "are") s.pluralForm ??= phrase;
    else if (role === "predicate" && copula === "are" && !article && looksPlural) s.pluralForm ??= phrase;
    else if ((role === "subject" && copula === "is") || article) s.singularNoun ??= phrase;
    return key;
  };
  const props = raws.map((r) => ({
    form: r.form,
    subject: note(r.subject, "subject", r.copula),
    predicate: note(r.predicate, "predicate", r.copula),
  }));
  const labels: Record<string, string> = {};
  for (const [key, s] of seen) {
    labels[key] = s.pluralForm ?? (s.singularNoun ? pluralPhrase(s.singularNoun) : s.first);
  }
  return { props, labels };
}

export function parseArgument(text: string): ArgumentResult {
  const errors: LineError[] = [];
  const lines: { line: number; text: string; conclusion: boolean }[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    let t = raw.replace(/^\s*(?:\d+[.)]|[-*•])\s+/, "").trim();
    if (!t) return;
    const turnstile = /\s*(?:⊢|\|-|∴)\s*/.exec(t);
    if (turnstile && turnstile.index > 0) {
      for (const part of t.slice(0, turnstile.index).split(/\s*[,;]\s*/)) {
        if (part) lines.push({ line, text: part, conclusion: false });
      }
      lines.push({ line, text: t.slice(turnstile.index + turnstile[0].length), conclusion: true });
      return;
    }
    const marker = CONCLUSION.exec(t);
    if (marker) t = t.slice(marker[0].length);
    lines.push({ line, text: t.replace(/[.]+$/, ""), conclusion: marker !== null });
  });
  if (lines.length === 0) return { ok: false, errors: [{ line: 1, message: "Type the premises and conclusion, one per line." }] };
  const marked = lines.filter((l) => l.conclusion);
  if (marked.length > 1) {
    errors.push({ line: (marked[1] as (typeof lines)[number]).line, message: "Only one line can be the conclusion." });
  } else if (marked.length === 1 && lines[lines.length - 1] !== marked[0]) {
    errors.push({ line: (marked[0] as (typeof lines)[number]).line, message: "The conclusion must come last." });
  }
  if (lines.length < 2) errors.push({ line: lines[0]?.line ?? 1, message: "An argument needs at least one premise and a conclusion." });
  const raws: RawProposition[] = [];
  for (const l of lines) {
    const r = parseProposition(l.text);
    if (r.ok) raws.push(r.proposition);
    else errors.push({ line: l.line, message: r.message, ...(r.alternatives ? { alternatives: r.alternatives } : {}) });
  }
  if (errors.length > 0) return { ok: false, errors: errors.sort((a, b) => a.line - b.line) };
  const { props, labels } = keyed(raws);
  const conclusion = props.pop() as Proposition;
  return { ok: true, argument: { premises: props, conclusion, labels } };
}

// ---------- printers ----------

export function printWords(p: Proposition, arg: Argument, profile: Profile): string {
  const s = label(arg, p.subject);
  const q = label(arg, p.predicate);
  switch (p.form) {
    case "A":
      return `All ${s} are ${q}`;
    case "E":
      return `No ${s} are ${q}`;
    case "I":
      return `Some ${s} are ${q}`;
    case "O":
      return profile === "medieval" ? `Not all ${s} are ${q}` : `Some ${s} are not ${q}`;
  }
}

export type LetterStyle = "SaP" | "Aab";

/**
 * A letter for each term. Single-letter labels keep their letter. Otherwise a
 * standard syllogism uses S, M, P (or c, b, a in Aristotle's order, as in his
 * Barbara: Aab, Abc ⊢ Aac), and anything else takes each term's initial.
 */
export function letters(arg: Argument, style: LetterStyle, shape?: Shape): Record<string, string> {
  const keys = Object.keys(arg.labels);
  const cased = (s: string) => (style === "SaP" ? s.toUpperCase() : s.toLowerCase());
  if (keys.every((k) => /^[a-z]$/i.test(label(arg, k)))) {
    return Object.fromEntries(keys.map((k) => [k, cased(label(arg, k))]));
  }
  if (shape) {
    const roles = style === "SaP" ? { S: "S", M: "M", P: "P" } : { S: "c", M: "b", P: "a" };
    return { [shape.minor]: roles.S, [shape.middle]: roles.M, [shape.major]: roles.P };
  }
  const used = new Set<string>();
  const out: Record<string, string> = {};
  for (const k of keys) {
    const word = label(arg, k).replace(/[^a-z]/gi, "");
    const pick =
      [...word].map(cased).find((c) => !used.has(c)) ??
      [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map(cased).find((c) => !used.has(c)) ??
      "?";
    used.add(pick);
    out[k] = pick;
  }
  return out;
}

export function printLetters(p: Proposition, map: Record<string, string>, style: LetterStyle): string {
  const s = map[p.subject] ?? "?";
  const q = map[p.predicate] ?? "?";
  return style === "SaP" ? `${s}${p.form.toLowerCase()}${q}` : `${p.form}${q}${s}`;
}

/** The argument as text the parser reads back: one proposition per line, the conclusion after "∴". */
export function printArgument(arg: Argument, how: { profile: Profile } | { letters: LetterStyle }): string {
  const shape = shapeOf(arg);
  const map = "letters" in how ? letters(arg, how.letters, shape.ok ? shape.shape : undefined) : undefined;
  const one = (p: Proposition) =>
    map && "letters" in how ? printLetters(p, map, how.letters) : printWords(p, arg, "profile" in how ? how.profile : "nonempty");
  return [...arg.premises.map(one), `∴ ${one(arg.conclusion)}`].join("\n");
}
