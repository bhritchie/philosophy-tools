/** Reading letters and combinations back into words. */
import { type ColumnId, type Letter, entry } from "./alphabet";
import type { Chamber } from "./combinations";

/** The meaning of a letter in one column of the alphabet. */
export function meaning(letter: Letter, column: ColumnId, latin = false): string {
  const m = entry(letter)[column];
  return latin ? m.latin : m.english;
}

/** "a, b and c" */
export function list(words: readonly string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/**
 * A chord of the first figure read both ways, since Llull's principles are
 * convertible: "Goodness is great, and greatness is good."
 */
export function readChord(a: Letter, b: Letter): string {
  const x = entry(a);
  const y = entry(b);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return `${cap(x.absolute.english)} is ${y.adjective}, and ${y.absolute.english} is ${x.adjective}.`;
}

/** The letters of a combination read in one column: "goodness and greatness". */
export function readLetters(letters: readonly Letter[], column: ColumnId): string {
  return list(letters.map((l) => meaning(l, column)));
}

export interface ChamberReading {
  /** Letters before T, read as absolute principles. */
  absolute: string[];
  /** Letters after T, read as relative principles. */
  relative: string[];
}

/** A chamber of the table read in words: letters before T as absolute principles, after T as relative ones. */
export function readChamber(chamber: Chamber<Letter>): ChamberReading {
  return {
    absolute: chamber.before.map((l) => meaning(l, "absolute")),
    relative: chamber.after.map((l) => meaning(l, "relative")),
  };
}

/** One line for a chamber: "goodness and greatness, with contrariety". */
export function describeChamber(chamber: Chamber<Letter>): string {
  const { absolute, relative } = readChamber(chamber);
  if (relative.length === 0) return list(absolute);
  if (absolute.length === 0) return list(relative);
  return `${list(absolute)}, with ${list(relative)}`;
}
