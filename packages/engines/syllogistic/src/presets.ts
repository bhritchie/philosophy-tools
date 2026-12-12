/** Worked examples for the Example menu. Each note says what it shows. */
export interface Preset {
  id: string;
  title: string;
  text: string;
  note: string;
}

export const presets: readonly Preset[] = [
  {
    id: "barbara",
    title: "Barbara: Greeks are mortal",
    text: "All men are mortal\nAll Greeks are men\n∴ All Greeks are mortal",
    note: "The first mood of the first figure, valid on every reading.",
  },
  {
    id: "darapti",
    title: "Darapti: unicorns",
    text: "All unicorns are horned\nAll unicorns are horses\n∴ Some horses are horned",
    note: "Valid if there are unicorns, but not on the modern reading, where the premises are true because there are none.",
  },
  {
    id: "ferio",
    title: "Ferio: reptiles",
    text: "No reptiles are warm-blooded\nSome pets are reptiles\n∴ Some pets are not warm-blooded",
    note: "A first-figure mood with a particular premise, valid on every reading.",
  },
  {
    id: "bocardo",
    title: "Bocardo: cats",
    text: "Some cats are not black\nAll cats are mammals\n∴ Some mammals are not black",
    note: "A third-figure mood that Aristotle proves through the impossible rather than by conversion.",
  },
  {
    id: "middle",
    title: "Invalid: undistributed middle",
    text: "All dogs are mammals\nAll cats are mammals\n∴ All cats are dogs",
    note: "Both premises leave the middle term undistributed, so nothing links cats to dogs.",
  },
  {
    id: "letters",
    title: "Celarent in Aristotle’s letters",
    text: "Eab\nAbc\n∴ Eac",
    note: "Aristotle writes the predicate first: Eab says a belongs to no b, that is, no b is a.",
  },
];

export const DEFAULT_PRESET = "barbara";

export function preset(id: string): Preset | undefined {
  return presets.find((p) => p.id === id);
}
