import type { AreaId, Journal, WordLimits } from "./model";

/**
 * The built-in journal directory, kept as "common knowledge" lists rather
 * than any copyrighted ranking: one list of general journals in rough order
 * of prestige, and one list per field of its specialist journals, best known
 * first. The orders are editorial judgement, informed by the profession's
 * general reputation of each journal; they are a starting point, and users
 * reorder their own lists freely.
 *
 * A specialist journal's areas are the field lists it appears on. Only
 * journals that take open submissions are listed (no invitation-only
 * annuals such as Philosophical Perspectives).
 */

const NAMES: Record<string, string> = {
  // General
  "phil-review": "The Philosophical Review",
  jphil: "The Journal of Philosophy",
  nous: "Noûs",
  mind: "Mind",
  ppr: "Philosophy and Phenomenological Research",
  imprint: "Philosophers’ Imprint",
  ajp: "Australasian Journal of Philosophy",
  "phil-studies": "Philosophical Studies",
  pq: "The Philosophical Quarterly",
  analysis: "Analysis",
  ergo: "Ergo",
  japa: "Journal of the American Philosophical Association",
  synthese: "Synthese",
  cjp: "Canadian Journal of Philosophy",
  pas: "Proceedings of the Aristotelian Society",
  ejp: "European Journal of Philosophy",
  erkenntnis: "Erkenntnis",
  inquiry: "Inquiry",
  ppq: "Pacific Philosophical Quarterly",
  apq: "American Philosophical Quarterly",
  thought: "Thought: A Journal of Philosophy",
  dialectica: "Dialectica",
  ratio: "Ratio",
  "res-phil": "Res Philosophica",
  sjp: "The Southern Journal of Philosophy",
  "phil-papers": "Philosophical Papers",
  philosophy: "Philosophy",
  theoria: "Theoria",
  grazer: "Grazer Philosophische Studien",
  "acta-analytica": "Acta Analytica",
  philosophia: "Philosophia",
  metaphilosophy: "Metaphilosophy",

  // Specialist
  ethics: "Ethics",
  ppa: "Philosophy & Public Affairs",
  jpp: "The Journal of Political Philosophy",
  jesp: "Journal of Ethics and Social Philosophy",
  jmp: "Journal of Moral Philosophy",
  utilitas: "Utilitas",
  ppe: "Politics, Philosophy & Economics",
  "econ-phil": "Economics and Philosophy",
  japplphil: "Journal of Applied Philosophy",
  bioethics: "Bioethics",
  jme: "Journal of Medical Ethics",
  "phil-tech": "Philosophy & Technology",
  etmp: "Ethical Theory and Moral Practice",
  jvi: "The Journal of Value Inquiry",
  "j-ethics": "The Journal of Ethics",
  crisspp: "Critical Review of International Social and Political Philosophy",
  jsp: "Journal of Social Philosophy",
  "res-publica": "Res Publica",
  kiej: "Kennedy Institute of Ethics Journal",
  eit: "Ethics and Information Technology",
  neuroethics: "Neuroethics",
  bja: "The British Journal of Aesthetics",
  jaac: "The Journal of Aesthetics and Art Criticism",
  estetika: "Estetika",
  jae: "The Journal of Aesthetic Education",
  episteme: "Episteme",
  "social-epistemology": "Social Epistemology",
  ijss: "International Journal for the Study of Skepticism",
  metaphysica: "Metaphysica",
  "metaphysics-journal": "Metaphysics",
  "mind-lang": "Mind & Language",
  "ling-phil": "Linguistics and Philosophy",
  rpp: "Review of Philosophy and Psychology",
  "phil-psych": "Philosophical Psychology",
  "phil-explorations": "Philosophical Explorations",
  jcs: "Journal of Consciousness Studies",
  pcs: "Phenomenology and the Cognitive Sciences",
  jpl: "Journal of Philosophical Logic",
  rsl: "The Review of Symbolic Logic",
  jsl: "The Journal of Symbolic Logic",
  "phil-math": "Philosophia Mathematica",
  ndjfl: "Notre Dame Journal of Formal Logic",
  "studia-logica": "Studia Logica",
  hpl: "History and Philosophy of Logic",
  ajl: "The Australasian Journal of Logic",
  "logique-analyse": "Logique et Analyse",
  "phil-sci": "Philosophy of Science",
  bjps: "The British Journal for the Philosophy of Science",
  shps: "Studies in History and Philosophy of Science",
  ejps: "European Journal for Philosophy of Science",
  "bio-phil": "Biology & Philosophy",
  "faith-phil": "Faith and Philosophy",
  "rel-studies": "Religious Studies",
  ijpr: "International Journal for Philosophy of Religion",
  ejpr: "European Journal for Philosophy of Religion",
  acpq: "American Catholic Philosophical Quarterly",
  jre: "Journal of Religious Ethics",
  sophia: "Sophia",
  heythrop: "The Heythrop Journal",
  theologica: "TheoLogica",
  jat: "Journal of Analytic Theology",
  "philosophia-christi": "Philosophia Christi",
  "phil-theology": "Philosophy and Theology",
  zygon: "Zygon: Journal of Religion and Science",
  phronesis: "Phronesis",
  osap: "Oxford Studies in Ancient Philosophy",
  agph: "Archiv für Geschichte der Philosophie",
  "ancient-phil": "Ancient Philosophy",
  apeiron: "Apeiron",
  jhp: "Journal of the History of Philosophy",
  bjhp: "British Journal for the History of Philosophy",
  hpq: "History of Philosophy Quarterly",
  "j-modern-phil": "Journal of Modern Philosophy",
  "kant-studien": "Kant-Studien",
  "kantian-review": "Kantian Review",
  "hume-studies": "Hume Studies",
  jhi: "Journal of the History of Ideas",
  hei: "History of European Ideas",
  ihr: "Intellectual History Review",
  jems: "Journal of Early Modern Studies",
  "scottish-phil": "Journal of Scottish Philosophy",
  "hegel-bulletin": "Hegel Bulletin",
  jns: "The Journal of Nietzsche Studies",
  "studia-leibnitiana": "Studia Leibnitiana",
  "leibniz-review": "The Leibniz Review",
  "locke-studies": "Locke Studies",
  vivarium: "Vivarium",
  mpt: "Medieval Philosophy and Theology",
  russell: "Russell: The Journal of Bertrand Russell Studies",
  hpla: "History of Philosophy & Logical Analysis",
  rhizomata: "Rhizomata",
  jhap: "Journal for the History of Analytical Philosophy",
  cpr: "Continental Philosophy Review",
  rip: "Research in Phenomenology",
  jbsp: "Journal of the British Society for Phenomenology",
  "husserl-studies": "Husserl Studies",
  "phil-today": "Philosophy Today",
  hypatia: "Hypatia",
  fpq: "Feminist Philosophy Quarterly",
};

/** General journals, most prestigious first. */
export const GENERAL_ORDER: readonly string[] = [
  "phil-review", "jphil", "nous", "mind", "ppr", "imprint", "ajp", "phil-studies", "pq", "analysis",
  "ergo", "japa", "synthese", "cjp", "pas", "ejp", "erkenntnis", "inquiry", "ppq", "apq",
  "thought", "dialectica", "ratio", "res-phil", "sjp", "phil-papers", "philosophy", "theoria", "grazer",
  "acta-analytica", "philosophia", "metaphilosophy",
];

/** Specialist journals for each field, best known first. A journal may serve several fields. */
export const AREA_ORDER: Readonly<Record<AreaId, readonly string[]>> = {
  ethics: ["ethics", "ppa", "jesp", "jmp", "utilitas", "phil-explorations", "jre", "etmp", "j-ethics", "jvi"],
  political: ["ppa", "jpp", "ethics", "jesp", "ppe", "econ-phil", "japplphil", "crisspp", "jsp", "res-publica"],
  applied: ["japplphil", "jme", "bioethics", "phil-tech", "kiej", "neuroethics", "eit"],
  aesthetics: ["bja", "jaac", "jae", "estetika"],
  epistemology: ["episteme", "social-epistemology", "ijss"],
  metaphysics: ["metaphysica", "metaphysics-journal"],
  mind: ["mind-lang", "rpp", "phil-psych", "phil-explorations", "jcs", "pcs", "neuroethics"],
  language: ["ling-phil", "mind-lang"],
  logic: ["jsl", "rsl", "jpl", "phil-math", "ling-phil", "ndjfl", "studia-logica", "hpl", "ajl", "logique-analyse"],
  science: ["bjps", "phil-sci", "phil-math", "ejps", "shps", "bio-phil", "econ-phil", "zygon"],
  religion: [
    "faith-phil", "rel-studies", "ijpr", "ejpr", "acpq", "jre", "sophia", "heythrop", "theologica", "jat",
    "philosophia-christi", "phil-theology", "zygon",
  ],
  ancient: ["phronesis", "osap", "agph", "jhp", "ancient-phil", "apeiron", "rhizomata"],
  history: [
    "jhp", "agph", "bjhp", "j-modern-phil", "hpq", "kantian-review", "kant-studien", "hpl", "hume-studies", "jhap", "jhi", "jems", "hegel-bulletin", "jns", "studia-leibnitiana", "leibniz-review",
    "scottish-phil", "locke-studies", "hei", "ihr", "vivarium", "mpt", "russell", "hpla",
  ],
  continental: ["cpr", "rip", "pcs", "jbsp", "husserl-studies", "phil-today"],
  feminist: ["hypatia", "fpq"],
};

/**
 * Article word limits, taken from each journal's own instructions to authors
 * and recorded only once checked. A journal with no entry may still have a
 * limit; we just haven't looked. Discussion-note limits are mentioned in the
 * note but don't count, since those pieces must answer earlier work.
 */
export const WORD_LIMITS: Readonly<Record<string, WordLimits>> = {
  analysis: {
    max: 4000,
    note: "An absolute limit, counting footnotes but not the bibliography. Shorter papers are preferred.",
    source: "https://academic.oup.com/analysis/pages/general_instructions",
    checked: "2026-12-18",
  },
  mind: {
    note: "No formal limit (it used to be 8,000 words), but reviewers ask whether the length is proportionate to the point. Discussions of work in Mind: about 4,000 words.",
    source: "https://academic.oup.com/mind/pages/General_Instructions",
    checked: "2026-12-18",
  },
  jphil: {
    max: 12000,
    note: "Counting the abstract, references and all other text. Comments and Criticism: 5,000 words.",
    source: "https://www.journalofphilosophy.org/memotoauthors.html",
    checked: "2026-12-18",
  },
  "res-phil": {
    max: 12000,
    note: "Not normally longer than 12,000 words. Discussions: normally under 4,000.",
    source: "https://www.pdcnet.org/resphilosophica/Submission-Guidelines",
    checked: "2026-12-18",
  },
  "phil-sci": {
    max: 9000,
    note: "Counting the abstract, footnotes and appendices. Discussion notes: normally 4,000.",
    source: "https://www.cambridge.org/core/journals/philosophy-of-science/information/author-instructions",
    checked: "2026-12-18",
  },
  ejpr: {
    max: 9000,
    note: "Counting the abstract and references.",
    source: "https://publicera.kb.se/aejpr/instructions",
    checked: "2026-12-18",
  },
  "philosophia-christi": {
    min: 4000,
    max: 9000,
    note: "The preferred length is 4,000 to 9,000 words. Philosophical notes: normally up to 4,000.",
    source: "https://pdcnet.org/pc/Submission-Guidelines",
    checked: "2026-12-18",
  },
};

/** Whether a paper of this length is within the journal's stated limits (true when either is unknown). */
export function withinLimits(j: Pick<Journal, "limits">, words: number | undefined): boolean {
  if (words === undefined || !j.limits) return true;
  const { min, max } = j.limits;
  return (min === undefined || words >= min) && (max === undefined || words <= max);
}

/**
 * Areas a general journal seldom publishes in. Its fit drops for papers
 * whose areas are all among them. Claude's judgement, not yet checked
 * against what the journals actually publish.
 */
export const GENERAL_SELDOM: Readonly<Record<string, readonly AreaId[]>> = {
  "phil-review": ["religion"],
  jphil: ["religion"],
  nous: ["religion"],
  mind: ["religion"],
  ppr: ["religion"],
  imprint: ["religion"],
  ajp: ["religion"],
};

/**
 * What each journal publishes on, beyond its areas: the topics (topics.ts)
 * that bring it into a paper's suggestions, and whether it is a specialist
 * journal that should appear only for those topics. Written first from
 * general knowledge, then checked journal by journal against each journal's
 * own description of itself; `checked` records which have been.
 */
export interface JournalProfile {
  specialist?: true;
  topics: readonly string[];
  /**
   * Set once the profile has been checked against the journal's own
   * description of itself: when, where, and what it said. Profiles without
   * it are Claude's unchecked judgement.
   */
  checked?: { on: string; sources: readonly string[]; note: string };
}

export const PROFILES: Readonly<Record<string, JournalProfile>> = {
  // Single figures and periods
  "kantian-review": { specialist: true, topics: ["kant"] },
  "kant-studien": { specialist: true, topics: ["kant"] },
  "hume-studies": { specialist: true, topics: ["hume"] },
  "studia-leibnitiana": { specialist: true, topics: ["leibniz"] },
  "leibniz-review": { specialist: true, topics: ["leibniz"] },
  "locke-studies": { specialist: true, topics: ["locke"] },
  "hegel-bulletin": { specialist: true, topics: ["german-idealism"] },
  jns: { specialist: true, topics: ["nietzsche"] },
  "husserl-studies": { specialist: true, topics: ["husserl"] },
  russell: { specialist: true, topics: ["russell"] },
  jhap: { specialist: true, topics: ["analytic-history"] },
  vivarium: { specialist: true, topics: ["medieval"] },
  mpt: { specialist: true, topics: ["medieval"] },
  "scottish-phil": { specialist: true, topics: ["scottish"] },
  jems: { specialist: true, topics: ["early-modern"] },
  "j-modern-phil": { specialist: true, topics: ["early-modern", "kant"] },
  jhi: { specialist: true, topics: ["history-of-ideas"] },
  hei: { specialist: true, topics: ["history-of-ideas"] },
  ihr: { specialist: true, topics: ["history-of-ideas"] },
  hpl: { specialist: true, topics: ["history-of-logic"] },
  // Subfield journals
  jme: { specialist: true, topics: ["medical"] },
  bioethics: { specialist: true, topics: ["medical"] },
  kiej: { specialist: true, topics: ["medical"] },
  neuroethics: { specialist: true, topics: ["neuro"] },
  "phil-tech": { specialist: true, topics: ["technology"] },
  eit: { specialist: true, topics: ["technology"] },
  ijss: { specialist: true, topics: ["skepticism"] },
  zygon: { specialist: true, topics: ["religion-science"] },
  // Area journals with a leaning
  jhp: {
    // No period tags: it covers every period, so none should count for or against a paper.
    topics: [],
    checked: {
      on: "2026-12-18",
      sources: ["https://www.press.jhu.edu/journals/journal-history-philosophy"],
      note: "All periods: ancient Greek and Latin; medieval Latin, Arabic and Hebrew; European and Anglo-American from the Renaissance through the 20th century; other traditions considered. English, French and German.",
    },
  },
  bjhp: { topics: ["early-modern", "kant", "analytic-history", "scottish"] },
  hpq: {
    // No period tags: no period is named, and recent issues range from the Presocratics to Adorno.
    topics: [],
    checked: {
      on: "2026-12-18",
      sources: ["https://www.press.uillinois.edu/journals/?id=hpq"],
      note: "History pursued for its bearing on current philosophical questions; no periods named. 3,000 to 8,500 words, notes and bibliography included. Won't take work already posted publicly, such as on Academia.edu.",
    },
  },
  hpla: { topics: ["analytic-history", "early-modern", "ancient"] },
  agph: { topics: ["ancient", "early-modern", "kant"] },
  shps: { topics: ["history-of-science"] },
  acpq: { topics: ["medieval", "analytic-theology", "theism"] },
  "faith-phil": { topics: ["theism", "analytic-theology"] },
  "rel-studies": { topics: ["theism"] },
  ijpr: { topics: ["theism"] },
  ejpr: { topics: ["theism"] },
  sophia: { topics: ["theism"] },
  ethics: { topics: ["metaethics"] },
  jesp: { topics: ["metaethics"] },
  jmp: { topics: ["metaethics"] },
  utilitas: { topics: ["utilitarianism"] },
  ppe: { topics: ["economics"] },
  "econ-phil": { topics: ["economics"] },
  jae: { topics: ["education"] },
  episteme: { topics: ["social-epistemology"] },
  "social-epistemology": { topics: ["social-epistemology"] },
  jcs: { topics: ["consciousness"] },
  pcs: { topics: ["phenomenology", "consciousness"] },
  cpr: { topics: ["phenomenology", "continental"] },
  rip: { topics: ["phenomenology", "continental"] },
  jbsp: { topics: ["phenomenology", "continental"] },
  "phil-today": { topics: ["continental", "phenomenology"] },
  hypatia: { topics: ["feminist"] },
  fpq: { topics: ["feminist"] },
  jat: { topics: ["analytic-theology"] },
  theologica: { topics: ["analytic-theology"] },
  heythrop: { topics: ["analytic-theology", "theism"] },
  "phil-theology": { topics: ["analytic-theology", "theism"] },
  "philosophia-christi": { topics: ["analytic-theology", "theism"] },
};

/**
 * Short forms for tight spaces such as the papers table: the acronym or
 * abbreviation philosophers use, or a plain abbreviation where none is
 * settled. Journals with short names have none and show in full.
 */
export const SHORT_NAMES: Readonly<Record<string, string>> = {
  "phil-review": "Phil Review",
  jphil: "JPhil",
  ppr: "PPR",
  imprint: "Imprint",
  ajp: "AJP",
  "phil-studies": "Phil Studies",
  pq: "PQ",
  japa: "JAPA",
  cjp: "CJP",
  pas: "PAS",
  ejp: "EJP",
  ppq: "PPQ",
  apq: "APQ",
  thought: "Thought",
  sjp: "SJP",
  "phil-papers": "Phil Papers",
  grazer: "Grazer Phil Studien",
  ppa: "P&PA",
  jpp: "JPP",
  jesp: "JESP",
  jmp: "J Moral Phil",
  ppe: "PPE",
  "econ-phil": "Econ & Phil",
  japplphil: "J Applied Phil",
  jme: "JME",
  "phil-tech": "Phil & Tech",
  etmp: "ETMP",
  jvi: "J Value Inquiry",
  "j-ethics": "J Ethics",
  crisspp: "CRISPP",
  jsp: "J Social Phil",
  kiej: "KIEJ",
  eit: "Ethics & IT",
  bja: "BJA",
  jaac: "JAAC",
  jae: "J Aesthetic Ed",
  "social-epistemology": "Social Epist",
  ijss: "IJSS",
  "ling-phil": "L&P",
  rpp: "RPP",
  "phil-psych": "Phil Psych",
  "phil-explorations": "Phil Explorations",
  jcs: "JCS",
  pcs: "Phenom & Cog Sci",
  jpl: "JPL",
  rsl: "RSL",
  jsl: "JSL",
  "phil-math": "Phil Math",
  ndjfl: "NDJFL",
  hpl: "HPL",
  ajl: "AJL",
  "phil-sci": "Phil Sci",
  bjps: "BJPS",
  shps: "SHPS",
  ejps: "EJPS",
  "bio-phil": "Bio & Phil",
  "faith-phil": "Faith & Phil",
  ijpr: "IJPR",
  ejpr: "EJPR",
  acpq: "ACPQ",
  jre: "J Religious Ethics",
  heythrop: "Heythrop",
  jat: "J Analytic Theology",
  "philosophia-christi": "Phil Christi",
  "phil-theology": "Phil & Theology",
  zygon: "Zygon",
  osap: "OSAP",
  agph: "AGPh",
  jhp: "JHP",
  bjhp: "BJHP",
  hpq: "HPQ",
  "j-modern-phil": "J Modern Phil",
  jhi: "JHI",
  hei: "HEI",
  ihr: "IHR",
  jems: "JEMS",
  "scottish-phil": "J Scottish Phil",
  jns: "JNS",
  mpt: "Med Phil & Theology",
  russell: "Russell",
  hpla: "HPLA",
  jhap: "JHAP",
  cpr: "Cont Phil Review",
  rip: "Research in Phenom",
  jbsp: "JBSP",
  fpq: "FPQ",
};

/** The journal's short form where it has one, otherwise its name. */
export function shortName(j: Pick<Journal, "id" | "name">): string {
  return SHORT_NAMES[j.id] ?? j.name;
}

/**
 * Journal web pages, added only once checked by visiting them (usually while
 * checking the journal's profile). Journals without one link to a web search
 * for their name instead; see journalLink.
 */
export const JOURNAL_URLS: Readonly<Record<string, string>> = {
  jhp: "https://www.press.jhu.edu/journals/journal-history-philosophy",
  hpq: "https://www.press.uillinois.edu/journals/?id=hpq",
};

/** Where a journal's link icon goes: its page when known, otherwise a search that opens the top result. */
export function journalLink(j: Pick<Journal, "name" | "url">): { href: string; known: boolean } {
  if (j.url) return { href: j.url, known: true };
  return { href: `https://duckduckgo.com/?q=${encodeURIComponent(`!ducky ${j.name} journal`)}`, known: false };
}

/** A web address the user typed, made absolute ("pdcnet.org/x" → "https://pdcnet.org/x"); undefined when it isn't one. */
export function cleanUrl(text: string | undefined): string | undefined {
  const t = text?.trim();
  if (!t) return undefined;
  const withScheme = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  // A host with a dot, then an optional path; no spaces, quotes or angle brackets anywhere.
  return /^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#][^\s"'<>]*)?$/i.test(withScheme) ? withScheme : undefined;
}

const GENERAL = new Set(GENERAL_ORDER);

export const JOURNALS: readonly Journal[] = Object.entries(NAMES).map(([id, name]) => {
  const journal: Journal = GENERAL.has(id)
    ? { id, name, scope: "general", areas: [] }
    : {
        id,
        name,
        scope: "area",
        areas: (Object.keys(AREA_ORDER) as AreaId[]).filter((a) => AREA_ORDER[a].includes(id)),
      };
  const limits = WORD_LIMITS[id];
  if (limits) journal.limits = limits;
  const profile = PROFILES[id];
  if (profile?.specialist) journal.specialist = true;
  if (profile) journal.topics = [...profile.topics];
  const url = JOURNAL_URLS[id];
  if (url) journal.url = url;
  return journal;
});

/** The built-in directory plus the user's own journals. */
export function allJournals(custom: readonly Journal[]): Journal[] {
  return [...JOURNALS, ...custom];
}

export function findJournal(journals: readonly Journal[], id: string): Journal | undefined {
  return journals.find((j) => j.id === id);
}

/** Where a journal stands on a list: 1-based position and list length. */
export interface Rank {
  list: "general" | AreaId;
  position: number;
  of: number;
}

export function journalRanks(j: Journal): Rank[] {
  if (j.custom) return [];
  if (j.scope === "general") {
    const i = GENERAL_ORDER.indexOf(j.id);
    return i < 0 ? [] : [{ list: "general", position: i + 1, of: GENERAL_ORDER.length }];
  }
  return j.areas.flatMap((a) => {
    const list = AREA_ORDER[a];
    const i = list.indexOf(j.id);
    return i < 0 ? [] : [{ list: a, position: i + 1, of: list.length }];
  });
}

/**
 * The best specialist journal in a field counts as this prestigious as the top
 * general journal. A little under 1, since the leading general journals are
 * generally thought the most selective of all.
 */
export const FIELD_TOP = 0.9;

const CUSTOM_PRESTIGE = { 1: 0.85, 2: 0.55, 3: 0.25 } as const;

/** Position on a list as a score from 1 (top) down to just above 0 (bottom). */
function fromPosition(position: number, of: number): number {
  return 1 - (position - 1) / of;
}

/**
 * Prestige from 0 to 1. General journals by place on the general list;
 * specialist journals by their best place on a field list, scaled by
 * FIELD_TOP; the user's own journals by the level they gave. When `areas` is
 * given, a specialist journal is scored on those fields' lists only.
 */
export function journalPrestige(j: Journal, areas?: readonly AreaId[]): number {
  if (j.custom) return CUSTOM_PRESTIGE[j.tier ?? 2];
  const ranks = journalRanks(j).filter((r) => r.list === "general" || !areas || areas.includes(r.list));
  if (ranks.length === 0) return 0;
  return Math.max(
    ...ranks.map((r) => (r.list === "general" ? 1 : FIELD_TOP) * fromPosition(r.position, r.of)),
  );
}
