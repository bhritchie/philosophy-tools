import {
  type AreaId,
  type IsoDate,
  type Journal,
  NEXT_STATUSES,
  type Paper,
  type Status,
  type Submission,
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
  /** Last submission ended without acceptance; journals remain on the list. */
  | "ready"
  /** Nothing open and nothing left on the list. */
  | "list-empty";

export function paperState(p: Paper): PaperState {
  if (p.archived) return "archived";
  if (p.submissions.some((s) => currentStatus(s) === "accepted")) return "accepted";
  const active = activeSubmission(p);
  if (active) return currentStatus(active) as "under-review" | "revise" | "resubmitted";
  if (p.queue.length === 0) return "list-empty";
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
  "list-empty": "No journals on the list",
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
  notes?: string;
}

function cleanFields(f: PaperFields): Pick<Paper, "title" | "areas" | "words" | "notes"> {
  const title = f.title.trim();
  if (!title) throw new TrackerError("A paper needs a title.");
  if (f.words !== undefined && (!Number.isInteger(f.words) || f.words <= 0)) {
    throw new TrackerError("The word count must be a whole number above zero.");
  }
  const out: Pick<Paper, "title" | "areas" | "words" | "notes"> = {
    title,
    areas: [...new Set(f.areas)],
    notes: f.notes ?? "",
  };
  if (f.words !== undefined) out.words = f.words;
  return out;
}

export function addPaper(data: TrackerData, id: string, fields: PaperFields): TrackerData {
  const paper: Paper = { id, ...cleanFields(fields), archived: false, queue: [], submissions: [] };
  return { ...data, papers: [...data.papers, paper] };
}

export function updatePaper(data: TrackerData, paperId: string, fields: PaperFields): TrackerData {
  const clean = cleanFields(fields);
  return withPaper(data, paperId, (p) => {
    const next: Paper = { ...p, ...clean };
    if (clean.words === undefined) delete next.words;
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
    return { ...p, submissions, queue };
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
