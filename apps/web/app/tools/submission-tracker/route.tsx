import { type Paper, addPaper, allJournals, emptyData, parseJson, serialize, setOverdueDays, toCsv } from "@philosophy-tools/engine-submission-tracker";
import { Button } from "@philosophy-tools/ui";
import { type ChangeEvent, type ReactNode, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ToolHeader } from "~/components/tool-header";
import { type Apply, type Notice, makeApply } from "./apply";
import type { TrackerSnapshot } from "./tracker-store";
import { download } from "./download";
import { manifest } from "./manifest";
import { CustomJournalList, PaperView } from "./paper-view";
import { PaperFieldsForm, PaperTable, paperHref } from "./papers";
import { label } from "./styles";
import { localToday, trackerStore, useToday, useTracker } from "./use-tracker";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

/**
 * Two pages at one URL: the list of papers, and one paper's page at
 * ?paper=<id>. Papers live in this browser only, so the server always renders
 * the list and the paper page appears once the browser has loaded them.
 */
export default function SubmissionTracker() {
  const snapshot = useTracker();
  const [params] = useSearchParams();
  const paperId = params.get("paper");
  // A message belongs to the page it was made on.
  const [shown, setShown] = useState<{ page: string | null; notice: Notice }>({ page: null, notice: undefined });
  const notice = shown.page === paperId ? shown.notice : undefined;
  const setNotice = (n: Notice) => setShown({ page: paperId, notice: n });
  const apply = makeApply(setNotice);

  const status = <StatusLine notice={notice} />;
  return paperId ? (
    <PaperPage paperId={paperId} snapshot={snapshot} apply={apply} status={status} />
  ) : (
    <ListPage snapshot={snapshot} apply={apply} setNotice={setNotice} status={status} />
  );
}

function StatusLine({ notice }: { notice: Notice }) {
  return (
    <p role="status" aria-live="polite" data-testid="st-notice" className={notice ? "mb-4 font-sans text-[15px]" : "sr-only"}>
      {notice && <span className={notice.kind === "error" ? "text-destructive" : ""}>{notice.text}</span>}
    </p>
  );
}

function Problems({ loadError, saveError }: Pick<TrackerSnapshot, "loadError" | "saveError">) {
  return (
    <>
      {loadError && (
        <div role="alert" className="mb-6 max-w-prose rounded-md border-l-4 border-destructive bg-muted px-5 py-3 font-sans text-[15px]">
          <p className="font-semibold">Your saved data couldn’t be read: {loadError}</p>
          <p className="mt-1">Nothing will be saved until you choose what to do. Download it first to keep a copy.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => download("submission-tracker-unreadable.json", trackerStore.raw() ?? "", "application/json")}
            >
              Download the unreadable data
            </Button>
            <Button variant="outline" onClick={() => trackerStore.replace(emptyData())}>
              Start over
            </Button>
          </div>
        </div>
      )}
      {saveError && (
        <p role="alert" className="mb-6 max-w-prose font-sans text-[15px] text-destructive">
          {saveError}
        </p>
      )}
    </>
  );
}

function PaperPage({
  paperId,
  snapshot,
  apply,
  status,
}: {
  paperId: string;
  snapshot: TrackerSnapshot;
  apply: Apply;
  status: ReactNode;
}) {
  const { data } = snapshot;
  const today = useToday();
  const navigate = useNavigate();
  const journals = useMemo(() => allJournals(data.customJournals), [data.customJournals]);
  const paper: Paper | undefined = data.papers.find((p) => p.id === paperId);

  return (
    <div>
      <nav aria-label="Breadcrumb" className="mb-6 font-sans text-[15px]">
        <Link to={`/${manifest.slug}`} className="prose-link">
          ← {manifest.title}: all papers
        </Link>
      </nav>
      <Problems loadError={snapshot.loadError} saveError={snapshot.saveError} />
      {status}
      {paper ? (
        <PaperView
          key={paper.id}
          paper={paper}
          data={data}
          journals={journals}
          today={today}
          apply={apply}
          onRemoved={() => navigate(`/${manifest.slug}`)}
        />
      ) : (
        // Until the browser has loaded the papers, and for a paper saved in another browser.
        <p className="max-w-prose text-muted-foreground" data-testid="st-missing">
          {today ? "This paper isn’t saved in this browser." : "Loading…"}
        </p>
      )}
    </div>
  );
}

function ListPage({
  snapshot,
  apply,
  setNotice,
  status,
}: {
  snapshot: TrackerSnapshot;
  apply: Apply;
  setNotice: (n: Notice) => void;
  status: ReactNode;
}) {
  const { data } = snapshot;
  const today = useToday();
  const navigate = useNavigate();
  const [showArchived, setShowArchived] = useState(false);
  const [adding, setAdding] = useState(false);
  const journals = useMemo(() => allJournals(data.customJournals), [data.customJournals]);
  const visible = data.papers.filter((p) => showArchived || !p.archived);

  async function importJson(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const parsed = parseJson(await file.text());
    if (!parsed.ok) {
      setNotice({ kind: "error", text: `Couldn’t import ${file.name}: ${parsed.error}` });
      return;
    }
    trackerStore.replace(parsed.data);
    const n = parsed.data.papers.length;
    setNotice({ kind: "ok", text: `Imported ${n} ${n === 1 ? "paper" : "papers"} from ${file.name}.` });
  }

  return (
    <div>
      <ToolHeader tool={manifest} />

      <p className="mb-6 max-w-prose font-sans text-[15px] text-muted-foreground">
        Your papers are saved in this browser only, not on our server. Export a copy now and then, and use it to move
        to another browser.
      </p>

      <Problems loadError={snapshot.loadError} saveError={snapshot.saveError} />
      {status}

      <section aria-labelledby="st-papers" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="st-papers" className="small-caps-title text-2xl">
            Your papers
          </h2>
          {data.papers.some((p) => p.archived) && (
            <label className="flex items-center gap-2 font-sans text-[15px]">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
              />
              Show archived papers
            </label>
          )}
        </div>

        {visible.length > 0 ? (
          <PaperTable papers={visible} journals={journals} today={today} overdueDays={data.settings.overdueDays} />
        ) : (
          <p className="max-w-prose text-muted-foreground">
            {data.papers.length === 0 ? "No papers yet. Add one to start its list of journals." : "Every paper is archived."}
          </p>
        )}

        {adding || data.papers.length === 0 ? (
          <div className="max-w-prose rounded-md border border-border bg-card p-4">
            <h3 className="mb-3 font-sans text-lg font-semibold">Add a paper</h3>
            <PaperFieldsForm
              idPrefix="st-new"
              submitLabel="Add paper"
              onCancel={data.papers.length > 0 ? () => setAdding(false) : undefined}
              onSubmit={(fields) => {
                const id = crypto.randomUUID();
                if (apply((d) => addPaper(d, id, fields))) {
                  setAdding(false);
                  navigate(paperHref(id));
                  return true;
                }
                return false;
              }}
            />
          </div>
        ) : (
          <Button variant="outline" onClick={() => setAdding(true)}>
            Add a paper
          </Button>
        )}
      </section>

      <section aria-labelledby="st-data" className="mt-12 max-w-prose space-y-4 border-t border-border pt-6">
        <h2 id="st-data" className="small-caps-title text-2xl">
          Your data
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => download(`submission-tracker-${localToday()}.json`, serialize(data), "application/json")}
            disabled={data.papers.length === 0}
          >
            Export (JSON)
          </Button>
          <Button
            variant="outline"
            onClick={() => download(`submission-tracker-${localToday()}.csv`, toCsv(data, journals), "text/csv")}
            disabled={data.papers.length === 0}
          >
            Export for a spreadsheet (CSV)
          </Button>
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-input px-4 font-sans text-[15px] font-semibold hover:bg-muted focus-within:outline-2 focus-within:outline-ring">
            Import (JSON)
            <input type="file" accept="application/json,.json" className="sr-only" onChange={importJson} />
          </label>
        </div>
        <p className="font-sans text-sm text-muted-foreground">Importing replaces everything here with the file’s contents.</p>
        <label className="flex flex-wrap items-center gap-2">
          <span className={label}>Flag a review as overdue after</span>
          <input
            type="number"
            min={1}
            max={3650}
            className="min-h-11 w-24 rounded-md border border-input bg-card px-3 font-sans text-[15px]"
            defaultValue={data.settings.overdueDays}
            key={data.settings.overdueDays}
            onBlur={(e) => {
              const n = Number(e.target.value);
              if (n !== data.settings.overdueDays) {
                apply((d) => setOverdueDays(d, n), `Reviews are now flagged after ${n} days.`);
              }
            }}
          />
          <span className={label}>days</span>
        </label>
        <CustomJournalList data={data} apply={apply} />
      </section>
    </div>
  );
}
