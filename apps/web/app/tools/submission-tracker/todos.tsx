import {
  type Journal,
  type Paper,
  type Todo,
  addTodo,
  clearDoneTodos,
  currentStatus,
  defaultTodoSource,
  editTodo,
  findJournal,
  openTodoCount,
  removeTodo,
  reorderTodos,
  setTodoDone,
  statusLabel,
} from "@philosophy-tools/engine-submission-tracker";
import { Button, cn } from "@philosophy-tools/ui";
import { type FormEvent, useState } from "react";
import type { Apply } from "./apply";
import { DragHandle, useReorder } from "./reorder";
import { field, label, tinyButton } from "./styles";

/** "2 to-dos still open before you resubmit." — shown in the submit and resubmit boxes. */
export function OpenTodosNote({ paper, verb }: { paper: Paper; verb: string }) {
  const n = openTodoCount(paper);
  if (n === 0) return null;
  return (
    <p className="font-sans text-sm text-muted-foreground" data-testid="st-open-todos">
      <a href="#st-todos" className="prose-link">
        {n} {n === 1 ? "to-do" : "to-dos"} still open
      </a>{" "}
      before you {verb}.
    </p>
  );
}

export function TodoList({
  paper,
  journals,
  today,
  apply,
}: {
  paper: Paper;
  journals: readonly Journal[];
  today: string;
  apply: Apply;
}) {
  const open = paper.todos.filter((t) => !t.done);
  const done = paper.todos.filter((t) => t.done);
  const { listRef, handleProps, rowProps } = useReorder(open.length, (id, to) =>
    apply((d) => reorderTodos(d, paper.id, id, to)),
  );
  const fromName = (t: Todo) => {
    const s = paper.submissions.find((x) => x.id === t.submissionId);
    return s ? (findJournal(journals, s.journalId)?.name ?? s.journalId) : undefined;
  };

  return (
    <section aria-labelledby="st-todos" className="max-w-3xl space-y-2" data-testid="st-todo-section">
      <h2 id="st-todos" tabIndex={-1} className="small-caps-title text-xl">
        To do
      </h2>
      {open.length === 0 ? (
        <p className="text-muted-foreground">Nothing to do before the next submission.</p>
      ) : (
        <>
          <p id="st-todo-help" className="sr-only">
            Drag the handle to reorder, or focus it and use the up and down arrow keys.
          </p>
          <ol ref={listRef} className="divide-y divide-border border-y border-border" data-testid="st-todos">
            {open.map((t, i) => (
              <li key={t.id} {...rowProps(t.id, i)}>
                <DragHandle
                  label={`Reorder “${t.text}”, position ${i + 1} of ${open.length}`}
                  describedBy="st-todo-help"
                  {...handleProps(t.id, i)}
                />
                <TodoRow paper={paper} todo={t} from={fromName(t)} today={today} apply={apply} />
              </li>
            ))}
          </ol>
        </>
      )}
      <AddTodo paper={paper} journals={journals} today={today} apply={apply} />
      {done.length > 0 && (
        <details className="pt-1" data-testid="st-done-todos">
          <summary className="cursor-pointer font-sans text-sm font-semibold text-muted-foreground">
            Done ({done.length})
          </summary>
          <ol className="mt-1 divide-y divide-border">
            {done.map((t) => (
              <li key={t.id} className="flex items-center gap-1 py-1 pr-1 pl-1.5">
                <span className="w-6 shrink-0" />
                <TodoRow paper={paper} todo={t} from={fromName(t)} today={today} apply={apply} />
              </li>
            ))}
          </ol>
          <Button variant="link" className="mt-1 text-sm" onClick={() => apply((d) => clearDoneTodos(d, paper.id), "Cleared the done to-dos.")}>
            Clear done
          </Button>
        </details>
      )}
    </section>
  );
}

function TodoRow({
  paper,
  todo,
  from,
  today,
  apply,
}: {
  paper: Paper;
  todo: Todo;
  from: string | undefined;
  today: string;
  apply: Apply;
}) {
  const [editing, setEditing] = useState(false);

  function save(text: string) {
    if (text.trim() === todo.text) return setEditing(false);
    if (apply((d) => editTodo(d, paper.id, todo.id, text))) setEditing(false);
  }

  return (
    <>
      <input
        type="checkbox"
        className="mx-1.5 size-4 shrink-0 accent-primary"
        aria-label={`Done: ${todo.text}`}
        checked={todo.done}
        onChange={(e) => apply((d) => setTodoDone(d, paper.id, todo.id, e.target.checked, today))}
      />
      {editing ? (
        <input
          className={cn(field, "min-w-0 flex-1")}
          aria-label="Edit to-do"
          defaultValue={todo.text}
          autoFocus
          onBlur={(e) => save(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save(e.currentTarget.value);
            if (e.key === "Escape") setEditing(false);
          }}
        />
      ) : (
        <span className="min-w-0 flex-1">
          <button
            type="button"
            className={cn("text-left", todo.done && "text-muted-foreground line-through")}
            title="Click to edit"
            onClick={() => setEditing(true)}
          >
            {todo.text}
          </button>
          {from && (
            <>
              {" "}
              <span className="font-sans text-sm text-muted-foreground">· from {from}</span>
            </>
          )}
        </span>
      )}
      <Button
        variant="ghost"
        className={cn(tinyButton, "shrink-0")}
        aria-label={`Delete “${todo.text}”`}
        onClick={() => apply((d) => removeTodo(d, paper.id, todo.id), "Deleted the to-do.")}
      >
        ✕
      </Button>
    </>
  );
}

function AddTodo({ paper, journals, today, apply }: { paper: Paper; journals: readonly Journal[]; today: string; apply: Apply }) {
  const [text, setText] = useState("");
  // "" means no submission; undefined means the default (the latest submission).
  const [from, setFrom] = useState<string | undefined>(undefined);
  const fallback = defaultTodoSource(paper);
  const chosen = from !== undefined && (from === "" || paper.submissions.some((s) => s.id === from)) ? from : (fallback ?? "");
  const newestFirst = [...paper.submissions].reverse();

  function add(e: FormEvent) {
    e.preventDefault();
    if (apply((d) => addTodo(d, paper.id, crypto.randomUUID(), text, today, chosen || null))) setText("");
  }

  return (
    <form onSubmit={add} className="flex flex-wrap items-end gap-x-3 gap-y-1" aria-label="Add a to-do">
      <label className="flex min-w-48 flex-1 flex-col gap-1">
        <span className="sr-only">New to-do</span>
        <input
          className={cn(field, "w-full")}
          placeholder="Add a to-do"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      {newestFirst.length > 0 && (
        <label className="flex max-w-full min-w-0 flex-col gap-1">
          <span className={label}>From</span>
          <select className={cn(field, "max-w-full")} value={chosen} onChange={(e) => setFrom(e.target.value)}>
            {newestFirst.map((s) => (
              <option key={s.id} value={s.id}>
                {findJournal(journals, s.journalId)?.name ?? s.journalId} ({statusLabel(currentStatus(s)).toLowerCase()})
              </option>
            ))}
            <option value="">No submission</option>
          </select>
        </label>
      )}
      <Button variant="link" className="min-h-8 text-sm" type="submit">
        Add
      </Button>
    </form>
  );
}
