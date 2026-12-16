import { describe, expect, it } from "vitest";
import { JOURNALS, allJournals, findJournal } from "./journals";
import { AREAS, type Paper, areaLabel, statusLabel } from "./model";
import { suggestJournals } from "./suggest";

function paper(overrides: Partial<Paper> = {}): Paper {
  return { id: "p", title: "T", areas: ["logic"], notes: "", archived: false, queue: [], submissions: [], ...overrides };
}

describe("journal directory", () => {
  it("has unique ids and valid areas", () => {
    const ids = JOURNALS.map((j) => j.id);
    expect(new Set(ids).size).toBe(ids.length);
    const areaIds = new Set<string>(AREAS.map((a) => a.id));
    for (const j of JOURNALS) {
      if (j.scope === "general") expect(j.areas).toEqual([]);
      else expect(j.areas.length).toBeGreaterThan(0);
      for (const a of j.areas) expect(areaIds.has(a)).toBe(true);
    }
  });
  it("covers every area with at least two journals", () => {
    for (const a of AREAS) expect(JOURNALS.filter((j) => j.areas.includes(a.id)).length).toBeGreaterThanOrEqual(2);
  });
  it("has a fair spread of philosophy of religion journals", () => {
    const religion = JOURNALS.filter((j) => j.areas.includes("religion"));
    expect(religion.length).toBeGreaterThanOrEqual(10);
    for (const tier of [1, 2, 3]) expect(religion.some((j) => j.tier === tier)).toBe(true);
  });
  it("finds built-in and custom journals", () => {
    const custom = [{ id: "c", name: "C", scope: "general" as const, areas: [], tier: 3 as const, custom: true }];
    expect(findJournal(allJournals(custom), "c")?.name).toBe("C");
    expect(findJournal(JOURNALS, "mind")?.name).toBe("Mind");
  });
  it("labels areas and statuses", () => {
    expect(areaLabel("logic")).toBe("Logic and mathematics");
    expect(statusLabel("revise")).toBe("Revise and resubmit");
  });
});

describe("suggestJournals", () => {
  it("puts tier 1 first, and area journals before general ones within a tier", () => {
    const s = suggestJournals(paper(), JOURNALS);
    const tier1 = s.filter((x) => x.journal.tier === 1);
    expect(tier1[0]?.journal.scope).toBe("area");
    expect(tier1.map((x) => x.journal.id)).toContain("jpl");
    expect(tier1.map((x) => x.journal.id)).toContain("mind");
    expect(s.map((x) => x.journal.id)).not.toContain("ethics");
    const tiers = s.map((x) => x.journal.tier);
    expect([...tiers].sort()).toEqual(tiers);
  });
  it("ranks journals matching more of the paper's areas higher", () => {
    const s = suggestJournals(paper({ areas: ["logic", "language"] }), JOURNALS);
    expect(s[0]?.journal.id).toBe("ling-phil");
    expect(s[0]?.matched).toEqual(["language", "logic"]);
  });
  it("leaves out listed and tried journals", () => {
    const p = paper({
      queue: ["jpl"],
      submissions: [{ id: "s", journalId: "rsl", history: [{ status: "under-review", on: "2026-01-01" }], feedback: "", notes: "" }],
    });
    const ids = suggestJournals(p, JOURNALS).map((x) => x.journal.id);
    expect(ids).not.toContain("jpl");
    expect(ids).not.toContain("rsl");
  });
  it("filters by tier and kind", () => {
    const fromTwo = suggestJournals(paper(), JOURNALS, { fromTier: 2, scope: "both" });
    expect(fromTwo.every((x) => x.journal.tier >= 2)).toBe(true);
    const general = suggestJournals(paper(), JOURNALS, { fromTier: 1, scope: "general" });
    expect(general.every((x) => x.journal.scope === "general")).toBe(true);
    const area = suggestJournals(paper(), JOURNALS, { fromTier: 3, scope: "area" });
    expect(area.map((x) => x.journal.id)).toEqual(["ajl", "logique-analyse"]);
  });
  it("gives a paper with no areas general journals only", () => {
    const s = suggestJournals(paper({ areas: [] }), JOURNALS);
    expect(s.length).toBeGreaterThan(0);
    expect(s.every((x) => x.journal.scope === "general")).toBe(true);
  });
});
