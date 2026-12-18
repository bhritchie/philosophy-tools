import { describe, expect, it } from "vitest";
import { JOURNALS } from "./journals";
import { emptyData } from "./model";
import { parseData, parseJson, serialize, toCsv } from "./storage";
import { addCustomJournal, addPaper, enqueue, recordStatus, submit, updateSubmissionText } from "./tracker";

function sample() {
  let d = addPaper(emptyData(), "p1", { title: "Luck, \"Blame\"", areas: ["ethics"], words: 8000 });
  d = enqueue(d, "p1", "ethics");
  d = submit(d, "p1", "s1", "2026-01-10");
  d = recordStatus(d, "p1", "s1", "rejected", "2026-03-01");
  d = updateSubmissionText(d, "p1", "s1", { feedback: "Line one\nline two" });
  d = addPaper(d, "p2", { title: "Unsent", areas: [] });
  d = addCustomJournal(d, "c1", { name: "Mine", scope: "area", areas: ["ethics"], tier: 3 });
  return d;
}

describe("parseJson and serialize", () => {
  it("round-trips", () => {
    const d = sample();
    expect(parseJson(serialize(d))).toEqual({ ok: true, data: d });
  });
  it("reads an abstract, and leaves out an empty one", () => {
    const r = parseData({ schemaVersion: 1, papers: [{ id: "a", title: "A", abstract: " Text " }, { id: "b", title: "B", abstract: "" }] });
    expect(r.ok && r.data.papers.map((p) => p.abstract)).toEqual(["Text", undefined]);
  });
  it("treats nothing stored as empty data", () => {
    expect(parseJson(null)).toEqual({ ok: true, data: emptyData() });
  });
  it("rejects bad JSON and the wrong version", () => {
    expect(parseJson("{oops")).toEqual({ ok: false, error: "The file isn’t valid JSON." });
    expect(parseData({ schemaVersion: 2 })).toMatchObject({ ok: false, error: expect.stringMatching(/version 2/) });
    expect(parseData([])).toMatchObject({ ok: false });
  });
  it("fills defaults for missing optional parts and drops unknown areas", () => {
    const r = parseData({ schemaVersion: 1, papers: [{ id: "a", title: "A", areas: ["ethics", "astrology"], words: -3 }] });
    expect(r).toEqual({
      ok: true,
      data: {
        schemaVersion: 1,
        papers: [{ id: "a", title: "A", areas: ["ethics"], notes: "", archived: false, queue: [], submissions: [], todos: [], removed: [] }],
        customJournals: [],
        settings: { overdueDays: 120 },
      },
    });
  });
  it("rejects malformed papers, submissions and journals", () => {
    const bad = [
      { schemaVersion: 1, papers: [{ id: 1, title: "A" }] },
      { schemaVersion: 1, papers: "no" },
      { schemaVersion: 1, papers: [{ id: "a", title: "A", submissions: [{ id: "s", journalId: "j", history: [] }] }] },
      { schemaVersion: 1, papers: [{ id: "a", title: "A", submissions: [{ id: "s", journalId: "j", history: [{ status: "maybe", on: "2026-01-01" }] }] }] },
      { schemaVersion: 1, papers: [{ id: "a", title: "A", submissions: [{ id: "s", journalId: "j", history: [{ status: "under-review", on: "Jan 1" }] }] }] },
      { schemaVersion: 1, papers: [{ id: "a", title: "A", submissions: [{ id: "s", journalId: "j", history: [{ status: "under-review", on: "2026-01-01" }], feedback: 3 }] }] },
      {
        schemaVersion: 1,
        papers: [
          {
            id: "a",
            title: "A",
            submissions: [
              { id: "s", journalId: "j", history: [{ status: "under-review", on: "2026-01-01" }] },
              { id: "t", journalId: "k", history: [{ status: "under-review", on: "2026-01-02" }] },
            ],
          },
        ],
      },
      { schemaVersion: 1, papers: [{ id: "a", title: "A" }, { id: "a", title: "B" }] },
      { schemaVersion: 1, customJournals: [{ id: "c", name: "C", tier: 4 }] },
      { schemaVersion: 1, settings: "x" },
    ];
    for (const b of bad) expect(parseData(b).ok, JSON.stringify(b)).toBe(false);
  });
  it("reads a general custom journal and a custom overdue setting", () => {
    const r = parseData({
      schemaVersion: 1,
      customJournals: [{ id: "c", name: "C", tier: 2, scope: "general", areas: ["ethics"] }],
      settings: { overdueDays: 60 },
    });
    expect(r.ok && r.data.customJournals[0]).toEqual({ id: "c", name: "C", scope: "general", areas: [], tier: 2, custom: true });
    expect(r.ok && r.data.settings.overdueDays).toBe(60);
  });
});

describe("toCsv", () => {
  it("writes one row per submission and quotes awkward cells", () => {
    const csv = toCsv(sample(), JOURNALS);
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe("Paper,Areas,Words,Journal,Submitted,Status,Status date,Feedback,Notes,Open to-dos,Abstract");
    expect(lines[1]).toBe('"Luck, ""Blame""",ethics,8000,Ethics,2026-01-10,Rejected,2026-03-01,"Line one\nline two",,0,');
    expect(csv).toContain("Unsent,,,,,,,,");
  });
  it("falls back to the journal id when the journal is unknown", () => {
    let d = addPaper(emptyData(), "p", { title: "T", areas: [] });
    d = enqueue(d, "p", "gone");
    d = submit(d, "p", "s", "2026-01-01");
    expect(toCsv(d, JOURNALS)).toContain("T,,,gone,2026-01-01,Under review,2026-01-01,,");
  });
});
