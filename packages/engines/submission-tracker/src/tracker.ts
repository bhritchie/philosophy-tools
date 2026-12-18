import { cleanUrl } from "./journals";
import {
  type AreaId,
  type IsoDate,
  type Journal,
  NEXT_STATUSES,
  type Paper,
  type Status,
  type Submission,
  TODO_MAX,
  type Todo,
  type TrackerData,
  type ShortPapers,
  type Tier,
  isFinal,
} from "./model";

/** An operation the rules don't allow, with a message fit to show the user. */
export class TrackerError extends Error {
  override name = "TrackerError";
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function assertDate(value: string): void {
  if (!isIsoDate(value)) throw new TrackerError(`“${value}” isn’t a date (use YYYY-MM-DD).`);
}

/** Whole days from one date to another. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

// --- Reading ---------------------------------------------------------------

export function currentStatus(s: Submission): Status {
  return (s.history[s.history.length - 1] as Submission["history"][number]).status;
}

/** The paper's open submission, if any. At most one exists. */
export function activeSubmission(p: Paper): Submission | undefined {
  return p.submissions.find((s) => !isFinal(currentStatus(s)));
}

export type PaperState =
  | "archived"
  | "accepted"
  | "under-review"
  | "revise"
  | "resubmitted"
  /** Never submitted. */
  | "not-submitted"
  /** Last submission ended without acceptance; nothing open now. */
  | "ready";

export function paperState(p: Paper): PaperState {
  if (p.archived) return "archived";
  if (p.submissions.some((s) => currentStatus(s) === "accepted")) return "accepted";
  const active = activeSubmission(p);
  if (active) return currentStatus(active) as "under-review" | "revise" | "resubmitted";
  return p.submissions.length === 0 ? "not-submitted" : "ready";
}

export const PAPER_STATE_LABELS: Record<PaperState, string> = {
  archived: "Archived",
  accepted: "Accepted",
  "under-review": "Under review",
  revise: "Revising",
  resubmitted: "Resubmitted",
  "not-submitted": "Not yet submitted",
  ready: "Ready for the next journal",
};

/**
 * Days the paper has been waiting on a journal: since the submission or the
 * resubmission that started the current review. Undefined when not under review.
 */
export function daysWaiting(p: Paper, today: IsoDate): number | undefined {
  const s = activeSubmission(p);
  if (!s) return undefined;
  const last = s.history[s.history.length - 1] as Submission["history"][number];
  if (last.status === "revise") return undefined;
  return daysBetween(last.on, today);
}

export function isOverdue(p: Paper, today: IsoDate, overdueDays: number): boolean {
  const d = daysWaiting(p, today);
  return d !== undefined && d > overdueDays;
}

/** Journals this paper has already been sent to. */
export function triedJournals(p: Paper): Set<string> {
  return new Set(p.submissions.map((s) => s.journalId));
}

// --- Changing --------------------------------------------------------------
// Every operation returns a new TrackerData and leaves its input unchanged.

function getPaper(data: TrackerData, paperId: string): Paper {
  const p = data.papers.find((x) => x.id === paperId);
  if (!p) throw new TrackerError("That paper no longer exists.");
  return p;
}

function withPaper(data: TrackerData, paperId: string, change: (p: Paper) => Paper): TrackerData {
  const p = getPaper(data, paperId);
  return { ...data, papers: data.papers.map((x) => (x === p ? change(p) : x)) };
}

export interface PaperFields {
  title: string;
  areas: AreaId[];
  words?: number;
  abstract?: string;
  notes?: string;
}

function cleanFields(f: PaperFields): Pick<Paper, "title" | "areas" | "words" | "notes" | "abstract"> {
  const title = f.title.trim();
  if (!title) throw new TrackerError("A paper needs a title.");
  if (f.words !== undefined && (!Number.isInteger(f.words) || f.words <= 0)) {
    throw new TrackerError("The word count must be a whole number above zero.");
  }
  const out: Pick<Paper, "title" | "areas" | "words" | "notes" | "abstract"> = {
    title,
    areas: [...new Set(f.areas)],
    notes: f.notes ?? "",
  };
  if (f.words !== undefined) out.words = f.words;
  const abstract = f.abstract?.trim();
  if (abstract) out.abstract = abstract;
  return out;
}

export function addPaper(data: TrackerData, id: string, fields: PaperFields): TrackerData {
  const paper: Paper = { id, ...cleanFields(fields), archived: false, queue: [], submissions: [], todos: [], removed: [] };
  return { ...data, papers: [...data.papers, paper] };
}

export function updatePaper(data: TrackerData, paperId: string, fields: PaperFields): TrackerData {
  const clean = cleanFields(fields);
  return withPaper(data, paperId, (p) => {
    const next: Paper = { ...p, ...clean };
    if (clean.words === undefined) delete next.words;
    if (clean.abstract === undefined) delete next.abstract;
    return next;
  });
}

export function setArchived(data: TrackerData, paperId: string, archived: boolean): TrackerData {
  return withPaper(data, paperId, (p) => ({ ...p, archived }));
}

export function removePaper(data: TrackerData, paperId: string): TrackerData {
  getPaper(data, paperId);
  return { ...data, papers: data.papers.filter((p) => p.id !== paperId) };
}

/** Adds a journal to the end of the paper's list. */
export function enqueue(data: TrackerData, paperId: string, journalId: string): TrackerData {
  return withPaper(data, paperId, (p) => {
    if (p.queue.includes(journalId)) throw new TrackerError("That journal is already on the list.");
    return { ...p, queue: [...p.queue, journalId] };
  });
}

export function dequeue(data: TrackerData, paperId: string, journalId: string): TrackerData {
  return withPaper(data, paperId, (p) => ({ ...p, queue: p.queue.filter((j) => j !== journalId) }));
}

/** Moves a listed journal up (-1) or down (+1); does nothing at either end. */
/** Move a listed journal to position `toIndex` (0-based, clamped to the list). */
export function reorderQueue(data: TrackerData, paperId: string, journalId: string, toIndex: number): TrackerData {
  return withPaper(data, paperId, (p) => {
    const from = p.queue.indexOf(journalId);
    if (from < 0) return p;
    const to = Math.max(0, Math.min(p.queue.length - 1, Math.trunc(toIndex)));
    if (to === from) return p;
    const queue = p.queue.filter((id) => id !== journalId);
    queue.splice(to, 0, journalId);
    return { ...p, queue };
  });
}

/**
 * Sends the paper to a journal on its list (the first one by default),
 * taking it off the list. Only one submission can be open at a time.
 */
export function submit(
  data: TrackerData,
  paperId: string,
  submissionId: string,
  on: IsoDate,
  journalId?: string,
): TrackerData {
  assertDate(on);
  return withPaper(data, paperId, (p) => {
    if (p.archived) throw new TrackerError("Unarchive the paper before submitting it.");
    if (paperState(p) === "accepted") throw new TrackerError("This paper has already been accepted.");
    const open = activeSubmission(p);
    if (open) throw new TrackerError("This paper is already out for review. Record that decision first.");
    const target = journalId ?? p.queue[0];
    if (!target) throw new TrackerError("Add a journal to the list first.");
    if (!p.queue.includes(target)) throw new TrackerError("That journal isn’t on this paper’s list.");
    const submission: Submission = {
      id: submissionId,
      journalId: target,
      history: [{ status: "under-review", on }],
      feedback: "",
      notes: "",
    };
    return { ...p, queue: p.queue.filter((j) => j !== target), submissions: [...p.submissions, submission] };
  });
}

/** Records a decision or other change on a submission, following NEXT_STATUSES. */
export function recordStatus(
  data: TrackerData,
  paperId: string,
  submissionId: string,
  status: Status,
  on: IsoDate,
): TrackerData {
  assertDate(on);
  return withPaper(data, paperId, (p) => {
    const s = p.submissions.find((x) => x.id === submissionId);
    if (!s) throw new TrackerError("That submission no longer exists.");
    const now = currentStatus(s);
    if (!NEXT_STATUSES[now].includes(status)) {
      throw new TrackerError(`A submission that is “${now}” can’t become “${status}”.`);
    }
    const last = s.history[s.history.length - 1] as Submission["history"][number];
    if (on < last.on) throw new TrackerError(`The date can’t be before ${last.on}.`);
    const next: Submission = { ...s, history: [...s.history, { status, on }] };
    return { ...p, submissions: p.submissions.map((x) => (x === s ? next : x)) };
  });
}

/** Removes the last status change, to fix a mistake. A submission's first event can't be undone this way. */
export function undoStatus(data: TrackerData, paperId: string, submissionId: string): TrackerData {
  return withPaper(data, paperId, (p) => {
    const s = p.submissions.find((x) => x.id === submissionId);
    if (!s) throw new TrackerError("That submission no longer exists.");
    if (s.history.length < 2) throw new TrackerError("Nothing to undo; delete the submission instead.");
    const reopened = isFinal(currentStatus(s));
    if (reopened && p.submissions.some((x) => x !== s && !isFinal(currentStatus(x)))) {
      throw new TrackerError("Another submission of this paper is open, so this one can’t be reopened.");
    }
    const next: Submission = { ...s, history: s.history.slice(0, -1) };
    return { ...p, submissions: p.submissions.map((x) => (x === s ? next : x)) };
  });
}

/** Deletes a submission entered by mistake and puts its journal back at the top of the list. */
export function deleteSubmission(data: TrackerData, paperId: string, submissionId: string): TrackerData {
  return withPaper(data, paperId, (p) => {
    const s = p.submissions.find((x) => x.id === submissionId);
    if (!s) throw new TrackerError("That submission no longer exists.");
    const submissions = p.submissions.filter((x) => x !== s);
    const stillTried = submissions.some((x) => x.journalId === s.journalId);
    const queue = stillTried || p.queue.includes(s.journalId) ? p.queue : [s.journalId, ...p.queue];
    // To-dos it prompted stay, without the link.
    const todos = p.todos.map((t) => (t.submissionId === submissionId ? withoutSource(t) : t));
    return { ...p, submissions, queue, todos };
  });
}

export function updateSubmissionText(
  data: TrackerData,
  paperId: string,
  submissionId: string,
  text: { feedback?: string; notes?: string },
): TrackerData {
  return withPaper(data, paperId, (p) => {
    const s = p.submissions.find((x) => x.id === submissionId);
    if (!s) throw new TrackerError("That submission no longer exists.");
    return { ...p, submissions: p.submissions.map((x) => (x === s ? { ...s, ...text } : x)) };
  });
}

export interface JournalFields {
  name: string;
  scope: "general" | "area";
  areas: AreaId[];
  /** Prestige: 1 high, 2 middle, 3 lower. */
  tier: Tier;
  short?: ShortPapers;
  /** Its web page, optional. */
  url?: string;
}

export function addCustomJournal(data: TrackerData, id: string, fields: JournalFields): TrackerData {
  const name = fields.name.trim();
  if (!name) throw new TrackerError("A journal needs a name.");
  if (fields.scope === "area" && fields.areas.length === 0) {
    throw new TrackerError("Pick at least one area, or mark the journal as general.");
  }
  const journal: Journal = {
    id,
    name,
    scope: fields.scope,
    areas: fields.scope === "general" ? [] : [...new Set(fields.areas)],
    tier: fields.tier,
    custom: true,
  };
  if (fields.short) journal.short = fields.short;
  if (fields.url?.trim()) {
    const url = cleanUrl(fields.url);
    if (!url) throw new TrackerError("That web address doesn’t look right.");
    journal.url = url;
  }
  return { ...data, customJournals: [...data.customJournals, journal] };
}

/** Removes a journal the user added, unless a paper has been sent there or lists it. */
export function removeCustomJournal(data: TrackerData, id: string): TrackerData {
  if (data.papers.some((p) => p.queue.includes(id) || p.submissions.some((s) => s.journalId === id))) {
    throw new TrackerError("A paper uses that journal, so it can’t be removed.");
  }
  return { ...data, customJournals: data.customJournals.filter((j) => j.id !== id) };
}

export function setOverdueDays(data: TrackerData, days: number): TrackerData {
  if (!Number.isInteger(days) || days < 1 || days > 3650) {
    throw new TrackerError("Choose a whole number of days between 1 and 3650.");
  }
  return { ...data, settings: { ...data.settings, overdueDays: days } };
}

// To-dos ------------------------------------------------------------------

function withoutSource(t: Todo): Todo {
  const { submissionId: _gone, ...rest } = t;
  return rest;
}

function cleanTodoText(text: string): string {
  const t = text.trim();
  if (!t) throw new TrackerError("Write something to do.");
  if (t.length > TODO_MAX) throw new TrackerError(`Keep a to-do under ${TODO_MAX} characters.`);
  return t;
}

/** The submission a new to-do comes from by default: the latest one, whether open or decided. */
export function defaultTodoSource(p: Paper): string | undefined {
  return p.submissions.at(-1)?.id;
}

export function openTodoCount(p: Paper): number {
  return p.todos.filter((t) => !t.done).length;
}

/**
 * Add an open to-do after the other open ones. `from` names the submission it
 * comes from: leave it out for the default, or pass null for none.
 */
export function addTodo(
  data: TrackerData,
  paperId: string,
  todoId: string,
  text: string,
  on: IsoDate,
  from?: string | null,
): TrackerData {
  assertDate(on);
  const clean = cleanTodoText(text);
  return withPaper(data, paperId, (p) => {
    const source = from === undefined ? defaultTodoSource(p) : from;
    if (source != null && !p.submissions.some((s) => s.id === source)) {
      throw new TrackerError("That submission no longer exists.");
    }
    const todo: Todo = { id: todoId, text: clean, done: false, createdOn: on };
    if (source != null) todo.submissionId = source;
    const open = p.todos.filter((x) => !x.done);
    const done = p.todos.filter((x) => x.done);
    return { ...p, todos: [...open, todo, ...done] };
  });
}

function withTodo(data: TrackerData, paperId: string, todoId: string, change: (t: Todo, p: Paper) => Todo[]): TrackerData {
  return withPaper(data, paperId, (p) => {
    const t = p.todos.find((x) => x.id === todoId);
    if (!t) return p;
    return { ...p, todos: p.todos.flatMap((x) => (x === t ? change(t, p) : [x])) };
  });
}

export function editTodo(data: TrackerData, paperId: string, todoId: string, text: string): TrackerData {
  const clean = cleanTodoText(text);
  return withTodo(data, paperId, todoId, (t) => [{ ...t, text: clean }]);
}

/** Tick or untick. An unticked item goes back to the end of the open ones. */
export function setTodoDone(data: TrackerData, paperId: string, todoId: string, done: boolean, on: IsoDate): TrackerData {
  assertDate(on);
  return withPaper(data, paperId, (p) => {
    const t = p.todos.find((x) => x.id === todoId);
    if (!t || t.done === done) return p;
    const { doneOn: _old, ...rest } = t;
    const changed: Todo = done ? { ...rest, done, doneOn: on } : { ...rest, done };
    const others = p.todos.filter((x) => x !== t);
    const open = others.filter((x) => !x.done);
    const ticked = others.filter((x) => x.done);
    return { ...p, todos: [...open, changed, ...ticked] };
  });
}

export function removeTodo(data: TrackerData, paperId: string, todoId: string): TrackerData {
  return withTodo(data, paperId, todoId, () => []);
}

export function clearDoneTodos(data: TrackerData, paperId: string): TrackerData {
  return withPaper(data, paperId, (p) => ({ ...p, todos: p.todos.filter((t) => !t.done) }));
}

/** Move an open to-do to position `toIndex` among the open ones (clamped). */
export function reorderTodos(data: TrackerData, paperId: string, todoId: string, toIndex: number): TrackerData {
  return withPaper(data, paperId, (p) => {
    const open = p.todos.filter((t) => !t.done);
    const from = open.findIndex((t) => t.id === todoId);
    if (from < 0) return p;
    const to = Math.max(0, Math.min(open.length - 1, Math.trunc(toIndex)));
    if (to === from) return p;
    const moving = open[from] as Todo;
    const rest = open.filter((t) => t !== moving);
    rest.splice(to, 0, moving);
    return { ...p, todos: [...rest, ...p.todos.filter((t) => t.done)] };
  });
}

// Suggestions taken out ---------------------------------------------------

/** Take a journal out of this paper's suggestions. */
export function removeSuggestion(data: TrackerData, paperId: string, journalId: string): TrackerData {
  return withPaper(data, paperId, (p) => (p.removed.includes(journalId) ? p : { ...p, removed: [...p.removed, journalId] }));
}

/** Put a removed journal back among the suggestions. */
export function restoreSuggestion(data: TrackerData, paperId: string, journalId: string): TrackerData {
  return withPaper(data, paperId, (p) => ({ ...p, removed: p.removed.filter((id) => id !== journalId) }));
}
