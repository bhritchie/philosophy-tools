import {
  AREAS,
  type AreaId,
  DEFAULT_SETTINGS,
  type Journal,
  type Paper,
  SCHEMA_VERSION,
  STATUSES,
  type Status,
  type StatusEvent,
  type Submission,
  TODO_MAX,
  type Todo,
  type TrackerData,
  emptyData,
  isFinal,
  statusLabel,
} from "./model";
import { cleanUrl, findJournal } from "./journals";
import { currentStatus, isIsoDate, openTodoCount } from "./tracker";

export type ParseResult = { ok: true; data: TrackerData } | { ok: false; error: string };

const AREA_IDS = new Set<string>(AREAS.map((a) => a.id));
const STATUS_IDS = new Set<string>(STATUSES.map((s) => s.id));

class Invalid extends Error {}

function obj(v: unknown, where: string): Record<string, unknown> {
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new Invalid(`${where} should be an object.`);
  return v as Record<string, unknown>;
}
function arr(v: unknown, where: string): unknown[] {
  if (!Array.isArray(v)) throw new Invalid(`${where} should be a list.`);
  return v;
}
function str(v: unknown, where: string): string {
  if (typeof v !== "string") throw new Invalid(`${where} should be text.`);
  return v;
}
function optStr(v: unknown, where: string): string {
  return v === undefined ? "" : str(v, where);
}
function areas(v: unknown, where: string): AreaId[] {
  return arr(v, where).filter((a): a is AreaId => typeof a === "string" && AREA_IDS.has(a));
}

function event(v: unknown, where: string): StatusEvent {
  const o = obj(v, where);
  const status = str(o.status, `${where} status`);
  if (!STATUS_IDS.has(status)) throw new Invalid(`${where} has an unknown status “${status}”.`);
  const on = str(o.on, `${where} date`);
  if (!isIsoDate(on)) throw new Invalid(`${where} has a bad date “${on}”.`);
  return { status: status as Status, on };
}

function submission(v: unknown, where: string): Submission {
  const o = obj(v, where);
  const history = arr(o.history, `${where} history`).map((e, i) => event(e, `${where} event ${i + 1}`));
  if (history.length === 0 || history[0]?.status !== "under-review") {
    throw new Invalid(`${where} must start with its submission date.`);
  }
  return {
    id: str(o.id, `${where} id`),
    journalId: str(o.journalId, `${where} journal`),
    history,
    feedback: optStr(o.feedback, `${where} feedback`),
    notes: optStr(o.notes, `${where} notes`),
  };
}

function todo(v: unknown, where: string, submissionIds: Set<string>): Todo {
  const o = obj(v, where);
  const text = str(o.text, `${where} text`).trim();
  if (!text || text.length > TODO_MAX) throw new Invalid(`${where} needs text of 1 to ${TODO_MAX} characters.`);
  if (typeof o.done !== "boolean") throw new Invalid(`${where} should say whether it's done.`);
  const createdOn = str(o.createdOn, `${where} date`);
  if (!isIsoDate(createdOn)) throw new Invalid(`${where} has a bad date “${createdOn}”.`);
  const out: Todo = { id: str(o.id, `${where} id`), text, done: o.done, createdOn };
  if (o.done && typeof o.doneOn === "string" && isIsoDate(o.doneOn)) out.doneOn = o.doneOn;
  // A link to a submission that isn't there is dropped; the to-do is kept.
  if (typeof o.submissionId === "string" && submissionIds.has(o.submissionId)) out.submissionId = o.submissionId;
  return out;
}

function paper(v: unknown, i: number): Paper {
  const where = `Paper ${i + 1}`;
  const o = obj(v, where);
  const out: Paper = {
    id: str(o.id, `${where} id`),
    title: str(o.title, `${where} title`),
    areas: areas(o.areas ?? [], `${where} areas`),
    notes: optStr(o.notes, `${where} notes`),
    archived: o.archived === true,
    queue: arr(o.queue ?? [], `${where} list`).map((j, k) => str(j, `${where} list item ${k + 1}`)),
    submissions: arr(o.submissions ?? [], `${where} submissions`).map((s, k) =>
      submission(s, `${where} submission ${k + 1}`),
    ),
    todos: [],
    removed: arr(o.removed ?? [], `${where} removed journals`).map((j, k) => str(j, `${where} removed journal ${k + 1}`)),
  };
  const submissionIds = new Set(out.submissions.map((s) => s.id));
  out.todos = arr(o.todos ?? [], `${where} to-dos`).map((t, k) => todo(t, `${where} to-do ${k + 1}`, submissionIds));
  if (typeof o.words === "number" && Number.isInteger(o.words) && o.words > 0) out.words = o.words;
  const abstract = optStr(o.abstract, `${where} abstract`).trim();
  if (abstract) out.abstract = abstract;
  const open = out.submissions.filter((s) => !isFinal(currentStatus(s)));
  if (open.length > 1) throw new Invalid(`${where} has more than one open submission.`);
  return out;
}

function journal(v: unknown, i: number): Journal {
  const where = `Journal ${i + 1}`;
  const o = obj(v, where);
  const tier = o.tier;
  if (tier !== 1 && tier !== 2 && tier !== 3) throw new Invalid(`${where} needs a prestige level of 1, 2 or 3.`);
  const scope = o.scope === "general" ? "general" : "area";
  const out: Journal = {
    id: str(o.id, `${where} id`),
    name: str(o.name, `${where} name`),
    scope,
    areas: scope === "general" ? [] : areas(o.areas ?? [], `${where} areas`),
    tier,
    custom: true,
  };
  // Older exports may carry `short`, a flag we no longer keep; it's ignored.
  const url = typeof o.url === "string" ? cleanUrl(o.url) : undefined;
  if (url) out.url = url;
  return out;
}

/**
 * Reads a saved or imported tracker document, checking its shape. Unknown
 * areas are dropped; anything else wrong rejects the whole document, so a bad
 * import never half-replaces good data.
 */
export function parseData(raw: unknown): ParseResult {
  try {
    const o = obj(raw, "The file");
    if (o.schemaVersion !== SCHEMA_VERSION) {
      return { ok: false, error: `This file is version ${String(o.schemaVersion)}; this tool reads version ${SCHEMA_VERSION}.` };
    }
    const settings = obj(o.settings ?? {}, "Settings");
    const overdue = settings.overdueDays;
    const data: TrackerData = {
      schemaVersion: SCHEMA_VERSION,
      papers: arr(o.papers ?? [], "Papers").map(paper),
      customJournals: arr(o.customJournals ?? [], "Journals").map(journal),
      settings: {
        overdueDays:
          typeof overdue === "number" && Number.isInteger(overdue) && overdue > 0 ? overdue : DEFAULT_SETTINGS.overdueDays,
      },
    };
    const ids = data.papers.map((p) => p.id);
    if (new Set(ids).size !== ids.length) return { ok: false, error: "Two papers share an id." };
    return { ok: true, data };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: e.message };
    throw e;
  }
}

/** Parses stored JSON text, falling back to empty data when there is none. */
export function parseJson(text: string | null): ParseResult {
  if (!text) return { ok: true, data: emptyData() };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "The file isn’t valid JSON." };
  }
  return parseData(raw);
}

export function serialize(data: TrackerData): string {
  return JSON.stringify(data, null, 2);
}

function csvCell(v: string | number | undefined): string {
  const s = v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** One row per submission, for a spreadsheet. Papers never submitted get one row with no journal. */
export function toCsv(data: TrackerData, journals: readonly Journal[]): string {
  const header = ["Paper", "Areas", "Words", "Journal", "Submitted", "Status", "Status date", "Feedback", "Notes", "Open to-dos", "Abstract"];
  const rows: (string | number | undefined)[][] = [header];
  for (const p of data.papers) {
    const areas = p.areas.join("; ");
    const todos = openTodoCount(p);
    if (p.submissions.length === 0) rows.push([p.title, areas, p.words, "", "", "", "", "", p.notes, todos, p.abstract]);
    for (const s of p.submissions) {
      const last = s.history[s.history.length - 1] as StatusEvent;
      rows.push([
        p.title,
        areas,
        p.words,
        findJournal(journals, s.journalId)?.name ?? s.journalId,
        s.history[0]?.on,
        statusLabel(last.status),
        last.on,
        s.feedback,
        s.notes,
        todos,
        p.abstract,
      ]);
    }
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
