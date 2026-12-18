import type { AreaId, Paper } from "./model";
import { foldText } from "./search";

/**
 * Figures, periods and subfields that a paper's title and notes can signal.
 * Journals list the topics they publish on (profiles.ts); a topic's area
 * lets a paper reach journals in an area its author didn't tick, and is
 * offered as an area hint.
 *
 * Terms are matched as whole words in the folded text ("Hume's" folds to
 * "hume s"). A trailing "*" matches any word that starts with the term
 * ("kantian*" matches "kantianism"). Surnames that are common words or
 * shared by well-known contemporaries are listed only as full names.
 */
export interface Topic {
  id: string;
  label: string;
  /**
   * A period or figure can bring in a whole area and is offered as an area
   * hint; a subfield only brings in the journals tagged with it.
   */
  kind: "period" | "subfield";
  area?: AreaId;
  terms: readonly string[];
}

export const TOPICS: readonly Topic[] = [
  // Periods and traditions
  {
    id: "ancient",
    label: "ancient philosophy", kind: "period",
    area: "ancient",
    terms: [
      "ancient", "plato*", "socrat*", "aristotle*", "aristotelian*", "presocratic*", "pre socratic*", "stoic*",
      "epicur*", "pyrrho*", "plotinus", "neoplaton*", "hellenistic", "parmenides", "heraclitus", "sextus empiricus",
      "lucretius", "seneca", "cicero", "zeno", "democritus", "protagoras", "proclus", "porphyry",
    ],
  },
  {
    id: "medieval",
    label: "medieval philosophy", kind: "period",
    area: "history",
    terms: [
      "medieval", "mediaeval", "scholastic*", "aquinas", "thomist*", "anselm", "ockham", "scotus", "abelard",
      "avicenna", "averroes", "maimonides", "boethius", "buridan", "augustine*", "bonaventure", "al farabi",
      "al ghazali", "suarez",
    ],
  },
  {
    id: "early-modern",
    label: "early modern philosophy", kind: "period",
    area: "history",
    terms: [
      "early modern", "seventeenth century", "eighteenth century", "17th century", "18th century", "descartes",
      "cartesian*", "spinoza*", "leibniz*", "locke*", "hobbes*", "berkeley*", "hume*", "malebranche", "reid",
      "hutcheson", "shaftesbury", "cudworth", "anne conway", "margaret cavendish", "elisabeth of bohemia",
      "mary astell", "rousseau*", "christian wolff", "newton*", "bayle", "gassendi", "arnauld", "pascal",
      "kant*", "enlightenment",
    ],
  },
  {
    id: "kant",
    label: "Kant", kind: "period",
    area: "history",
    terms: ["kant*", "critique of pure reason", "critique of judgment", "groundwork of the metaphysics"],
  },
  { id: "hume", label: "Hume", kind: "period", area: "history", terms: ["hume*"] },
  { id: "leibniz", label: "Leibniz", kind: "period", area: "history", terms: ["leibniz*", "monadolog*"] },
  { id: "locke", label: "Locke", kind: "period", area: "history", terms: ["locke*"] },
  {
    id: "scottish",
    label: "Scottish philosophy", kind: "period",
    area: "history",
    terms: [
      "scottish", "hume*", "reid", "hutcheson", "adam smith", "dugald stewart", "adam ferguson", "kames",
      "common sense philosophy",
    ],
  },
  {
    id: "german-idealism",
    label: "Hegel and German idealism", kind: "period",
    area: "history",
    terms: ["hegel*", "german idealism", "fichte*", "schelling*", "phenomenology of spirit"],
  },
  { id: "nietzsche", label: "Nietzsche", kind: "period", area: "history", terms: ["nietzsche*", "genealogy of morals"] },
  {
    id: "analytic-history",
    label: "history of analytic philosophy", kind: "period",
    area: "history",
    terms: [
      "frege*", "bertrand russell", "russell s", "russellian", "g e moore", "moore s", "wittgenstein*",
      "carnap*", "ryle", "j l austin", "austin s", "strawson*", "anscombe*", "geach*", "philippa foot",
      "iris murdoch", "helen knight", "mary midgley", "susan stebbing", "stebbing", "vienna circle",
      "logical positivis*", "logical empiricis*", "ordinary language philosophy", "schlick", "neurath",
      "reichenbach", "tarski*", "c i lewis", "wilfrid sellars", "a j ayer", "frank ramsey", "f p ramsey",
      "margaret macdonald", "dorothy emmet", "early analytic", "analytic philosophy", "oxford philosophy",
      "principia mathematica", "tractatus",
    ],
  },
  { id: "russell", label: "Russell", kind: "period", area: "history", terms: ["bertrand russell", "russell s", "russellian"] },
  {
    id: "history-of-ideas",
    label: "intellectual history", kind: "period",
    area: "history",
    terms: ["intellectual history", "history of ideas", "renaissance", "reception of", "enlightenment"],
  },
  {
    id: "history-of-logic",
    label: "history of logic", kind: "period",
    area: "logic",
    terms: ["history of logic", "syllogis*", "term logic", "boole*", "medieval logic", "frege*", "peirce*"],
  },
  {
    id: "history-of-science",
    label: "history of science", kind: "period",
    area: "science",
    terms: ["history of science", "scientific revolution", "newton*", "galileo", "darwin*"],
  },
  {
    id: "phenomenology",
    label: "phenomenology", kind: "period",
    area: "continental",
    terms: [
      "phenomenolog*", "husserl*", "heidegger*", "merleau ponty", "sartre*", "levinas", "beauvoir", "dasein",
      "lifeworld",
    ],
  },
  { id: "husserl", label: "Husserl", kind: "period", area: "continental", terms: ["husserl*"] },
  {
    id: "continental",
    label: "continental philosophy", kind: "period",
    area: "continental",
    terms: [
      "continental", "derrida*", "foucault*", "deleuze*", "adorno", "habermas*", "critical theory", "frankfurt school",
      "existentialis*", "hermeneutic*", "gadamer", "arendt*", "kierkegaard*", "poststructural*", "psychoanaly*",
    ],
  },

  // Subfields: these only point to journals tagged with them, never to a whole area.
  {
    id: "medical",
    label: "medical ethics",
    kind: "subfield",
    area: "applied",
    terms: [
      "medical", "medicine", "clinical", "clinician*", "patient*", "bioethic*", "euthanasia", "assisted dying",
      "informed consent", "end of life", "organ donation", "public health", "pandemic*", "abortion",
    ],
  },
  {
    id: "technology",
    label: "technology",
    kind: "subfield",
    area: "applied",
    terms: [
      "technolog*", "artificial intelligence", "ai", "algorithm*", "machine learning", "robot*", "social media",
      "large language model*", "llm*", "online", "internet",
    ],
  },
  { id: "neuro", label: "neuroscience", kind: "subfield", area: "mind", terms: ["neuro*"] },
  {
    id: "economics",
    label: "economics",
    kind: "subfield",
    area: "political",
    terms: ["econom*", "markets", "rational choice", "game theor*", "decision theor*", "social choice"],
  },
  { id: "education", label: "education", kind: "subfield", area: "aesthetics", terms: ["education*", "pedagog*"] },
  {
    id: "utilitarianism",
    label: "utilitarianism",
    kind: "subfield",
    area: "ethics",
    terms: ["utilitarian*", "consequentialis*", "bentham*", "j s mill", "sidgwick*"],
  },
  {
    id: "feminist",
    label: "feminist philosophy",
    kind: "subfield",
    area: "feminist",
    terms: ["feminis*", "gender*", "sexism", "misogyn*", "patriarch*"],
  },
  {
    id: "skepticism",
    label: "skepticism",
    kind: "subfield",
    area: "epistemology",
    terms: ["skeptic*", "sceptic*", "pyrrho*"],
  },
  {
    id: "social-epistemology",
    label: "social epistemology",
    kind: "subfield",
    area: "epistemology",
    terms: ["testimony", "disagreement", "misinformation", "expertise", "trust in", "conspiracy theor*"],
  },
  {
    id: "consciousness",
    label: "consciousness",
    kind: "subfield",
    area: "mind",
    terms: ["consciousness", "phenomenal", "qualia", "meditation"],
  },
  {
    id: "religion-science",
    label: "religion and science",
    kind: "subfield",
    area: "religion",
    terms: ["religion and science", "science and religion", "evolution and"],
  },
  {
    id: "analytic-theology",
    label: "analytic theology",
    kind: "subfield",
    area: "religion",
    terms: ["theolog*", "trinity", "incarnation", "atonement", "christian*", "divine"],
  },
  {
    id: "theism",
    label: "God and the problem of evil",
    kind: "subfield",
    area: "religion",
    terms: [
      "god", "gods", "theism", "theist*", "atheis*", "problem of evil", "theodic*", "omnipoten*", "omniscien*",
      "divine hiddenness", "existence of god", "cosmological argument", "ontological argument", "fine tuning",
      "religious belief*", "religious experience*",
    ],
  },
  {
    id: "metaethics",
    label: "metaethics",
    kind: "subfield",
    area: "ethics",
    terms: [
      "metaethic*", "moral realis*", "moral anti realis*", "expressivis*", "error theor*", "quasi realis*",
      "moral facts", "normativity", "attributive", "good simpliciter", "goodness",
    ],
  },
];

const BY_ID = new Map(TOPICS.map((t) => [t.id, t]));

export function findTopic(id: string): Topic | undefined {
  return BY_ID.get(id);
}

interface CompiledTerm {
  words: string[];
  prefix: boolean;
}

function compile(term: string): CompiledTerm {
  const prefix = term.endsWith("*");
  return { words: foldText(prefix ? term.slice(0, -1) : term).split(" "), prefix };
}

const COMPILED = new Map(TOPICS.map((t) => [t.id, t.terms.map(compile)]));

function termAt(words: readonly string[], i: number, term: CompiledTerm): boolean {
  const n = term.words.length;
  if (i + n > words.length) return false;
  for (let k = 0; k < n; k++) {
    const w = words[i + k]!;
    const t = term.words[k]!;
    const last = k === n - 1;
    if (last && term.prefix ? !w.startsWith(t) : w !== t) return false;
  }
  return true;
}

export interface TopicMatch {
  topic: Topic;
  /** The words in the text that signalled it, folded. */
  term: string;
}

/** Topics signalled by some text, in TOPICS order, each with the first term found. */
export function detectTopics(text: string): TopicMatch[] {
  const folded = foldText(text);
  if (!folded) return [];
  const words = folded.split(" ");
  const out: TopicMatch[] = [];
  for (const topic of TOPICS) {
    const terms = COMPILED.get(topic.id)!;
    let found: string | undefined;
    for (let i = 0; i < words.length && found === undefined; i++) {
      for (const term of terms) {
        if (termAt(words, i, term)) {
          found = words.slice(i, i + term.words.length).join(" ");
          break;
        }
      }
    }
    if (found !== undefined) out.push({ topic, term: found });
  }
  return out;
}

/** The topics a paper's title, abstract and notes signal. */
export function paperTopics(paper: Pick<Paper, "title" | "notes" | "abstract">): TopicMatch[] {
  return detectTopics(`${paper.title}\n${paper.abstract ?? ""}\n${paper.notes}`);
}

/** Areas the paper's figures and periods point to that its author hasn't ticked, most signalled first. */
export function suggestedAreas(paper: Pick<Paper, "title" | "notes" | "abstract" | "areas">): AreaId[] {
  const counts = new Map<AreaId, number>();
  for (const { topic } of paperTopics(paper)) {
    if (!topic.area || paper.areas.includes(topic.area)) continue;
    counts.set(topic.area, (counts.get(topic.area) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([a]) => a);
}
