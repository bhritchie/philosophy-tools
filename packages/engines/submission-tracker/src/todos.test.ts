import { describe, expect, it } from "vitest";
import { JOURNALS } from "./journals";
import { type Paper, type TrackerData, emptyData } from "./model";
import { parseData, serialize, toCsv } from "./storage";
import {
  addPaper,
  addTodo,
  clearDoneTodos,
  defaultTodoSource,
  deleteSubmission,
  editTodo,
  enqueue,
  openTodoCount,
  recordStatus,
  removeTodo,
  reorderTodos,
  setTodoDone,
  submit,
} from "./tracker";

const paper = (d: TrackerData): Paper => d.papers[0] as Paper;
const texts = (d: TrackerData) => paper(d).todos.map((t) => t.text);

function atNous(): TrackerData {
  let d = addPaper(emptyData(), "p", { title: "Frege on Assertion", areas: ["language"] });
  d = enqueue(d, "p", "ethics");
  d = enqueue(d, "p", "nous");
  d = submit(d, "p", "s1", "2026-01-10");
  d = recordStatus(d, "p", "s1", "rejected", "2026-03-01");
  d = submit(d, "p", "s2", "2026-03-10");
  return recordStatus(d, "p", "s2", "revise", "2026-06-01");
}

describe("adding to-dos", () => {
  it("links a new item to the latest submission by default", () => {
    const d = addTodo(atNous(), "p", "t1", "  Answer R2 on premise 2 ", "2026-06-02");
    expect(paper(d).todos).toEqual([
      { id: "t1", text: "Answer R2 on premise 2", done: false, createdOn: "2026-06-02", submissionId: "s2" },
    ]);
  });
  it("can come from an earlier submission, or none", () => {
    let d = addTodo(atNous(), "p", "t1", "Shorten the intro", "2026-06-02", "s1");
    d = addTodo(d, "p", "t2", "Cut section 4", "2026-06-02", null);
    expect(paper(d).todos.map((t) => t.submissionId)).toEqual(["s1", undefined]);
  });
  it("has no default before the first submission", () => {
    const d = addTodo(addPaper(emptyData(), "p", { title: "T", areas: [] }), "p", "t1", "Cut section 4", "2026-01-01");
    expect(defaultTodoSource(paper(d))).toBeUndefined();
    expect(paper(d).todos[0]?.submissionId).toBeUndefined();
  });
  it("refuses empty or long text and unknown submissions", () => {
    const d = atNous();
    expect(() => addTodo(d, "p", "t", "   ", "2026-06-02")).toThrow("Write something to do.");
    expect(() => addTodo(d, "p", "t", "x".repeat(501), "2026-06-02")).toThrow(/under 500 characters/);
    expect(() => addTodo(d, "p", "t", "Fine", "2026-06-02", "nope")).toThrow(/no longer exists/);
    expect(() => addTodo(d, "p", "t", "Fine", "June")).toThrow();
  });
  it("puts new items after the open ones and before the done ones", () => {
    let d = addTodo(atNous(), "p", "a", "A", "2026-06-02");
    d = setTodoDone(d, "p", "a", true, "2026-06-03");
    d = addTodo(d, "p", "b", "B", "2026-06-04");
    expect(texts(d)).toEqual(["B", "A"]);
  });
});

describe("working through to-dos", () => {
  function three(): TrackerData {
    let d = atNous();
    for (const t of ["A", "B", "C"]) d = addTodo(d, "p", t, t, "2026-06-02");
    return d;
  }
  it("ticks and unticks, keeping the done date only while ticked", () => {
    let d = setTodoDone(three(), "p", "A", true, "2026-12-17");
    expect(texts(d)).toEqual(["B", "C", "A"]);
    expect(paper(d).todos[2]).toMatchObject({ done: true, doneOn: "2026-12-17" });
    expect(openTodoCount(paper(d))).toBe(2);
    expect(setTodoDone(d, "p", "A", true, "2026-12-18")).toEqual(d);
    d = setTodoDone(d, "p", "A", false, "2026-12-18");
    expect(texts(d)).toEqual(["B", "C", "A"]);
    expect(paper(d).todos[2]).not.toHaveProperty("doneOn");
    expect(openTodoCount(paper(d))).toBe(3);
  });
  it("edits, removes and clears done items", () => {
    let d = editTodo(three(), "p", "B", " B, better ");
    expect(texts(d)).toEqual(["A", "B, better", "C"]);
    expect(() => editTodo(d, "p", "B", "")).toThrow("Write something to do.");
    d = removeTodo(d, "p", "A");
    d = setTodoDone(d, "p", "C", true, "2026-12-17");
    d = clearDoneTodos(d, "p");
    expect(texts(d)).toEqual(["B, better"]);
  });
  it("reorders open items, clamped, and ignores unknown or done ones", () => {
    let d = reorderTodos(three(), "p", "C", 0);
    expect(texts(d)).toEqual(["C", "A", "B"]);
    d = reorderTodos(d, "p", "C", 9);
    expect(texts(d)).toEqual(["A", "B", "C"]);
    expect(reorderTodos(d, "p", "A", 0)).toEqual(d);
    expect(reorderTodos(d, "p", "nope", 1)).toEqual(d);
    d = setTodoDone(d, "p", "A", true, "2026-12-17");
    expect(reorderTodos(d, "p", "A", 0)).toEqual(d);
    expect(editTodo(d, "p", "nope", "x")).toEqual(d);
  });
  it("keeps to-dos when their submission is deleted, without the link", () => {
    let d = addTodo(atNous(), "p", "t", "Answer R2", "2026-06-02");
    d = deleteSubmission(d, "p", "s2");
    expect(paper(d).todos).toEqual([{ id: "t", text: "Answer R2", done: false, createdOn: "2026-06-02" }]);
  });
});

describe("saving to-dos", () => {
  it("round-trips through export and import", () => {
    let d = addTodo(atNous(), "p", "t1", "Answer R2", "2026-06-02");
    d = setTodoDone(d, "p", "t1", true, "2026-06-05");
    const back = parseData(JSON.parse(serialize(d)));
    expect(back).toEqual({ ok: true, data: d });
  });
  it("reads older files with no to-dos, and drops links to missing submissions", () => {
    const raw = JSON.parse(serialize(atNous()));
    delete raw.papers[0].todos;
    const old = parseData(raw);
    expect(old.ok && old.data.papers[0]?.todos).toEqual([]);
    raw.papers[0].todos = [{ id: "t", text: "X", done: false, createdOn: "2026-06-02", submissionId: "gone", doneOn: "2026-06-03" }];
    const r = parseData(raw);
    expect(r.ok && r.data.papers[0]?.todos).toEqual([{ id: "t", text: "X", done: false, createdOn: "2026-06-02" }]);
  });
  it("rejects malformed to-dos", () => {
    const raw = JSON.parse(serialize(atNous()));
    for (const bad of [{ id: "t", text: "", done: false, createdOn: "2026-06-02" }, { id: "t", text: "X", createdOn: "2026-06-02" }, { id: "t", text: "X", done: true, createdOn: "soon" }]) {
      raw.papers[0].todos = [bad];
      expect(parseData(raw).ok).toBe(false);
    }
  });
  it("counts open to-dos in the CSV", () => {
    const d = addTodo(atNous(), "p", "t1", "Answer R2", "2026-06-02");
    expect(toCsv(d, JOURNALS).split("\r\n")[1]?.endsWith(",1,")).toBe(true);
  });
});
