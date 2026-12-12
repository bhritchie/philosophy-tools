/**
 * Matching terms across propositions written in different numbers ("Every man
 * is mortal", "All Greeks are men") and printing them back in the plural, as
 * standard form wants ("All men are mortal").
 *
 * Only the head word of a term changes number: the last word, or the word
 * before a relative clause ("men who are wise"). Rules plus a short list of
 * irregular plurals; no dictionary.
 */

const IRREGULAR: Record<string, string> = {
  man: "men",
  woman: "women",
  person: "people",
  child: "children",
  mouse: "mice",
  louse: "lice",
  goose: "geese",
  foot: "feet",
  tooth: "teeth",
  ox: "oxen",
  wolf: "wolves",
  calf: "calves",
  half: "halves",
  knife: "knives",
  wife: "wives",
  life: "lives",
  leaf: "leaves",
  loaf: "loaves",
  thief: "thieves",
  shelf: "shelves",
  self: "selves",
  elf: "elves",
  phenomenon: "phenomena",
  criterion: "criteria",
  cactus: "cacti",
  fungus: "fungi",
  nucleus: "nuclei",
  radius: "radii",
  stimulus: "stimuli",
  thesis: "theses",
  hypothesis: "hypotheses",
  analysis: "analyses",
  crisis: "crises",
  basis: "bases",
  axis: "axes",
  datum: "data",
  medium: "media",
  bacterium: "bacteria",
  genus: "genera",
  // Same in both numbers.
  sheep: "sheep",
  deer: "deer",
  fish: "fish",
  species: "species",
  series: "series",
  aircraft: "aircraft",
};

const SINGULAR: Record<string, string> = Object.fromEntries(Object.entries(IRREGULAR).map(([s, p]) => [p, s]));

/** The singular of one lower-case word. Words that don't look plural are returned unchanged. */
export function singular(word: string): string {
  const w = word.toLowerCase();
  if (w in SINGULAR) return SINGULAR[w] as string;
  if (w in IRREGULAR) return w;
  if (w.length <= 3 || /(?:ss|us|is)$/.test(w)) return w;
  if (/[^aeiou]ies$/.test(w)) return `${w.slice(0, -3)}y`;
  if (/(?:s|x|z|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s")) return w.slice(0, -1);
  return w;
}

/** The plural of one word, keeping its capitalisation. */
export function plural(word: string): string {
  const w = word.toLowerCase();
  const irregular = IRREGULAR[w];
  const out =
    irregular ??
    (/[^aeiou]y$/.test(w)
      ? `${w.slice(0, -1)}ies`
      : /(?:s|x|z|ch|sh)$/.test(w)
        ? `${w}es`
        : `${w}s`);
  return word[0] && word[0] !== w[0] ? out[0]?.toUpperCase() + out.slice(1) : out;
}

const RELATIVE = /^(?:who|that|which|whom|whose|where)$/i;

/** Index of the head word in a list of words. */
function headIndex(words: string[]): number {
  const rel = words.findIndex((w, i) => i > 0 && RELATIVE.test(w));
  return rel > 0 ? rel - 1 : words.length - 1;
}

/** Change the head word with `f`, and the verbs of a relative clause after it to `is` or `are`. */
function mapHead(phrase: string, f: (w: string) => string, verb: "is" | "are"): string {
  const words = phrase.split(" ");
  const i = headIndex(words);
  const head = words[i] ?? "";
  // Keep punctuation such as a hyphenated prefix: only the final alphabetic run changes.
  const m = /^(.*?)([A-Za-z]+)$/.exec(head);
  if (m) words[i] = `${m[1]}${f(m[2] as string)}`;
  for (let j = i + 1; j < words.length; j++) {
    if (/^(?:is|are)$/i.test(words[j] ?? "")) words[j] = verb;
  }
  return words.join(" ");
}

/** Strip a leading article from a predicate: "a man" is the term "man". */
export function withoutArticle(phrase: string): { phrase: string; article: boolean } {
  const m = /^(?:a|an|the)\s+(.+)$/i.exec(phrase);
  return m ? { phrase: m[1] as string, article: true } : { phrase, article: false };
}

/** The key two spellings of a term share: lower case, head word in the singular. */
export function termKey(phrase: string): string {
  const p = phrase.toLowerCase();
  // Single letters are schematic terms, never plurals.
  if (/^[a-z]$/.test(p)) return p;
  return mapHead(p, singular, "is");
}

/** The phrase with its head word in the plural. Single letters stay as they are. */
export function pluralPhrase(phrase: string): string {
  if (/^[a-z]$/i.test(phrase)) return phrase;
  return mapHead(phrase, plural, "are");
}
