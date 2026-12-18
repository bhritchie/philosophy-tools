import { describe, expect, it } from "vitest";
import { type TrackerData, emptyData } from "./model";
import {
  PAPER_STATE_LABELS,
  TrackerError,
  activeSubmission,
  addCustomJournal,
  addPaper,
  currentStatus,
  daysBetween,
  daysWaiting,
  deleteSubmission,
  dequeue,
  enqueue,
  isIsoDate,
  isOverdue,
  reorderQueue,
  paperState,
  recordStatus,
  removeCustomJournal,
  removePaper,
  setArchived,
  setOverdueDays,
  submit,
  undoStatus,
  updatePaper,
  updateSubmissionText,
} from "./tracker";

function withListedPaper(): TrackerData {
  let d = addPaper(emptyData(), "p1", { title: "  Luck and Blame ", areas: ["ethics", "ethics"], words: 9000 });
  d = enqueue(d, "p1", "ethics");
  d = enqueue(d, "p1", "nous");
  d = enqueue(d, "p1", "utilitas");
  return d;
}
const paper = (d: TrackerData) => d.papers[0]!;

describe("dates", () => {
  it("accepts real calendar dates only", () => {
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026-2-3")).toBe(false);
  });
  it("counts days", () => {
    expect(daysBetween("2026-01-01", "2026-03-01")).toBe(59);
  });
});

describe("papers", () => {
  it("adds a paper with trimmed title and unique areas", () => {
    const d = withListedPaper();
    expect(paper(d)).toMatchObject({ title: "Luck and Blame", areas: ["ethics"], words: 9000, archived: false });
    expect(paperState(paper(d))).toBe("not-submitted");
  });
  it("rejects an empty title and a bad word count", () => {
    expect(() => addPaper(emptyData(), "p", { title: " ", areas: [] })).toThrow(TrackerError);
    expect(() => addPaper(emptyData(), "p", { title: "T", areas: [], words: 2.5 })).toThrow(/whole number/);
  });
  it("updates and clears the word count", () => {
    const d = updatePaper(withListedPaper(), "p1", { title: "Moral Luck", areas: ["ethics", "metaphysics"], notes: "n" });
    expect(paper(d)).toMatchObject({ title: "Moral Luck", areas: ["ethics", "metaphysics"], notes: "n" });
    expect(paper(d).words).toBeUndefined();
  });
  it("keeps a trimmed abstract, and drops an empty one", () => {
    let d = updatePaper(withListedPaper(), "p1", { title: "T", areas: [], abstract: "  An abstract. " });
    expect(paper(d).abstract).toBe("An abstract.");
    d = updatePaper(d, "p1", { title: "T", areas: [], abstract: " " });
    expect(paper(d)).not.toHaveProperty("abstract");
  });
  it("archives, unarchives and removes", () => {
    let d = setArchived(withListedPaper(), "p1", true);
    expect(paperState(paper(d))).toBe("archived");
    d = setArchived(d, "p1", false);
    expect(paperState(paper(d))).toBe("not-submitted");
    expect(removePaper(d, "p1").papers).toEqual([]);
    expect(() => removePaper(d, "nope")).toThrow(/no longer exists/);
  });
  it("leaves its input unchanged", () => {
    const d = withListedPaper();
    const before = JSON.stringify(d);
    submit(d, "p1", "s1", "2026-01-10");
    expect(JSON.stringify(d)).toBe(before);
  });
});

describe("the journal list", () => {
  it("refuses duplicates, moves and removes", () => {
    let d = withListedPaper();
    expect(() => enqueue(d, "p1", "nous")).toThrow(/already on the list/);
    d = reorderQueue(d, "p1", "nous", 0);
    expect(paper(d).queue).toEqual(["nous", "ethics", "utilitas"]);
    expect(reorderQueue(d, "p1", "nous", 0)).toEqual(d);
    expect(reorderQueue(d, "p1", "missing", 1)).toEqual(d);
    expect(paper(reorderQueue(d, "p1", "nous", 99)).queue).toEqual(["ethics", "utilitas", "nous"]);
    expect(paper(reorderQueue(d, "p1", "utilitas", -3)).queue).toEqual(["utilitas", "nous", "ethics"]);
    expect(paper(reorderQueue(d, "p1", "nous", 1)).queue).toEqual(["ethics", "nous", "utilitas"]);
    d = dequeue(d, "p1", "ethics");
    expect(paper(d).queue).toEqual(["nous", "utilitas"]);
  });
  it("refuses to submit from an empty list", () => {
    let d = addPaper(emptyData(), "p1", { title: "T", areas: [] });
    expect(paperState(paper(d))).toBe("not-submitted");
    expect(() => submit(d, "p1", "s1", "2026-01-01")).toThrow(/Add a journal/);
    d = enqueue(d, "p1", "mind");
    expect(() => submit(d, "p1", "s1", "2026-01-01", "nous")).toThrow(/isn’t on this paper’s list/);
  });
});

describe("working down the list", () => {
  it("submits to the top journal, takes rejection, and moves on", () => {
    let d = submit(withListedPaper(), "p1", "s1", "2026-01-10");
    expect(paper(d).queue).toEqual(["nous", "utilitas"]);
    expect(paperState(paper(d))).toBe("under-review");
    expect(daysWaiting(paper(d), "2026-02-09")).toBe(30);
    expect(() => submit(d, "p1", "s2", "2026-01-11")).toThrow(/already out for review/);

    d = recordStatus(d, "p1", "s1", "rejected", "2026-04-01");
    expect(paperState(paper(d))).toBe("ready");
    expect(daysWaiting(paper(d), "2026-04-02")).toBeUndefined();

    d = submit(d, "p1", "s2", "2026-04-05");
    expect(activeSubmission(paper(d))?.journalId).toBe("nous");
  });

  it("follows a revise-and-resubmit to acceptance", () => {
    let d = submit(withListedPaper(), "p1", "s1", "2026-01-10", "utilitas");
    expect(paper(d).queue).toEqual(["ethics", "nous"]);
    d = recordStatus(d, "p1", "s1", "revise", "2026-03-01");
    expect(paperState(paper(d))).toBe("revise");
    expect(daysWaiting(paper(d), "2026-03-10")).toBeUndefined();
    d = recordStatus(d, "p1", "s1", "resubmitted", "2026-05-01");
    expect(daysWaiting(paper(d), "2026-05-11")).toBe(10);
    d = recordStatus(d, "p1", "s1", "accepted", "2026-07-01");
    expect(paperState(paper(d))).toBe("accepted");
    expect(() => submit(d, "p1", "s2", "2026-08-01")).toThrow(/already been accepted/);
  });

  it("refuses transitions the rules don't allow and dates out of order", () => {
    const d = submit(withListedPaper(), "p1", "s1", "2026-01-10");
    expect(() => recordStatus(d, "p1", "s1", "resubmitted", "2026-02-01")).toThrow(/can’t become/);
    expect(() => recordStatus(d, "p1", "s1", "rejected", "2026-01-01")).toThrow(/can’t be before/);
    expect(() => recordStatus(d, "p1", "s1", "rejected", "soon")).toThrow(/isn’t a date/);
    expect(() => recordStatus(d, "p1", "nope", "rejected", "2026-02-01")).toThrow(/no longer exists/);
    const done = recordStatus(d, "p1", "s1", "desk-rejected", "2026-01-12");
    expect(() => recordStatus(done, "p1", "s1", "accepted", "2026-02-01")).toThrow(TrackerError);
  });

  it("won't submit an archived paper", () => {
    const d = setArchived(withListedPaper(), "p1", true);
    expect(() => submit(d, "p1", "s1", "2026-01-01")).toThrow(/Unarchive/);
  });

  it("flags overdue reviews", () => {
    const d = submit(withListedPaper(), "p1", "s1", "2026-01-01");
    expect(isOverdue(paper(d), "2026-05-01", 120)).toBe(false);
    expect(isOverdue(paper(d), "2026-05-02", 120)).toBe(true);
  });

  it("undoes a status change, but not when another submission is open", () => {
    let d = submit(withListedPaper(), "p1", "s1", "2026-01-10");
    expect(() => undoStatus(d, "p1", "s1")).toThrow(/Nothing to undo/);
    d = recordStatus(d, "p1", "s1", "rejected", "2026-02-01");
    const undone = undoStatus(d, "p1", "s1");
    expect(currentStatus(paper(undone).submissions[0]!)).toBe("under-review");
    d = submit(d, "p1", "s2", "2026-02-02");
    expect(() => undoStatus(d, "p1", "s1")).toThrow(/can’t be reopened/);
    expect(() => undoStatus(d, "p1", "x")).toThrow(/no longer exists/);
  });

  it("deletes a mistaken submission and puts its journal back on top", () => {
    let d = submit(withListedPaper(), "p1", "s1", "2026-01-10");
    d = deleteSubmission(d, "p1", "s1");
    expect(paper(d).submissions).toEqual([]);
    expect(paper(d).queue).toEqual(["ethics", "nous", "utilitas"]);
    expect(() => deleteSubmission(d, "p1", "s1")).toThrow(/no longer exists/);
  });

  it("stores feedback and notes", () => {
    let d = submit(withListedPaper(), "p1", "s1", "2026-01-10");
    d = updateSubmissionText(d, "p1", "s1", { feedback: "Referee 2: premise 2 is false." });
    d = updateSubmissionText(d, "p1", "s1", { notes: "Cite Smith." });
    expect(paper(d).submissions[0]).toMatchObject({ feedback: "Referee 2: premise 2 is false.", notes: "Cite Smith." });
    expect(() => updateSubmissionText(d, "p1", "x", {})).toThrow(/no longer exists/);
  });

  it("labels every state", () => {
    expect(Object.keys(PAPER_STATE_LABELS)).toHaveLength(7);
  });
});

describe("custom journals and settings", () => {
  it("adds and removes a journal of one's own", () => {
    let d = addCustomJournal(emptyData(), "c1", { name: " Local Review ", scope: "area", areas: ["logic"], tier: 3 });
    expect(d.customJournals[0]).toEqual({ id: "c1", name: "Local Review", scope: "area", areas: ["logic"], tier: 3, custom: true });
    d = addCustomJournal(d, "c2", { name: "Gen", scope: "general", areas: ["logic"], tier: 2 });
    expect(d.customJournals[1]?.areas).toEqual([]);
    expect(() => addCustomJournal(d, "c3", { name: "", scope: "general", areas: [], tier: 2 })).toThrow(/needs a name/);
    expect(() => addCustomJournal(d, "c3", { name: "X", scope: "area", areas: [], tier: 2 })).toThrow(/at least one area/);
    d = addPaper(d, "p1", { title: "T", areas: [] });
    d = enqueue(d, "p1", "c1");
    expect(() => removeCustomJournal(d, "c1")).toThrow(/uses that journal/);
    expect(removeCustomJournal(d, "c2").customJournals.map((j) => j.id)).toEqual(["c1"]);
  });
  it("sets the overdue threshold within bounds", () => {
    expect(setOverdueDays(emptyData(), 90).settings.overdueDays).toBe(90);
    expect(() => setOverdueDays(emptyData(), 0)).toThrow(TrackerError);
  });
});
