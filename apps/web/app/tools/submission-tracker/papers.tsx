import {
  AREAS,
  type AreaId,
  type Journal,
  PAPER_STATE_LABELS,
  type Paper,
  type PaperFields,
  activeSubmission,
  daysWaiting,
  findJournal,
  shortName,
  isOverdue,
  paperState,
} from "@philosophy-tools/engine-submission-tracker";
import { Button, Input, cn } from "@philosophy-tools/ui";
import { type FormEvent, useState } from "react";
import { Link } from "react-router";
import { manifest } from "./manifest";
import { field, label, textarea, smallButton } from "./styles";

/** Each paper has its own page: the tool's URL with ?paper=<id>. */
export function paperHref(id: string): string {
  return `/${manifest.slug}?paper=${encodeURIComponent(id)}`;
}

export function PaperTable({
  papers,
  journals,
  today,
  overdueDays,
  label = "Your papers",
  testId = "st-papers",
}: {
  papers: Paper[];
  journals: readonly Journal[];
  today: string;
  overdueDays: number;
  label?: string;
  testId?: string;
}) {
  // Short forms (acronyms and abbreviations) keep each cell on one line; the full name is in the tooltip.
  const journalCell = (id: string | undefined) => {
    if (!id) return null;
    const j = findJournal(journals, id);
    const short = j ? shortName(j) : id;
    return (
      <abbr title={j?.name ?? id} className="no-underline">
        {short}
      </abbr>
    );
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse font-sans text-[15px] md:table-fixed" aria-label={label} data-testid={testId}>
        <thead>
          <tr className="border-b border-border text-left text-sm text-muted-foreground">
            {/* Fixed widths from md up, so the current and archived tables line up. */}
            <th scope="col" className="py-2 pr-4 font-semibold">
              Paper
            </th>
            <th scope="col" className="py-2 pr-4 font-semibold md:w-[9.5rem]">
              Status
            </th>
            <th scope="col" className="hidden py-2 pr-4 font-semibold sm:table-cell md:w-[9rem]">
              Journal
            </th>
            <th scope="col" className="py-2 pr-4 font-semibold md:w-[6rem]">
              Waiting
            </th>
            <th scope="col" className="hidden py-2 font-semibold md:table-cell md:w-[9rem]">
              Next up
            </th>
          </tr>
        </thead>
        <tbody>
          {papers.map((p) => {
            const state = paperState(p);
            const active = activeSubmission(p);
            const accepted = p.submissions.find((s) => s.history.at(-1)?.status === "accepted");
            const at = journalCell(active?.journalId ?? accepted?.journalId);
            const days = today ? daysWaiting(p, today) : undefined;
            const late = today ? isOverdue(p, today, overdueDays) : false;
            return (
              <tr
                key={p.id}
                className="border-b border-border align-top"
                data-testid="st-paper-row"
              >
                <th scope="row" className="py-2 pr-4 text-left font-normal">
                  <Link to={paperHref(p.id)} className="prose-link font-serif text-base font-semibold">
                    {p.title}
                  </Link>
                </th>
                <td className="py-2 pr-4 whitespace-nowrap">
                  {PAPER_STATE_LABELS[state]}
                  {/* On narrow screens the journal column is hidden, so it goes here. */}
                  {at && <span className="block text-muted-foreground sm:hidden">{at}</span>}
                </td>
                <td className="hidden py-2 pr-4 whitespace-nowrap sm:table-cell">{at}</td>
                <td
                  className={cn("py-2 pr-4 whitespace-nowrap tabular-nums", late && "font-semibold text-destructive")}
                  title={late ? "Overdue" : undefined}
                >
                  {days === undefined ? "" : `${days} ${days === 1 ? "day" : "days"}`}
                  {late && <span className="sr-only"> (overdue)</span>}
                </td>
                <td className="hidden py-2 whitespace-nowrap md:table-cell">
                  {state === "accepted" || state === "archived" ? null : journalCell(p.queue[0])}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function AreaPicker({
  idPrefix,
  value,
  onChange,
  legend = "Areas",
}: {
  idPrefix: string;
  value: AreaId[];
  onChange: (areas: AreaId[]) => void;
  legend?: string;
}) {
  return (
    <fieldset>
      <legend className={label}>{legend}</legend>
      <div className="mt-1 grid grid-cols-1 gap-x-4 sm:grid-cols-2">
        {AREAS.map((a) => (
          <label key={a.id} htmlFor={`${idPrefix}-${a.id}`} className="flex min-h-9 items-center gap-2 font-sans text-[15px]">
            <input
              id={`${idPrefix}-${a.id}`}
              type="checkbox"
              className="size-4 accent-primary"
              checked={value.includes(a.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, a.id] : value.filter((x) => x !== a.id))}
            />
            {a.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Title, areas, word count, abstract and notes. Returns true from onSubmit to clear the form. */
export function PaperFieldsForm({
  idPrefix,
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  initial?: Paper;
  submitLabel: string;
  onSubmit: (fields: PaperFields) => boolean;
  onCancel?: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [areas, setAreas] = useState<AreaId[]>(initial?.areas ?? []);
  const [words, setWords] = useState(initial?.words ? String(initial.words) : "");
  const [abstract, setAbstract] = useState(initial?.abstract ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");

  function submit(e: FormEvent) {
    e.preventDefault();
    const fields: PaperFields = { title, areas, abstract, notes };
    if (words.trim()) fields.words = Number(words);
    if (onSubmit(fields) && !initial) {
      setTitle("");
      setAreas([]);
      setWords("");
      setAbstract("");
      setNotes("");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="font-sans text-sm text-muted-foreground">
        Only the title is required. The other details help improve the journal suggestions.
      </p>
      <label className="flex flex-col gap-1">
        <span className={label}>Title</span>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} required className="min-h-9 bg-card" />
      </label>
      <label className="flex flex-col gap-1">
        <span className={label}>Abstract (optional)</span>
        <textarea className={textarea} rows={5} value={abstract} onChange={(e) => setAbstract(e.target.value)} />
      </label>
      <AreaPicker idPrefix={idPrefix} value={areas} onChange={setAreas} />
      <label className="flex flex-col gap-1">
        <span className={label}>Word count (optional)</span>
        <input
          type="number"
          min={1}
          inputMode="numeric"
          className={cn(field, "w-36")}
          value={words}
          onChange={(e) => setWords(e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className={label}>Additional notes (optional)</span>
        <textarea className={textarea} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button className={smallButton} type="submit">{submitLabel}</Button>
        {onCancel && (
          <Button className={smallButton} variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
