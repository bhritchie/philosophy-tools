/** Version of the saved tracker document. Bump it and add a migration when the shape changes. */
export const SCHEMA_VERSION = 1;

export const AREAS = [
  { id: "ethics", label: "Ethics" },
  { id: "political", label: "Social and political" },
  { id: "applied", label: "Applied ethics" },
  { id: "aesthetics", label: "Aesthetics" },
  { id: "epistemology", label: "Epistemology" },
  { id: "metaphysics", label: "Metaphysics" },
  { id: "mind", label: "Mind and cognitive science" },
  { id: "language", label: "Language" },
  { id: "logic", label: "Logic and mathematics" },
  { id: "science", label: "Philosophy of science" },
  { id: "religion", label: "Philosophy of religion" },
  { id: "ancient", label: "Ancient" },
  { id: "history", label: "History of philosophy" },
  { id: "continental", label: "Continental" },
  { id: "feminist", label: "Feminist philosophy" },
] as const;

export type AreaId = (typeof AREAS)[number]["id"];

/** Prestige the user gives a journal they add: 1 high, 2 middle, 3 lower. */
export type Tier = 1 | 2 | 3;

/**
 * A word limit for articles that the journal itself states, with where it
 * says so. Recorded only once checked; most journals have none recorded.
 */
export interface WordLimits {
  min?: number;
  max?: number;
  /** What the journal says, briefly: what the count includes, softer wording, other article types. */
  note: string;
  source: string;
  /** When it was checked, YYYY-MM-DD. */
  checked: string;
}

export interface Journal {
  id: string;
  name: string;
  /** "general" journals take work in every area. */
  scope: "general" | "area";
  areas: AreaId[];
  /** Only on journals the user added; built-in journals are ranked by the prestige lists. */
  tier?: Tier;
  /** Its stated article word limits, where checked. */
  limits?: WordLimits;
  /** Publishes on one figure or period only: suggested just when the paper is about it. */
  specialist?: boolean;
  /** Topic ids (topics.ts) the journal publishes on. */
  topics?: string[];
  /** The journal's own web page, where known. */
  url?: string;
  /** True for journals the user added. */
  custom?: boolean;
}

export const STATUSES = [
  { id: "under-review", label: "Under review" },
  { id: "revise", label: "Revise and resubmit" },
  { id: "resubmitted", label: "Resubmitted" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Rejected" },
  { id: "desk-rejected", label: "Desk rejected" },
  { id: "withdrawn", label: "Withdrawn" },
] as const;

export type Status = (typeof STATUSES)[number]["id"];

/** Statuses that end a submission. */
export const FINAL_STATUSES: readonly Status[] = ["accepted", "rejected", "desk-rejected", "withdrawn"];

/** Which status may follow which. */
export const NEXT_STATUSES: Record<Status, readonly Status[]> = {
  "under-review": ["revise", "accepted", "rejected", "desk-rejected", "withdrawn"],
  revise: ["resubmitted", "withdrawn"],
  resubmitted: ["revise", "accepted", "rejected", "withdrawn"],
  accepted: [],
  rejected: [],
  "desk-rejected": [],
  withdrawn: [],
};

/** A calendar date, YYYY-MM-DD. */
export type IsoDate = string;

export interface StatusEvent {
  status: Status;
  on: IsoDate;
}

export interface Submission {
  id: string;
  journalId: string;
  /** Oldest first; the first event is always "under-review" (the submission date). */
  history: StatusEvent[];
  /** Decision letters and referee reports, pasted in. */
  feedback: string;
  notes: string;
}

/** Something to do to the paper before it goes out again. */
export interface Todo {
  id: string;
  text: string;
  done: boolean;
  createdOn: IsoDate;
  /** Set while the item is ticked. */
  doneOn?: IsoDate;
  /** The submission whose reports prompted it, if any. */
  submissionId?: string;
}

/** Longest to-do text accepted. */
export const TODO_MAX = 500;

export interface Paper {
  id: string;
  title: string;
  areas: AreaId[];
  /** Word count, if known. */
  words?: number;
  /** The paper's abstract, if the author gave one. */
  abstract?: string;
  notes: string;
  archived: boolean;
  /** Journals still to try, in order. */
  queue: string[];
  /** Oldest first. */
  submissions: Submission[];
  /** In display order. */
  todos: Todo[];
  /** Journals the author has taken out of the suggestions. */
  removed: string[];
}

export interface Settings {
  /** Flag a review as overdue after this many days. */
  overdueDays: number;
}

export interface TrackerData {
  schemaVersion: typeof SCHEMA_VERSION;
  papers: Paper[];
  customJournals: Journal[];
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = { overdueDays: 120 };

export function emptyData(): TrackerData {
  return { schemaVersion: SCHEMA_VERSION, papers: [], customJournals: [], settings: { ...DEFAULT_SETTINGS } };
}

export function areaLabel(id: AreaId): string {
  return AREAS.find((a) => a.id === id)?.label ?? id;
}

/** A journal's areas for display: Ancient is left out beside History of philosophy, which covers it. */
export function journalAreaLabels(areas: readonly AreaId[]): string {
  const shown = areas.includes("history") ? areas.filter((a) => a !== "ancient") : areas;
  return shown.map(areaLabel).join(", ");
}

export function statusLabel(id: Status): string {
  return STATUSES.find((s) => s.id === id)?.label ?? id;
}

export function isFinal(status: Status): boolean {
  return FINAL_STATUSES.includes(status);
}
