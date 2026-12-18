import {
  type AreaId,
  DEFAULT_SUGGEST,
  type Journal,
  NEXT_STATUSES,
  type Paper,
  type Status,
  type Submission,
  type SuggestOptions,
  type ShortPapers,
  type Tier,
  type TrackerData,
  type Weighting,
  WEIGHTINGS,
  activeSubmission,
  addCustomJournal,
  areaLabel,
  currentStatus,
  daysWaiting,
  deleteSubmission,
  dequeue,
  enqueue,
  findJournal,
  journalLink,
  isShortPaper,
  removeSuggestion,
  searchForPaper,
  type Highlight,
  reorderQueue,
  restoreSuggestion,
  paperState,
  recordStatus,
  removeCustomJournal,
  removePaper,
  setArchived,
  statusLabel,
  submit,
  suggestJournals,
  suggestedAreas,
  undoStatus,
  updatePaper,
  updateSubmissionText,
} from "@philosophy-tools/engine-submission-tracker";
import { Button, Input, cn } from "@philosophy-tools/ui";
import { type FormEvent, type ReactNode, useState } from "react";
import type { Apply } from "./apply";
import { AreaPicker, PaperFieldsForm } from "./papers";
import { DragHandle, useReorder } from "./reorder";
import { field, label, smallButton, textarea, tinyButton } from "./styles";
import { OpenTodosNote, TodoList } from "./todos";

const SHORT_LABELS: Record<ShortPapers, string> = { focus: "Short papers", notes: "Takes short pieces" };

const SHOWN = 12;

/** For example "General · Short papers" or "Religion". Rankings only order the suggestions. */
function describeJournal(j: Journal): string {
  const parts = [j.scope === "general" ? "General" : j.areas.map(areaLabel).join(", ")];
  if (j.custom) parts.push("added by you");
  if (j.short) parts.push(SHORT_LABELS[j.short]);
  return parts.join(" · ");
}

/** A journal's name with its rank and short-paper note on the same line, wrapping on narrow screens. */
/** The name with the searched-for letters marked. */
function Highlighted({ text, spans }: { text: string; spans: Highlight }) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const [start, end] of spans) {
    if (start > at) parts.push(text.slice(at, start));
    parts.push(
      <mark key={start} className="bg-transparent font-semibold text-primary">
        {text.slice(start, end)}
      </mark>,
    );
    at = end;
  }
  parts.push(text.slice(at));
  return <>{parts}</>;
}

/** An icon linking out to the journal's own page, or to a web search for it when we don't have its page yet. */
function JournalLink({ journal, name }: { journal: Journal | undefined; name: string }) {
  const { href, known } = journalLink(journal ?? { name });
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="ml-1 inline-flex size-6 shrink-0 items-center justify-center rounded-sm align-middle text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
      aria-label={known ? `${name} website (opens in a new tab)` : `Search the web for ${name} (opens in a new tab)`}
      title={known ? `${name} website` : `Search the web for ${name}`}
      data-testid="st-journal-link"
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current stroke-[1.5]">
        <path d="M9 2.5h4.5V7M13.5 2.5 7.5 8.5M12 9.5v3a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3" />
      </svg>
    </a>
  );
}

function JournalLine({ name, journal, highlight }: { name: string; journal: Journal | undefined; highlight?: Highlight }) {
  return (
    <span className="min-w-0 flex-1 leading-snug">
      <span>{highlight?.length ? <Highlighted text={name} spans={highlight} /> : name}</span>
      <JournalLink journal={journal} name={name} />
      {journal && <span className="ml-2 font-sans text-sm text-muted-foreground">{describeJournal(journal)}</span>}
    </span>
  );
}

function formatDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function PaperView({
  paper,
  journals,
  today,
  apply,
  onRemoved,
}: {
  paper: Paper;
  journals: readonly Journal[];
  today: string;
  apply: Apply;
  onRemoved: () => void;
}) {
  const state = paperState(paper);
  const active = activeSubmission(paper);
  const journal = (id: string) => findJournal(journals, id);
  const journalName = (id: string) => journal(id)?.name ?? id;
  const past = paper.submissions.filter((s) => s !== active).reverse();

  return (
    <article aria-labelledby="st-paper" className="space-y-8" data-testid="st-paper">
      <PaperHeader paper={paper} apply={apply} onRemoved={onRemoved} />

      {active ? (
        <CurrentSubmission
          paper={paper}
          submission={active}
          name={journalName(active.journalId)}
          journal={journal(active.journalId)}
          today={today}
          apply={apply}
        />
      ) : state === "accepted" ? (
        <p className="max-w-3xl rounded-md bg-muted px-5 py-3">
          Accepted at {journalName(paper.submissions.find((s) => currentStatus(s) === "accepted")?.journalId ?? "")}.
          Congratulations.
        </p>
      ) : (
        !paper.archived &&
        paper.queue[0] && <SubmitForm paper={paper} name={journalName(paper.queue[0])} today={today} apply={apply} />
      )}

      <TodoList paper={paper} journals={journals} today={today} apply={apply} />

      {state !== "accepted" && !paper.archived && (
        <>
          <JournalList paper={paper} journals={journals} apply={apply} />
          <Suggestions paper={paper} journals={journals} apply={apply} />
        </>
      )}

      {past.length > 0 && (
        <section aria-labelledby="st-history" className="max-w-3xl space-y-2">
          <h2 id="st-history" className="small-caps-title text-xl">
            Earlier submissions
          </h2>
          <ol className="divide-y divide-border border-y border-border" data-testid="st-history">
            {past.map((s) => (
              <li key={s.id} className="py-3">
                <SubmissionRecord
                  paper={paper}
                  submission={s}
                  name={journalName(s.journalId)}
                  journal={journal(s.journalId)}
                  apply={apply}
                />
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}

/** Title and details, with edit, archive and delete right beside them. */
function PaperHeader({
  paper,
  apply,
  onRemoved,
}: {
  paper: Paper;
  apply: Apply;
  onRemoved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const details = [
    paper.areas.map(areaLabel).join(", "),
    paper.words ? `${paper.words.toLocaleString("en")} words${isShortPaper(paper) ? " (short)" : ""}` : "",
    paper.archived ? "Archived" : "",
  ]
    .filter(Boolean)
    .join(" · ");

  if (editing) {
    return (
      <header className="max-w-3xl rounded-md border border-border bg-card p-4">
        <h1 id="st-paper" className="mb-3 font-sans text-lg font-semibold">
          Edit “{paper.title}”
        </h1>
        <PaperFieldsForm
          idPrefix={`st-edit-${paper.id}`}
          initial={paper}
          submitLabel="Save changes"
          onCancel={() => setEditing(false)}
          onSubmit={(fields) => {
            const ok = apply((d) => updatePaper(d, paper.id, fields), "Saved the paper.");
            if (ok) setEditing(false);
            return ok;
          }}
        />
      </header>
    );
  }

  return (
    <header className="max-w-3xl">
      <h1 id="st-paper" tabIndex={-1} className="text-4xl leading-tight font-bold tracking-[-0.01em]">
        {paper.title}
      </h1>
      {paper.notes && <p className="mt-2 whitespace-pre-wrap">{paper.notes}</p>}
      {paper.abstract && (
        <details className="mt-2">
          <summary className="cursor-pointer font-sans text-sm text-muted-foreground">Abstract</summary>
          <p className="mt-1 whitespace-pre-wrap">{paper.abstract}</p>
        </details>
      )}
      {details && (
        <p className="mt-2 font-sans text-[15px] text-muted-foreground" data-testid="st-paper-details">
          {details}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" className={smallButton} onClick={() => setEditing(true)}>
          Edit details
        </Button>
        <Button
          variant="outline"
          className={smallButton}
          onClick={() =>
            apply((d) => setArchived(d, paper.id, !paper.archived), paper.archived ? "Unarchived the paper." : "Archived the paper.")
          }
        >
          {paper.archived ? "Unarchive" : "Archive"}
        </Button>
        {confirming ? (
          <>
            <Button
              variant="outline"
              className={cn(smallButton, "text-destructive")}
              onClick={() => {
                if (apply((d) => removePaper(d, paper.id), `Deleted “${paper.title}”.`)) onRemoved();
              }}
            >
              Yes, delete it and its history
            </Button>
            <Button variant="ghost" className={smallButton} onClick={() => setConfirming(false)}>
              Keep it
            </Button>
          </>
        ) : (
          <Button variant="ghost" className={smallButton} onClick={() => setConfirming(true)}>
            Delete
          </Button>
        )}
      </div>
    </header>
  );
}

function SubmitForm({ paper, name, today, apply }: { paper: Paper; name: string; today: string; apply: Apply }) {
  const [on, setOn] = useState(today);
  const date = on || today;
  function send(e: FormEvent) {
    e.preventDefault();
    apply((d) => submit(d, paper.id, crypto.randomUUID(), date), `Submitted to ${name}.`);
  }
  return (
    <form onSubmit={send} className="max-w-3xl rounded-md border border-border bg-card p-4" aria-label="Submit">
      <p className="font-sans text-[15px]">
        Next up is <strong>{name}</strong>.
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className={label}>Submitted on</span>
          <input type="date" className={field} value={date} onChange={(e) => setOn(e.target.value)} required />
        </label>
        <Button className={smallButton} type="submit">Mark as submitted to {name}</Button>
      </div>
      <div className="mt-2">
        <OpenTodosNote paper={paper} verb="submit" />
      </div>
    </form>
  );
}

function CurrentSubmission({
  paper,
  submission,
  name,
  journal,
  today,
  apply,
}: {
  paper: Paper;
  submission: Submission;
  journal: Journal | undefined;
  name: string;
  today: string;
  apply: Apply;
}) {
  const status = currentStatus(submission);
  const options = NEXT_STATUSES[status];
  const [picked, setNext] = useState<Status>(options[0] as Status);
  const next = options.includes(picked) ? picked : (options[0] as Status);
  const [on, setOn] = useState("");
  const date = on || today;
  const days = today ? daysWaiting(paper, today) : undefined;

  function record(e: FormEvent) {
    e.preventDefault();
    apply((d) => recordStatus(d, paper.id, submission.id, next, date), `Recorded “${statusLabel(next)}” from ${name}.`);
    setOn("");
  }

  return (
    <section aria-labelledby="st-current" className="max-w-3xl space-y-4 rounded-md border border-border bg-card p-4" data-testid="st-current">
      <div className="flex items-start justify-between gap-3">
        <h2 id="st-current" className="small-caps-title text-xl">
          At {name}
          <JournalLink journal={journal} name={name} />
        </h2>
        <SubmissionActions paper={paper} submission={submission} apply={apply} />
      </div>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[15px]">
        <StatusBadge status={status} />
        <span className="text-muted-foreground">
          {CURRENT_STATUS_NOTE[status] && `${CURRENT_STATUS_NOTE[status]} · `}
          since {formatDate(submission.history.at(-1)?.on ?? "")}
          {days !== undefined && (
            <span data-testid="st-waiting">
              {" "}
              · {days} {days === 1 ? "day" : "days"}
            </span>
          )}
        </span>
      </p>
      {submission.history.length > 1 && <Timeline submission={submission} />}
      <form onSubmit={record} className="flex flex-wrap items-end gap-3" aria-label="Record a decision">
        <label className="flex flex-col gap-1">
          <span className={label}>{status === "revise" ? "What happened" : "Decision"}</span>
          <select className={field} value={next} onChange={(e) => setNext(e.target.value as Status)}>
            {options.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={label}>On</span>
          <input type="date" className={field} value={date} onChange={(e) => setOn(e.target.value)} required />
        </label>
        <Button className={smallButton} type="submit">Record</Button>
      </form>
      {status === "revise" && <OpenTodosNote paper={paper} verb="resubmit" />}
      <SubmissionText paper={paper} submission={submission} apply={apply} />
    </section>
  );
}

/** What the current status means for the author, shown beside the badge. */
const CURRENT_STATUS_NOTE: Partial<Record<Status, string>> = {
  "under-review": "Waiting on the journal",
  revise: "Your move: revise and send it back",
  resubmitted: "Waiting on the journal again",
};

function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 font-sans text-sm font-semibold",
        status === "revise" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
      )}
      data-testid="st-status"
    >
      {statusLabel(status)}
    </span>
  );
}

function Timeline({ submission }: { submission: Submission }) {
  return (
    <ul className="list-disc space-y-0.5 pl-5 font-sans text-sm text-muted-foreground marker:text-border">
      {submission.history.map((e, i) => (
        <li key={i}>
          {i === 0 ? "Submitted" : statusLabel(e.status)} · {formatDate(e.on)}
        </li>
      ))}
    </ul>
  );
}

function SubmissionRecord({
  paper,
  submission,
  name,
  journal,
  apply,
}: {
  paper: Paper;
  submission: Submission;
  name: string;
  journal: Journal | undefined;
  apply: Apply;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        <p className="flex flex-wrap items-center gap-2 font-sans text-[15px]">
          <span>
            <strong>{name}</strong>
            <JournalLink journal={journal} name={name} />
          </span>
          <StatusBadge status={currentStatus(submission)} />
        </p>
        <SubmissionActions paper={paper} submission={submission} apply={apply} />
      </div>
      <Timeline submission={submission} />
      <SubmissionText paper={paper} submission={submission} apply={apply} />
    </div>
  );
}

function SubmissionText({ paper, submission, apply }: { paper: Paper; submission: Submission; apply: Apply }) {
  const save = (key: "feedback" | "notes", value: string) => {
    if (value !== submission[key]) apply((d) => updateSubmissionText(d, paper.id, submission.id, { [key]: value }), "Saved.");
  };
  const filled = Boolean(submission.feedback || submission.notes);
  return (
    <details>
      <summary className="cursor-pointer font-sans text-sm font-semibold text-muted-foreground">
        Reports and notes{filled ? "" : " (none yet)"}
      </summary>
      <div className="mt-2 grid gap-3">
        <label className="flex flex-col gap-1">
          <span className={label}>Decision letter and referee reports</span>
          <textarea
            className={textarea}
            rows={submission.feedback ? 6 : 2}
            defaultValue={submission.feedback}
            onBlur={(e) => save("feedback", e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={label}>Your notes</span>
          <textarea className={textarea} rows={2} defaultValue={submission.notes} onBlur={(e) => save("notes", e.target.value)} />
        </label>
      </div>
    </details>
  );
}

const iconButton = "size-7 min-h-7 px-0 text-muted-foreground hover:text-foreground";

function SubmissionActions({ paper, submission, apply }: { paper: Paper; submission: Submission; apply: Apply }) {
  const [confirming, setConfirming] = useState(false);
  const last = submission.history.at(-1);
  if (confirming) {
    return (
      <div className="flex shrink-0 items-center gap-1 font-sans text-sm">
        <span>Delete this submission?</span>
        <Button
          variant="link"
          className="text-sm text-destructive"
          onClick={() => apply((d) => deleteSubmission(d, paper.id, submission.id), "Deleted the submission.")}
        >
          Delete
        </Button>
        <Button variant="link" className="text-sm" onClick={() => setConfirming(false)}>
          Keep
        </Button>
      </div>
    );
  }
  return (
    <div className="flex shrink-0 items-center">
      {submission.history.length > 1 && last && (
        <Button
          variant="ghost"
          className={iconButton}
          aria-label={`Undo “${statusLabel(last.status)}”`}
          title={`Undo “${statusLabel(last.status)}”`}
          onClick={() => apply((d) => undoStatus(d, paper.id, submission.id), `Undid “${statusLabel(last.status)}”.`)}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-none stroke-current stroke-[1.5]">
            <path d="M5 3 2 6l3 3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M2.5 6H10a4 4 0 0 1 0 8H7" strokeLinecap="round" />
          </svg>
        </Button>
      )}
      <Button
        variant="ghost"
        className={iconButton}
        aria-label="Delete submission"
        title="Delete submission"
        onClick={() => setConfirming(true)}
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-none stroke-current stroke-[1.5]">
          <path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.75 6.5v4.5M9.25 6.5v4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Button>
    </div>
  );
}

function JournalList({ paper, journals, apply }: { paper: Paper; journals: readonly Journal[]; apply: Apply }) {
  const { listRef, handleProps, rowProps } = useReorder(paper.queue.length, (id, to) =>
    apply((d) => reorderQueue(d, paper.id, id, to)),
  );

  return (
    <section aria-labelledby="st-list" className="max-w-3xl space-y-2">
      <h2 id="st-list" className="small-caps-title text-xl">
        Next up
      </h2>
      {paper.queue.length === 0 ? (
        <p className="text-muted-foreground">Nothing yet. Add journals from the suggestions below.</p>
      ) : (
        <>
          <p id="st-reorder-help" className="sr-only">
            Drag the handle to reorder, or focus it and use the up and down arrow keys.
          </p>
          <ol ref={listRef} className="divide-y divide-border border-y border-border" data-testid="st-queue">
            {paper.queue.map((id, i) => {
              const j = findJournal(journals, id);
              const name = j?.name ?? id;
              return (
                <li key={id} {...rowProps(id, i)}>
                  <DragHandle
                    label={`Reorder ${name}, position ${i + 1} of ${paper.queue.length}`}
                    describedBy="st-reorder-help"
                    {...handleProps(id, i)}
                  />
                  <span className="w-5 shrink-0 font-sans text-sm text-muted-foreground tabular-nums">{i + 1}.</span>
                  <JournalLine name={name} journal={j} />
                  <Button
                    variant="ghost"
                    className={cn(tinyButton, "shrink-0")}
                    aria-label={`Remove ${name}`}
                    onClick={() => apply((d) => dequeue(d, paper.id, id), `Removed ${name} from the list.`)}
                  >
                    ✕
                  </Button>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}

function Suggestions({ paper, journals, apply }: { paper: Paper; journals: readonly Journal[]; apply: Apply }) {
  const [options, setOptions] = useState<SuggestOptions>(DEFAULT_SUGGEST);
  const [all, setAll] = useState(false);
  const [query, setQuery] = useState("");
  const needle = query.trim();
  // A search reaches the whole directory; otherwise the paper's own suggestions.
  const found: { journal: Journal; removed: boolean; highlight?: Highlight }[] = needle
    ? searchForPaper(paper, journals, needle, options.weighting)
    : suggestJournals(paper, journals, options);
  const short = isShortPaper(paper);
  const active = found.filter((f) => !f.removed);
  // Removed journals only appear in the full list (or a search), faded, at the bottom.
  const shown = all || needle ? found : active.slice(0, SHOWN);
  const hints = suggestedAreas(paper);

  return (
    <section aria-labelledby="st-suggest" className="max-w-3xl space-y-2">
      <h2 id="st-suggest" className="small-caps-title text-xl">
        Suggested journals
      </h2>
      <p className="font-sans text-sm text-muted-foreground">
        {paper.areas.length === 0
          ? "Give the paper an area to see specialist journals too. "
          : "Ranked by rough reputation and fit to the paper’s areas, title, abstract and notes. "}
        {short && "Journals that take short papers come first. "}
      </p>
      {hints.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 font-sans text-sm" data-testid="st-area-hint">
          <span>The paper’s details suggest {hints.map(areaLabel).join(" and ")} too.</span>
          {hints.map((a) => (
            <Button
              key={a}
              variant="link"
              className="text-sm"
              onClick={() =>
                apply(
                  (d) =>
                    updatePaper(d, paper.id, {
                      title: paper.title,
                      areas: [...paper.areas, a],
                      notes: paper.notes,
                      ...(paper.abstract ? { abstract: paper.abstract } : {}),
                      ...(paper.words !== undefined ? { words: paper.words } : {}),
                    }),
                  `Added ${areaLabel(a)} to the paper’s areas.`,
                )
              }
            >
              Add {areaLabel(a)}
            </Button>
          ))}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
        <label className="flex flex-col gap-1">
          <span className={label}>Search</span>
          <input
            type="search"
            className={cn(field, "w-48")}
            placeholder="Journal name"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={label}>Weigh</span>
          <select
            className={field}
            value={options.weighting}
            onChange={(e) => setOptions({ ...options, weighting: e.target.value as Weighting })}
          >
            {(Object.keys(WEIGHTINGS) as Weighting[]).map((w) => (
              <option key={w} value={w}>
                {WEIGHTINGS[w].label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={label}>Kind</span>
          <select
            className={field}
            value={options.scope}
            onChange={(e) => setOptions({ ...options, scope: e.target.value as SuggestOptions["scope"] })}
          >
            <option value="both">General and specialist</option>
            <option value="general">General only</option>
            <option value="area">Specialist only</option>
          </select>
        </label>
        <label className="flex min-h-8 items-center gap-2 font-sans text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={options.shortOnly}
            onChange={(e) => setOptions({ ...options, shortOnly: e.target.checked })}
          />
          Only journals that take short papers
        </label>
      </div>
      {found.length === 0 || (active.length === 0 && !all && !needle) ? (
        <p className="text-muted-foreground">
          {needle ? "No journal matches that name." : "No more journals match."} Add one that isn’t listed
          below.
        </p>
      ) : (
        <ul className="divide-y divide-border border-y border-border" data-testid="st-suggestions">
          {shown.map(({ journal: j, removed, highlight }) => (
            <li key={j.id} className="flex items-center gap-2 py-1" data-removed={removed || undefined}>
              <span className={cn("flex min-w-0 flex-1", removed && "opacity-50")}>
                <JournalLine name={j.name} journal={j} highlight={highlight} />
              </span>
              {removed ? (
                <Button
                  variant="link"
                  className="shrink-0 text-sm"
                  aria-label={`Restore ${j.name} to the suggestions`}
                  onClick={() => apply((d) => restoreSuggestion(d, paper.id, j.id), `Restored ${j.name}.`)}
                >
                  Restore
                </Button>
              ) : (
                <>
                  <Button
                    variant="link"
                    className="shrink-0 text-sm text-muted-foreground"
                    aria-label={`Remove ${j.name} from the suggestions`}
                    onClick={() => apply((d) => removeSuggestion(d, paper.id, j.id), `Removed ${j.name} from the suggestions.`)}
                  >
                    Remove
                  </Button>
                  <Button
                    variant="link"
                    className="shrink-0 text-sm"
                    aria-label={`Add ${j.name} to the list`}
                    onClick={() => apply((d) => enqueue(d, paper.id, j.id), `Added ${j.name} to the list.`)}
                  >
                    Add
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {!needle && (active.length > SHOWN || active.length < found.length) && (
        <Button variant="link" className="text-sm" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${found.length}`}
        </Button>
      )}
      <AddJournal paper={paper} apply={apply} />
    </section>
  );
}

/** Adds a journal that isn't in the directory, and puts it on this paper's list. */
function AddJournal({ paper, apply }: { paper: Paper; apply: Apply }) {
  const [name, setName] = useState("");
  const [scope, setScope] = useState<"general" | "area">("area");
  const [areas, setAreas] = useState<AreaId[]>(paper.areas);
  const [tier, setTier] = useState<Tier>(2);
  const [takesShort, setTakesShort] = useState(false);
  const [url, setUrl] = useState("");

  function add(e: FormEvent) {
    e.preventDefault();
    const id = `custom-${crypto.randomUUID()}`;
    const fields = { name, scope, areas, tier, url, ...(takesShort ? { short: "notes" as const } : {}) };
    const ok = apply(
      (d) => enqueue(addCustomJournal(d, id, fields), paper.id, id),
      `Added ${name.trim()} to the list. It will be suggested for your other papers too.`,
    );
    if (ok) {
      setName("");
      setUrl("");
      setTakesShort(false);
    }
  }

  return (
    <details className="rounded-md border border-border bg-card p-4">
      <summary className="cursor-pointer font-sans text-[15px] font-semibold">A journal that isn’t listed</summary>
      <form onSubmit={add} className="mt-4 space-y-4" aria-label="Add a journal">
        <label className="flex flex-col gap-1">
          <span className={label}>Journal name</span>
          <Input value={name} onChange={(e) => setName(e.target.value)} required className="min-h-9" />
        </label>
        <label className="flex flex-col gap-1">
          <span className={label}>Website (optional)</span>
          <Input type="text" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} className="min-h-9" />
        </label>
        <div className="flex flex-wrap gap-3">
          <label className="flex flex-col gap-1">
            <span className={label}>Kind</span>
            <select className={field} value={scope} onChange={(e) => setScope(e.target.value as "general" | "area")}>
              <option value="area">Specialist</option>
              <option value="general">General</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className={label}>Prestige</span>
            <select className={field} value={tier} onChange={(e) => setTier(Number(e.target.value) as Tier)}>
              <option value={1}>High</option>
              <option value={2}>Middle</option>
              <option value={3}>Lower</option>
            </select>
          </label>
        </div>
        <label className="flex min-h-8 items-center gap-2 font-sans text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={takesShort}
            onChange={(e) => setTakesShort(e.target.checked)}
          />
          Takes short papers
        </label>
        {scope === "area" && <AreaPicker idPrefix="st-journal" value={areas} onChange={setAreas} legend="Its areas" />}
        <Button className={smallButton} type="submit">Add to the list</Button>
      </form>
    </details>
  );
}

/** The journals the user has added, for the main page. */
export function CustomJournalList({ data, apply }: { data: TrackerData; apply: Apply }) {
  if (data.customJournals.length === 0) return null;
  return (
    <div>
      <h3 className={label}>Journals you’ve added</h3>
      <ul className="mt-1 divide-y divide-border">
        {data.customJournals.map((j) => (
          <li key={j.id} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block">{j.name}</span>
              <span className="block font-sans text-sm text-muted-foreground">{describeJournal(j)}</span>
            </span>
            <Button
              variant="ghost"
              className={smallButton}
              aria-label={`Remove ${j.name}`}
              onClick={() => apply((d) => removeCustomJournal(d, j.id), `Removed ${j.name}.`)}
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
