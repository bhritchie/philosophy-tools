import type { AreaId, Journal, Tier } from "./model";

/**
 * The built-in journal directory: area and a rough reputation tier only.
 *
 * Tiers for general journals follow the 2022 Leiter Reports reader poll of
 * general journals (https://leiterreports.com/2022/08/23/best-general-journals-of-philosophy-2022-via-the-condorcet-method-and-via-an-average-of-both-methods/):
 * its top five are tier 1, the rest of its top twenty tier 2. Area journals
 * are placed by common reputation within their field. Tiers are a starting
 * point for ordering a list, not a verdict; users reorder freely.
 *
 * Only journals that take open submissions are listed (no invitation-only
 * annuals such as Philosophical Perspectives).
 */
type Row = [id: string, name: string, tier: Tier, areas: AreaId[] | "general"];

const ROWS: Row[] = [
  // General
  ["phil-review", "The Philosophical Review", 1, "general"],
  ["nous", "Noûs", 1, "general"],
  ["mind", "Mind", 1, "general"],
  ["ppr", "Philosophy and Phenomenological Research", 1, "general"],
  ["jphil", "The Journal of Philosophy", 1, "general"],
  ["ajp", "Australasian Journal of Philosophy", 2, "general"],
  ["imprint", "Philosophers’ Imprint", 2, "general"],
  ["phil-studies", "Philosophical Studies", 2, "general"],
  ["pq", "The Philosophical Quarterly", 2, "general"],
  ["synthese", "Synthese", 2, "general"],
  ["analysis", "Analysis", 2, "general"],
  ["cjp", "Canadian Journal of Philosophy", 2, "general"],
  ["ergo", "Ergo", 2, "general"],
  ["erkenntnis", "Erkenntnis", 2, "general"],
  ["ejp", "European Journal of Philosophy", 2, "general"],
  ["pas", "Proceedings of the Aristotelian Society", 2, "general"],
  ["apq", "American Philosophical Quarterly", 2, "general"],
  ["ppq", "Pacific Philosophical Quarterly", 2, "general"],
  ["inquiry", "Inquiry", 2, "general"],
  ["japa", "Journal of the American Philosophical Association", 2, "general"],
  ["dialectica", "Dialectica", 3, "general"],
  ["ratio", "Ratio", 3, "general"],
  ["thought", "Thought: A Journal of Philosophy", 3, "general"],
  ["sjp", "The Southern Journal of Philosophy", 3, "general"],
  ["phil-papers", "Philosophical Papers", 3, "general"],
  ["theoria", "Theoria", 3, "general"],
  ["philosophia", "Philosophia", 3, "general"],
  ["acta-analytica", "Acta Analytica", 3, "general"],
  ["philosophy", "Philosophy", 3, "general"],
  ["metaphilosophy", "Metaphilosophy", 3, "general"],
  ["res-phil", "Res Philosophica", 3, "general"],
  ["grazer", "Grazer Philosophische Studien", 3, "general"],

  // Ethics, political, applied
  ["ethics", "Ethics", 1, ["ethics", "political"]],
  ["ppa", "Philosophy & Public Affairs", 1, ["ethics", "political"]],
  ["jpp", "The Journal of Political Philosophy", 1, ["political"]],
  ["jesp", "Journal of Ethics and Social Philosophy", 2, ["ethics", "political"]],
  ["jmp", "Journal of Moral Philosophy", 2, ["ethics"]],
  ["utilitas", "Utilitas", 2, ["ethics"]],
  ["ppe", "Politics, Philosophy & Economics", 2, ["political"]],
  ["econ-phil", "Economics and Philosophy", 2, ["political", "science"]],
  ["japplphil", "Journal of Applied Philosophy", 2, ["applied", "political"]],
  ["bioethics", "Bioethics", 2, ["applied"]],
  ["jme", "Journal of Medical Ethics", 2, ["applied"]],
  ["phil-tech", "Philosophy & Technology", 2, ["applied"]],
  ["etmp", "Ethical Theory and Moral Practice", 3, ["ethics"]],
  ["jvi", "The Journal of Value Inquiry", 3, ["ethics"]],
  ["j-ethics", "The Journal of Ethics", 3, ["ethics"]],
  ["crisspp", "Critical Review of International Social and Political Philosophy", 3, ["political"]],
  ["jsp", "Journal of Social Philosophy", 3, ["political"]],
  ["res-publica", "Res Publica", 3, ["political"]],
  ["kiej", "Kennedy Institute of Ethics Journal", 3, ["applied"]],
  ["eit", "Ethics and Information Technology", 3, ["applied"]],
  ["neuroethics", "Neuroethics", 3, ["applied", "mind"]],

  // Aesthetics
  ["bja", "The British Journal of Aesthetics", 1, ["aesthetics"]],
  ["jaac", "The Journal of Aesthetics and Art Criticism", 1, ["aesthetics"]],
  ["estetika", "Estetika", 3, ["aesthetics"]],
  ["jae", "The Journal of Aesthetic Education", 3, ["aesthetics"]],

  // Epistemology, metaphysics, mind, language
  ["episteme", "Episteme", 2, ["epistemology"]],
  ["social-epistemology", "Social Epistemology", 3, ["epistemology"]],
  ["ijss", "International Journal for the Study of Skepticism", 3, ["epistemology"]],
  ["metaphysica", "Metaphysica", 3, ["metaphysics"]],
  ["metaphysics-journal", "Metaphysics", 3, ["metaphysics"]],
  ["mind-lang", "Mind & Language", 1, ["mind", "language"]],
  ["ling-phil", "Linguistics and Philosophy", 1, ["language", "logic"]],
  ["rpp", "Review of Philosophy and Psychology", 2, ["mind"]],
  ["phil-psych", "Philosophical Psychology", 2, ["mind"]],
  ["phil-explorations", "Philosophical Explorations", 2, ["mind", "ethics"]],
  ["jcs", "Journal of Consciousness Studies", 3, ["mind"]],
  ["pcs", "Phenomenology and the Cognitive Sciences", 3, ["mind", "continental"]],

  // Logic and mathematics
  ["jpl", "Journal of Philosophical Logic", 1, ["logic"]],
  ["rsl", "The Review of Symbolic Logic", 1, ["logic"]],
  ["jsl", "The Journal of Symbolic Logic", 1, ["logic"]],
  ["phil-math", "Philosophia Mathematica", 1, ["logic", "science"]],
  ["ndjfl", "Notre Dame Journal of Formal Logic", 2, ["logic"]],
  ["studia-logica", "Studia Logica", 2, ["logic"]],
  ["hpl", "History and Philosophy of Logic", 2, ["logic", "history"]],
  ["ajl", "The Australasian Journal of Logic", 3, ["logic"]],
  ["logique-analyse", "Logique et Analyse", 3, ["logic"]],

  // Science
  ["phil-sci", "Philosophy of Science", 1, ["science"]],
  ["bjps", "The British Journal for the Philosophy of Science", 1, ["science"]],
  ["shps", "Studies in History and Philosophy of Science", 2, ["science", "history"]],
  ["ejps", "European Journal for Philosophy of Science", 2, ["science"]],
  ["bio-phil", "Biology & Philosophy", 2, ["science"]],

  // Religion
  ["faith-phil", "Faith and Philosophy", 1, ["religion"]],
  ["rel-studies", "Religious Studies", 1, ["religion"]],
  ["ijpr", "International Journal for Philosophy of Religion", 2, ["religion"]],
  ["ejpr", "European Journal for Philosophy of Religion", 2, ["religion"]],
  ["acpq", "American Catholic Philosophical Quarterly", 2, ["religion", "history"]],
  ["jre", "Journal of Religious Ethics", 2, ["religion", "ethics"]],
  ["sophia", "Sophia", 3, ["religion"]],
  ["heythrop", "The Heythrop Journal", 3, ["religion"]],
  ["theologica", "TheoLogica", 3, ["religion"]],
  ["jat", "Journal of Analytic Theology", 3, ["religion"]],
  ["philosophia-christi", "Philosophia Christi", 3, ["religion"]],
  ["phil-theology", "Philosophy and Theology", 3, ["religion"]],
  ["zygon", "Zygon: Journal of Religion and Science", 3, ["religion", "science"]],

  // History
  ["phronesis", "Phronesis", 1, ["ancient"]],
  ["osap", "Oxford Studies in Ancient Philosophy", 1, ["ancient"]],
  ["agph", "Archiv für Geschichte der Philosophie", 1, ["ancient", "history"]],
  ["ancient-phil", "Ancient Philosophy", 2, ["ancient"]],
  ["apeiron", "Apeiron", 2, ["ancient"]],
  ["jhp", "Journal of the History of Philosophy", 1, ["ancient", "history"]],
  ["bjhp", "British Journal for the History of Philosophy", 2, ["history"]],
  ["hpq", "History of Philosophy Quarterly", 2, ["history"]],
  ["j-modern-phil", "Journal of Modern Philosophy", 2, ["history"]],
  ["kant-studien", "Kant-Studien", 2, ["history"]],
  ["kantian-review", "Kantian Review", 2, ["history"]],
  ["hume-studies", "Hume Studies", 3, ["history"]],
  ["jhap", "Journal for the History of Analytical Philosophy", 3, ["history"]],

  // Continental
  ["cpr", "Continental Philosophy Review", 2, ["continental"]],
  ["rip", "Research in Phenomenology", 2, ["continental"]],
  ["jbsp", "Journal of the British Society for Phenomenology", 3, ["continental"]],
  ["husserl-studies", "Husserl Studies", 3, ["continental"]],
  ["phil-today", "Philosophy Today", 3, ["continental"]],

  // Feminist
  ["hypatia", "Hypatia", 1, ["feminist"]],
  ["fpq", "Feminist Philosophy Quarterly", 2, ["feminist"]],
];

export const JOURNALS: readonly Journal[] = ROWS.map(([id, name, tier, areas]) =>
  areas === "general" ? { id, name, tier, scope: "general", areas: [] } : { id, name, tier, scope: "area", areas },
);

/** The built-in directory plus the user's own journals. */
export function allJournals(custom: readonly Journal[]): Journal[] {
  return [...JOURNALS, ...custom];
}

export function findJournal(journals: readonly Journal[], id: string): Journal | undefined {
  return journals.find((j) => j.id === id);
}
