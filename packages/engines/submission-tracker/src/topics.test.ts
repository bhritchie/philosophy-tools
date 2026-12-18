import { describe, expect, it } from "vitest";
import { JOURNALS, PROFILES, SHORT_NAMES, cleanUrl, journalLink, shortName } from "./journals";
import { type AreaId, type Paper, emptyData } from "./model";
import { parseData } from "./storage";
import { addCustomJournal } from "./tracker";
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
    expect(detectTopics("Helen Knight on goodness").map((m) => m.topic.id)).toEqual(["analytic-history", "metaethics"]);
  });
  it("matches a starred term as a word prefix only", () => {
    expect(detectTopics("Neuroethics of enhancement").map((m) => m.topic.id)).toEqual(["neuro"]);
    expect(detectTopics("A euro crisis").map((m) => m.topic.id)).toEqual([]);
  });
  it("finds nothing in empty text", () => {
    expect(detectTopics("  ")).toEqual([]);
  });
  it("reads a paper's title and notes", () => {
    expect(paperTopics(paper("On Goodness", ["ethics"], geach)).map((m) => m.topic.id)).toEqual(["analytic-history", "metaethics"]);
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
  it("leaves out areas already ticked, and counts subfields too", () => {
    expect(suggestedAreas(paper("Knight and Geach on Goodness", ["ethics", "history"], geach))).toEqual([]);
    expect(suggestedAreas(paper("Informed consent in clinical trials", ["ethics"]))).toEqual(["applied"]);
    expect(suggestedAreas(paper("God and the problem of evil", ["religion"]))).toEqual([]);
    expect(suggestedAreas(paper("Metaethics and the problem of evil", ["religion"]))).toEqual(["ethics"]);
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
    expect(paperTopics(p).map((m) => m.topic.id)).toEqual(["analytic-history", "metaethics"]);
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

describe("journal links", () => {
  it("go to a checked page when there is one, otherwise to a search for the name", () => {
    const jhp = JOURNALS.find((j) => j.id === "jhp")!;
    expect(journalLink(jhp)).toEqual({ href: "https://www.press.jhu.edu/journals/journal-history-philosophy", known: true });
    expect(journalLink({ name: "Mind & Language" })).toEqual({
      href: "https://duckduckgo.com/?q=!ducky%20Mind%20%26%20Language%20journal",
      known: false,
    });
  });
  it("cleans a typed address", () => {
    expect(cleanUrl(" pdcnet.org/faithphil ")).toBe("https://pdcnet.org/faithphil");
    expect(cleanUrl("http://example.org")).toBe("http://example.org");
    expect(cleanUrl("javascript:alert(1)")).toBeUndefined();
    expect(cleanUrl("not a url")).toBeUndefined();
    expect(cleanUrl("")).toBeUndefined();
  });
  it("are kept for the user's own journals", () => {
    let d = addCustomJournal(emptyData(), "c", { name: "Ratio Juris", scope: "general", areas: [], tier: 2, url: "ratiojuris.org" });
    expect(d.customJournals[0]?.url).toBe("https://ratiojuris.org");
    expect(() => addCustomJournal(emptyData(), "c", { name: "X", scope: "general", areas: [], tier: 2, url: "nope" })).toThrow(/web address/);
    d = addCustomJournal(emptyData(), "c", { name: "X", scope: "general", areas: [], tier: 2, url: " " });
    expect(d.customJournals[0]).not.toHaveProperty("url");
    const r = parseData({ schemaVersion: 1, customJournals: [{ id: "c", name: "X", tier: 2, scope: "general", url: "javascript:x" }] });
    expect(r.ok && r.data.customJournals[0]).not.toHaveProperty("url");
  });
});

describe("short names", () => {
  it("abbreviate long names and leave short ones alone", () => {
    expect(shortName({ id: "jhap", name: "Journal for the History of Analytical Philosophy" })).toBe("JHAP");
    expect(shortName({ id: "mind", name: "Mind" })).toBe("Mind");
    expect(shortName({ id: "custom-x", name: "My Journal" })).toBe("My Journal");
    for (const id of Object.keys(SHORT_NAMES)) expect(JOURNALS.some((j) => j.id === id), id).toBe(true);
    for (const j of JOURNALS) expect(shortName(j).length, j.name).toBeLessThanOrEqual(19);
  });
});

describe("a philosophy of religion paper with a metaethical angle", () => {
  // Brendan's example, already rejected by five journals.
  const evil: Paper = {
    id: "e",
    title: "‘Good’ and the Problem of Evil",
    abstract:
      "An important tradition in metaethics insists that nothing can be good or bad just as such, but only in particular ways fixed by the nature of the things in question. If we take this seriously, it is interesting to ask what it means to say that God is good, and what that would mean for the problem of evil.",
    areas: ["religion"],
    words: 3800,
    notes: "",
    archived: false,
    queue: [],
    todos: [],
    removed: [],
    submissions: ["rel-studies", "philosophia-christi", "ijpr", "faith-phil", "analysis"].map((journalId, i) => ({
      id: `s${i}`,
      journalId,
      history: [
        { status: "under-review" as const, on: "2026-01-01" },
        { status: "rejected" as const, on: "2026-03-01" },
      ],
      feedback: "",
      notes: "",
    })),
  };
  it("sees the theism and metaethics topics and offers Ethics", () => {
    expect(paperTopics(evil).map((m) => m.topic.id)).toEqual(["theism", "metaethics"]);
    expect(suggestedAreas(evil)).toEqual(["ethics"]);
  });
  it("puts untried religion journals ahead of the top general journals", () => {
    const list = ids(evil);
    const top5 = list.slice(0, 5);
    expect(top5).toContain("ejpr");
    for (const id of ["mind", "phil-review", "jphil"]) expect(top5).not.toContain(id);
    // Ethics journals come in through the metaethics topic.
    expect(list).toContain("ethics");
  });
});
