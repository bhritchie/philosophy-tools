import { describe, expect, it } from "vitest";
import { JOURNALS, PROFILES } from "./journals";
import type { AreaId, Paper } from "./model";
import { FIT, suggestJournals } from "./suggest";
import { TOPICS, detectTopics, findTopic, paperTopics, suggestedAreas } from "./topics";

function paper(title: string, areas: AreaId[], notes = ""): Paper {
  return { id: "p", title, notes, areas, archived: false, queue: [], submissions: [], todos: [], removed: [] };
}

const ids = (p: Paper) => suggestJournals(p, JOURNALS).map((s) => s.journal.id);

const geach = "Helen Knight and Peter Geach on the attributive-predicative ‘good’";

describe("detectTopics", () => {
  it("finds figures and periods as whole words, ignoring case, accents and possessives", () => {
    expect(detectTopics("Hume's Missing Shade of Blue").map((m) => m.topic.id)).toEqual(["early-modern", "hume", "scottish"]);
    expect(detectTopics("KANTIAN constructivism")[0]?.term).toBe("kantian");
    expect(detectTopics("Suárez on modes").map((m) => m.topic.id)).toEqual(["medieval"]);
  });
  it("needs full names for surnames that are also common words", () => {
    expect(detectTopics("The knight's tour").map((m) => m.topic.id)).toEqual([]);
    expect(detectTopics("Helen Knight on goodness").map((m) => m.topic.id)).toEqual(["analytic-history"]);
  });
  it("matches a starred term as a word prefix only", () => {
    expect(detectTopics("Neuroethics of enhancement").map((m) => m.topic.id)).toEqual(["neuro"]);
    expect(detectTopics("A euro crisis").map((m) => m.topic.id)).toEqual([]);
  });
  it("finds nothing in empty text", () => {
    expect(detectTopics("  ")).toEqual([]);
  });
  it("reads a paper's title and notes", () => {
    expect(paperTopics(paper("On Goodness", ["ethics"], geach)).map((m) => m.topic.id)).toEqual(["analytic-history"]);
  });
  it("uses known topic ids in every journal profile", () => {
    for (const [id, profile] of Object.entries(PROFILES)) {
      expect(JOURNALS.some((j) => j.id === id)).toBe(true);
      for (const t of profile.topics) expect(findTopic(t), `${id}: ${t}`).toBeDefined();
    }
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(TOPICS.length);
  });
});

describe("suggestedAreas", () => {
  it("offers the areas a paper's figures and periods point to", () => {
    expect(suggestedAreas(paper("Knight and Geach on Goodness", ["ethics"], geach))).toEqual(["history"]);
    expect(suggestedAreas(paper("Plato on Love", []))).toEqual(["ancient"]);
  });
  it("leaves out areas already ticked, and subfields", () => {
    expect(suggestedAreas(paper("Knight and Geach on Goodness", ["ethics", "history"], geach))).toEqual([]);
    expect(suggestedAreas(paper("Informed consent in clinical trials", ["ethics"]))).toEqual([]);
  });
});

describe("suggestions from the paper's text", () => {
  it("brings in history of analytic journals for a Geach paper filed under ethics", () => {
    const list = ids(paper("Helen Knight and Peter Geach on Goodness", ["ethics"], geach));
    expect(list.indexOf("jhap")).toBeGreaterThanOrEqual(0);
    expect(list.indexOf("jhap")).toBeLessThan(5);
    expect(list).toContain("bjhp");
    expect(list).not.toContain("kantian-review");
    expect(list).not.toContain("hume-studies");
  });
  it("keeps single-figure journals out when history is ticked but the figure isn't named", () => {
    const list = ids(paper("Helen Knight and Peter Geach on Goodness", ["ethics", "history"], geach));
    for (const id of ["kantian-review", "kant-studien", "vivarium", "hume-studies", "jns"]) expect(list).not.toContain(id);
    expect(list.slice(0, 5)).toEqual(expect.arrayContaining(["bjhp", "jhp", "jhap"]));
    // AGPh's guessed periods don't include 20th-century analytic; JHP's checked scope does.
    expect(list.indexOf("jhp")).toBeLessThan(list.indexOf("agph"));
  });
  it("puts Kant journals near the top for a Kant paper", () => {
    const list = ids(paper("Kant on the Highest Good", ["ethics"]));
    expect(list.slice(0, 3)).toEqual(expect.arrayContaining(["kantian-review", "kant-studien"]));
    expect(list).not.toContain("hume-studies");
  });
  it("leaves an ordinary ethics paper as before", () => {
    const s = suggestJournals(paper("Moral Luck and Blame", ["ethics"]), JOURNALS);
    expect(s.every((x) => !x.journal.specialist)).toBe(true);
    expect(s.every((x) => x.topics.length === 0)).toBe(true);
  });
  it("finds Hume Studies for a Hume paper, without Kant journals", () => {
    const list = ids(paper("Hume's Missing Shade of Blue", ["history"]));
    expect(list.slice(0, 6)).toContain("hume-studies");
    expect(list).not.toContain("kantian-review");
  });
  it("brings in subfield journals tagged with a topic", () => {
    const s = suggestJournals(paper("Informed consent in clinical trials", ["ethics"]), JOURNALS);
    const jme = s.find((x) => x.journal.id === "jme");
    expect(jme?.topics.map((t) => t.term)).toEqual(["informed consent"]);
    expect(jme?.fit).toBe(FIT.SPECIALIST);
    expect(s.map((x) => x.journal.id)).not.toContain("phil-tech");
  });
  it("reaches an area journal through a tagged topic when its area isn't ticked", () => {
    const s = suggestJournals(paper("Utilitarianism and Sidgwick", ["political"]), JOURNALS);
    expect(s.find((x) => x.journal.id === "utilitas")?.fit).toBe(FIT.TOPIC_AREA);
  });
  it("reaches an area journal through a period in its area, below tagged journals", () => {
    const s = suggestJournals(paper("Plato on Love", ["ethics"]), JOURNALS);
    expect(s.find((x) => x.journal.id === "phronesis")?.fit).toBe(FIT.PERIOD_AREA);
  });
  it("counts each matched word once", () => {
    const s = suggestJournals(paper("Kant and Kant", ["history"]), JOURNALS);
    expect(s.find((x) => x.journal.id === "j-modern-phil")?.fit).toBe(FIT.SPECIALIST);
  });
  it("keeps removed journals last, whatever the text matches", () => {
    const p = { ...paper("Kant on the Highest Good", ["ethics"]), removed: ["kantian-review"] };
    const s = suggestJournals(p, JOURNALS);
    expect(s.at(-1)?.journal.id).toBe("kantian-review");
  });
});

describe("the abstract", () => {
  it("is read for topics like the title and notes", () => {
    const p = { ...paper("On Goodness", ["ethics"]), abstract: "I compare Geach's view with Helen Knight's." };
    expect(paperTopics(p).map((m) => m.topic.id)).toEqual(["analytic-history"]);
  });
});

describe("checked profiles", () => {
  it("record when and where each was checked", () => {
    const checked = Object.entries(PROFILES).filter(([, p]) => p.checked);
    expect(checked.map(([id]) => id).sort()).toEqual(["hpq", "jhp"]);
    for (const [, p] of checked) {
      expect(p.checked!.on).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.checked!.sources.length).toBeGreaterThan(0);
      for (const url of p.checked!.sources) expect(url).toMatch(/^https:\/\//);
    }
  });
});
