import { describe, expect, it } from "vitest";
import {
  AREA_ORDER,
  FIELD_TOP,
  GENERAL_ORDER,
  JOURNALS,
  GENERAL_SELDOM,
  PROFILES,
  WORD_LIMITS,
  allJournals,
  findJournal,
  journalPrestige,
  journalRanks,
} from "./journals";
import { AREAS, type Journal, type Paper, areaLabel, emptyData, journalAreaLabels, statusLabel } from "./model";
import { DEFAULT_SUGGEST, searchForPaper, suggestJournals } from "./suggest";
import { parseData, serialize } from "./storage";
import { addPaper, removeSuggestion, restoreSuggestion } from "./tracker";

function paper(overrides: Partial<Paper> = {}): Paper {
  return { id: "p", title: "T", areas: ["logic"], notes: "", archived: false, queue: [], submissions: [], todos: [], removed: [], ...overrides };
}
const ids = (p: Paper, o = DEFAULT_SUGGEST) => suggestJournals(p, JOURNALS, o).map((s) => s.journal.id);
const custom = (tier: 1 | 2 | 3): Journal => ({ id: "c", name: "C", scope: "general", areas: [], tier, custom: true });

describe("journal directory", () => {
  const known = new Set(JOURNALS.map((j) => j.id));

  it("has unique ids, and every listed id is a known journal", () => {
    expect(known.size).toBe(JOURNALS.length);
    for (const id of [...GENERAL_ORDER, ...Object.values(AREA_ORDER).flat(), ...Object.keys(WORD_LIMITS), ...Object.keys(GENERAL_SELDOM)]) {
      expect(known.has(id), id).toBe(true);
    }
  });
  it("has no repeats within a list, and keeps general journals off the field lists", () => {
    for (const list of [GENERAL_ORDER, ...Object.values(AREA_ORDER)]) expect(new Set(list).size).toBe(list.length);
    for (const list of Object.values(AREA_ORDER)) for (const id of list) expect(GENERAL_ORDER).not.toContain(id);
  });
  it("puts every journal on at least one list, and takes areas from the field lists", () => {
    for (const j of JOURNALS) {
      if (j.scope === "general") expect(j.areas).toEqual([]);
      else expect(j.areas.length, j.id).toBeGreaterThan(0);
    }
    expect(findJournal(JOURNALS, "ling-phil")?.areas).toEqual(["language", "logic"]);
  });
  it("covers every field with at least two journals, and religion with ten", () => {
    for (const a of AREAS) expect(AREA_ORDER[a.id].length, a.id).toBeGreaterThanOrEqual(2);
    expect(AREA_ORDER.religion.length).toBeGreaterThanOrEqual(10);
  });
  it("records word limits only where checked, with their source", () => {
    expect(findJournal(JOURNALS, "analysis")?.limits?.max).toBe(4000);
    expect(findJournal(JOURNALS, "nous")?.limits).toBeUndefined();
    // Mind states no limit; the entry records that it was checked.
    expect(findJournal(JOURNALS, "mind")?.limits?.max).toBeUndefined();
    for (const [id, l] of Object.entries(WORD_LIMITS)) {
      expect(l.source, id).toMatch(/^https:\/\//);
      expect(l.checked, id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (l.min !== undefined && l.max !== undefined) expect(l.min, id).toBeLessThan(l.max);
    }
  });
  it("finds built-in and custom journals, and labels areas and statuses", () => {
    expect(findJournal(allJournals([custom(2)]), "c")?.name).toBe("C");
    expect(areaLabel("logic")).toBe("Logic and mathematics");
    expect(journalAreaLabels(["ancient", "history"])).toBe("History of philosophy");
    expect(journalAreaLabels(["ancient"])).toBe("Ancient");
    expect(statusLabel("revise")).toBe("Revise and resubmit");
  });
});

describe("prestige", () => {
  const j = (id: string) => findJournal(JOURNALS, id) as Journal;
  it("ranks journals on their lists", () => {
    expect(journalRanks(j("phil-review"))).toEqual([{ list: "general", position: 1, of: GENERAL_ORDER.length }]);
    expect(journalRanks(j("ppa"))).toEqual([
      { list: "ethics", position: 2, of: AREA_ORDER.ethics.length },
      { list: "political", position: 1, of: AREA_ORDER.political.length },
    ]);
    expect(journalRanks(custom(1))).toEqual([]);
  });
  it("scores the top general journal 1 and a field's top journal FIELD_TOP", () => {
    expect(journalPrestige(j("phil-review"))).toBe(1);
    expect(journalPrestige(j("ethics"))).toBe(FIELD_TOP);
    expect(journalPrestige(j("nous"))).toBeLessThan(1);
  });
  it("uses only the paper's fields when given", () => {
    expect(journalPrestige(j("ppa"))).toBe(FIELD_TOP);
    expect(journalPrestige(j("ppa"), ["ethics"])).toBeCloseTo(FIELD_TOP * (1 - 1 / AREA_ORDER.ethics.length));
    expect(journalPrestige(j("ethics"), ["feminist"])).toBe(0);
  });
  it("scores the user's journals by the level they gave", () => {
    expect(journalPrestige(custom(1))).toBeGreaterThan(journalPrestige(custom(2)));
    expect(journalPrestige(custom(2))).toBeGreaterThan(journalPrestige(custom(3)));
    expect(journalPrestige({ ...custom(1), tier: undefined })).toBe(journalPrestige(custom(2)));
  });
});

describe("suggestJournals", () => {
  const religion = paper({ areas: ["religion"], words: 9000 });

  it("balances prestige and field: the field's leaders first, then top general journals", () => {
    const top = ids(religion).slice(0, 4);
    expect(top.slice(0, 2)).toEqual(["faith-phil", "rel-studies"]);
    const ethics = paper({ areas: ["ethics"] });
    expect(ids(ethics).slice(0, 4)).toContain("phil-review");
  });
  it("leans on prestige or field as asked", () => {
    expect(ids(paper({ areas: ["ethics"] }), { ...DEFAULT_SUGGEST, weighting: "prestige" })[0]).toBe("phil-review");
    const byField = ids(religion, { ...DEFAULT_SUGGEST, weighting: "field" });
    const religionJournals = AREA_ORDER.religion.filter((id) => !PROFILES[id]?.specialist);
    expect(byField.slice(0, religionJournals.length).every((id) => religionJournals.includes(id))).toBe(true);
  });
  it("leaves out journals whose stated limits the paper's length falls outside", () => {
    expect(ids({ ...religion, words: 3800 })).toContain("analysis");
    expect(ids({ ...religion, words: 3800 })).not.toContain("philosophia-christi"); // 4,000 to 9,000
    expect(ids({ ...religion, words: 9500 })).not.toContain("ejpr");
    expect(ids({ ...religion, words: 9500 })).not.toContain("analysis");
    expect(ids({ ...religion, words: 20000 })).toContain("mind"); // no stated limit
    expect(ids({ ...religion, words: undefined })).toContain("analysis"); // no length given
  });
  it("lowers general journals in areas they seldom publish", () => {
    const at = (id: string, p: Paper) => suggestJournals(p, JOURNALS).find((s) => s.journal.id === id)!;
    expect(at("mind", religion).fit).toBeLessThan(at("mind", paper({ areas: ["mind"] })).fit);
    expect(at("mind", paper({ areas: ["religion", "ethics"] })).fit).toBe(at("mind", paper({ areas: ["ethics"] })).fit);
    expect(at("phil-studies", religion).fit).toBe(at("phil-studies", paper({ areas: ["mind"] })).fit);
  });
  it("ranks a journal on the paper's own fields", () => {
    const s = suggestJournals(paper({ areas: ["logic", "language"] }), JOURNALS);
    const lp = s.find((x) => x.journal.id === "ling-phil");
    expect(lp?.matched).toEqual(["language", "logic"]);
    // Fifth on the logic list but first on the language list: the better place counts.
    expect(lp?.prestige).toBe(FIELD_TOP);
  });
  it("leaves out listed and tried journals", () => {
    const p = paper({
      queue: ["jpl"],
      submissions: [{ id: "s", journalId: "rsl", history: [{ status: "under-review", on: "2026-01-01" }], feedback: "", notes: "" }],
    });
    expect(ids(p)).not.toContain("jpl");
    expect(ids(p)).not.toContain("rsl");
  });
  it("filters by kind and sorts ties by name", () => {
    expect(suggestJournals(paper(), JOURNALS, { ...DEFAULT_SUGGEST, scope: "general" }).every((x) => x.journal.scope === "general")).toBe(true);
    expect(suggestJournals(paper(), JOURNALS, { ...DEFAULT_SUGGEST, scope: "area" }).every((x) => x.journal.scope === "area")).toBe(true);
    const twins = [
      { ...custom(2), id: "b", name: "The Beta" },
      { ...custom(2), id: "a", name: "Alpha" },
    ];
    expect(suggestJournals(paper(), twins).map((x) => x.journal.id)).toEqual(["a", "b"]);
  });
  it("gives a paper with no areas general journals only", () => {
    const s = suggestJournals(paper({ areas: [] }), JOURNALS);
    expect(s.length).toBe(GENERAL_ORDER.length);
    expect(s.every((x) => x.journal.scope === "general")).toBe(true);
  });
});

describe("journals taken out of the suggestions", () => {
  it("lists removed journals last, and restores them to their place", () => {
    let d = addPaper(emptyData(), "p", { title: "T", areas: ["ethics"] });
    const before = suggestJournals(d.papers[0] as Paper, JOURNALS).map((s) => s.journal.id);
    d = removeSuggestion(d, "p", before[0] as string);
    expect(removeSuggestion(d, "p", before[0] as string)).toEqual(d);
    const after = suggestJournals(d.papers[0] as Paper, JOURNALS);
    expect(after.at(-1)).toMatchObject({ removed: true, journal: { id: before[0] } });
    expect(after.filter((s) => s.removed)).toHaveLength(1);
    d = restoreSuggestion(d, "p", before[0] as string);
    expect(suggestJournals(d.papers[0] as Paper, JOURNALS).map((s) => s.journal.id)).toEqual(before);
  });
  it("round-trips through export, and reads files without the field", () => {
    const d = removeSuggestion(addPaper(emptyData(), "p", { title: "T", areas: [] }), "p", "nous");
    expect(parseData(JSON.parse(serialize(d)))).toEqual({ ok: true, data: d });
    const raw = JSON.parse(serialize(d));
    delete raw.papers[0].removed;
    const r = parseData(raw);
    expect(r.ok && r.data.papers[0]?.removed).toEqual([]);
  });
});

describe("searching for a paper", () => {
  it("reaches journals outside the paper's areas, but not ones already listed or tried", () => {
    let d = addPaper(emptyData(), "p", { title: "T", areas: ["ethics"] });
    d = removeSuggestion(d, "p", "jhp");
    const p = d.papers[0] as Paper;
    const hits = searchForPaper(p, JOURNALS, "history of philosophy");
    expect(hits.map((h) => h.journal.id)).toContain("bjhp");
    expect(hits.find((h) => h.journal.id === "jhp")?.removed).toBe(true);
    const listed = searchForPaper({ ...p, queue: ["bjhp"] }, JOURNALS, "british journal history");
    expect(listed.map((h) => h.journal.id)).not.toContain("bjhp");
  });
});
