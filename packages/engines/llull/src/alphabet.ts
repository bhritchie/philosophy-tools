/**
 * The alphabet of Llull's Ars brevis (1308): nine letters, each with one
 * meaning in each of six columns.
 *
 * English follows the table in Priani, "Ramon Llull", Stanford Encyclopedia of
 * Philosophy (revised 2025). The Latin forms are the usual ones in the
 * secondary literature and still need checking against the critical edition
 * (ROL XII, CCCM 38).
 */

export const LETTERS = ["B", "C", "D", "E", "F", "G", "H", "I", "K"] as const;
export type Letter = (typeof LETTERS)[number];

export type ColumnId = "absolute" | "relative" | "question" | "subject" | "virtue" | "vice";

export interface Column {
  id: ColumnId;
  /** The column's name in English. */
  name: string;
  latin: string;
}

/** Llull's six "meanings" of the alphabet, in his order. */
export const COLUMNS: readonly Column[] = [
  { id: "absolute", name: "Absolute principles", latin: "principia absoluta" },
  { id: "relative", name: "Relative principles", latin: "principia relativa" },
  { id: "question", name: "Questions", latin: "quaestiones" },
  { id: "subject", name: "Subjects", latin: "subiecta" },
  { id: "virtue", name: "Virtues", latin: "virtutes" },
  { id: "vice", name: "Vices", latin: "vitia" },
];

export interface Meaning {
  english: string;
  latin: string;
}

export type Entry = Record<ColumnId, Meaning> & {
  letter: Letter;
  /** The absolute principle as a predicate, for reading the first figure ("goodness is great"). */
  adjective: string;
};

function m(english: string, latin: string): Meaning {
  return { english, latin };
}

export const ALPHABET: readonly Entry[] = [
  {
    letter: "B",
    adjective: "good",
    absolute: m("goodness", "bonitas"),
    relative: m("difference", "differentia"),
    question: m("whether?", "utrum?"),
    subject: m("God", "Deus"),
    virtue: m("justice", "iustitia"),
    vice: m("avarice", "avaritia"),
  },
  {
    letter: "C",
    adjective: "great",
    absolute: m("greatness", "magnitudo"),
    relative: m("concordance", "concordantia"),
    question: m("what?", "quid?"),
    subject: m("angels", "angelus"),
    virtue: m("prudence", "prudentia"),
    vice: m("gluttony", "gula"),
  },
  {
    letter: "D",
    adjective: "lasting",
    absolute: m("duration", "duratio"),
    relative: m("contrariety", "contrarietas"),
    question: m("of what?", "de quo?"),
    subject: m("heaven", "caelum"),
    virtue: m("fortitude", "fortitudo"),
    vice: m("lust", "luxuria"),
  },
  {
    letter: "E",
    adjective: "powerful",
    absolute: m("power", "potestas"),
    relative: m("beginning", "principium"),
    question: m("why?", "quare?"),
    subject: m("man", "homo"),
    virtue: m("temperance", "temperantia"),
    vice: m("conceit", "superbia"),
  },
  {
    letter: "F",
    adjective: "wise",
    absolute: m("wisdom", "sapientia"),
    relative: m("middle", "medium"),
    question: m("how much?", "quantum?"),
    subject: m("imagination", "imaginativa"),
    virtue: m("faith", "fides"),
    vice: m("sloth", "acidia"),
  },
  {
    letter: "G",
    adjective: "willing",
    absolute: m("will", "voluntas"),
    relative: m("end", "finis"),
    question: m("what quality?", "quale?"),
    subject: m("senses", "sensitiva"),
    virtue: m("hope", "spes"),
    vice: m("envy", "invidia"),
  },
  {
    letter: "H",
    adjective: "virtuous",
    absolute: m("virtue", "virtus"),
    relative: m("majority", "maioritas"),
    question: m("when?", "quando?"),
    subject: m("vegetation", "vegetativa"),
    virtue: m("charity", "caritas"),
    vice: m("wrath", "ira"),
  },
  {
    letter: "I",
    adjective: "true",
    absolute: m("truth", "veritas"),
    relative: m("equality", "aequalitas"),
    question: m("where?", "ubi?"),
    subject: m("elements", "elementativa"),
    virtue: m("patience", "patientia"),
    vice: m("lies", "mendacium"),
  },
  {
    letter: "K",
    adjective: "glorious",
    absolute: m("glory", "gloria"),
    relative: m("minority", "minoritas"),
    question: m("how? and with what?", "quomodo? et cum quo?"),
    subject: m("instruments", "instrumentativa"),
    virtue: m("compassion", "pietas"),
    vice: m("inconstancy", "inconstantia"),
  },
];

export function entry(letter: Letter): Entry {
  return ALPHABET[LETTERS.indexOf(letter)] as Entry;
}

export function isLetter(text: string): text is Letter {
  return (LETTERS as readonly string[]).includes(text);
}

/** The three triangles of the second figure (T), each a group of relative principles. */
export const TRIANGLES: readonly { name: string; letters: readonly [Letter, Letter, Letter] }[] = [
  { name: "Difference, concordance, contrariety", letters: ["B", "C", "D"] },
  { name: "Beginning, middle, end", letters: ["E", "F", "G"] },
  { name: "Majority, equality, minority", letters: ["H", "I", "K"] },
];
