import { Fragment, useEffect, useRef, useState } from "react";
import {
  ASCII_ALIASES,
  BLANK,
  type Machine,
  type NotationId,
  type Op,
  type Rule,
  type Run,
  notation,
  numberedLine,
  printDescription,
  opInstruction,
  opsDone,
  stateLabel,
  statesOf,
  toStandardForm,
  turingRows,
} from "@philosophy-tools/engine-turing-machine";
import { Button, cn } from "@philosophy-tools/ui";
import type { ConfigurationEntry } from "./run-store";

const label = "font-sans text-sm font-semibold text-muted-foreground";

/** A symbol as Turing would show it on the tape (blank is an empty square). */
function cellText(s: string): string {
  return s === BLANK ? "" : s;
}

// ------------------------------------------------------------------ Turing's table

export function TuringTable({
  machine,
  next,
  last,
}: {
  machine: Machine;
  next: Rule | undefined;
  last: Rule | undefined;
}) {
  const rows = turingRows(machine);
  return (
    <div className="overflow-x-auto rounded-md border border-border bg-card">
      <table className="w-full border-collapse text-[15px]" aria-label="The machine in Turing’s notation">
        <thead className="font-sans text-xs text-muted-foreground">
          <tr className="border-b border-border">
            <th scope="col" className="w-12 px-2 py-2 text-left font-semibold">
              <span className="sr-only">Step</span>
            </th>
            <th scope="col" className="px-2 py-2 text-left font-semibold sm:px-3">m-config.</th>
            <th scope="col" className="px-2 py-2 text-left font-semibold sm:px-3">symbol</th>
            <th scope="col" className="px-2 py-2 text-left font-semibold sm:px-3">operations</th>
            <th scope="col" className="px-2 py-2 text-left font-semibold sm:px-3">final m-config.</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const isNext = row.covers(next);
            const isLast = row.covers(last);
            const firstLibraryRow = row.library && !rows[i - 1]?.library;
            return (
              <Fragment key={i}>
              {firstLibraryRow && (
                <tr className="border-t-2 border-border">
                  <th scope="rowgroup" colSpan={5} className="small-caps-title px-3 pt-4 pb-1 text-left text-muted-foreground">
                    Turing’s skeleton tables in use
                  </th>
                </tr>
              )}
              <tr
                data-active={isNext ? "true" : undefined}
                data-last={isLast ? "true" : undefined}
                className={cn(isNext && "bg-muted", row.state && i > 0 && "border-t border-border")}
              >
                <td
                  className={cn(
                    "px-2 py-1 font-sans text-[11px] leading-tight font-semibold tracking-wide uppercase",
                    isNext ? "border-l-4 border-l-primary text-primary" : "border-l-4 border-l-transparent",
                    !isNext && isLast && "text-muted-foreground",
                  )}
                >
                  {isNext && <span className="block">next</span>}
                  {isLast && <span className="block font-normal text-muted-foreground">last</span>}
                </td>
                <td className="px-2 py-1 sm:px-3 text-xl">{row.state}</td>
                <td className="px-2 py-1 sm:px-3">{row.symbol}</td>
                <td className="px-2 py-1 sm:px-3">{row.operations}</td>
                <td className="px-2 py-1 sm:px-3 text-xl">{row.next}</td>
              </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ------------------------------------------------------------------ transition

function sym(s: string): string {
  return s === BLANK ? "None" : s;
}

function State({ run, name }: { run: Run; name: string }) {
  return <span className="font-serif text-lg">{stateLabel(run.machine, name)}</span>;
}

/** "Next" and "Last step" lines: what is about to happen and what just did. */
export function Transition({ run }: { run: Run }) {
  const next = run.nextRule();
  const last = run.last;
  const done = run.opsDone;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[17px]" data-testid="tm-transition">
      <dt className="pt-0.5 font-sans text-xs font-semibold tracking-wide text-primary uppercase">Next</dt>
      <dd data-testid="tm-next">
        {next ? (
          <>
            {run.midStep ? "Continuing the row for " : "In "}
            <State run={run} name={run.state} />, scanning {sym(run.rowScanned)}:{" "}
            {next.ops.length === 0
              ? "no operations"
              : next.ops.map((op: Op, i) => (
                  <span key={i}>
                    {i > 0 && ", "}
                    <span
                      className={cn(
                        i < done && "text-muted-foreground line-through",
                        i === done && run.midStep && "font-semibold underline decoration-primary decoration-2 underline-offset-4",
                      )}
                    >
                      {opInstruction(op)}
                    </span>
                  </span>
                ))}
            , then go to <State run={run} name={next.next} />.
            {run.midStep && (
              <span className="ml-2 font-sans text-sm text-muted-foreground">
                (operation {done + 1} of {next.ops.length})
              </span>
            )}
          </>
        ) : (
          <span className="text-muted-foreground">
            {run.status.kind === "error" ? run.status.message : "No row applies, so the machine has halted."}
          </span>
        )}
      </dd>
      <dt className="pt-0.5 font-sans text-xs font-semibold tracking-wide text-muted-foreground uppercase">Last step</dt>
      <dd data-testid="tm-last" className="text-muted-foreground">
        {last ? (
          <>
            In <State run={run} name={last.from} />, scanning {sym(last.scanned)}: {opsDone(last.rule.ops)}, and{" "}
            {last.rule.next === last.from ? "stayed in " : "went to "}
            <State run={run} name={last.rule.next} />.
          </>
        ) : (
          "None yet."
        )}
      </dd>
    </dl>
  );
}

// ------------------------------------------------------------------ tape

function badge(op: Op | undefined): string | undefined {
  if (!op) return undefined;
  if (op.kind === "move") return op.dir === "L" ? "← L" : op.dir === "R" ? "R →" : "N";
  return op.kind === "erase" ? "E" : `P${op.symbol}`;
}

export function Tape({ run, version, smooth }: { run: Run; version: number; smooth: boolean }) {
  const scroller = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const oneWay = run.machine.tape === "one-way";
  const reach = 300;
  let lo = oneWay ? 0 : Math.min(run.min, run.head) - 8;
  let hi = Math.max(run.max, run.head) + 8;
  hi = Math.max(hi, lo + 30);
  lo = Math.max(lo, run.head - reach);
  hi = Math.min(hi, run.head + reach);
  const cells = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const written = new Set(run.midStep ? [] : (run.last?.written ?? []));
  const next = badge(run.nextOp());

  // Slide the head marker to the scanned square and keep it in view.
  useEffect(() => {
    const box = scroller.current;
    const head = marker.current;
    const cell = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !head || !cell) return;
    head.style.transform = `translateX(${cell.offsetLeft}px)`;
    head.style.width = `${cell.offsetWidth}px`;
    head.style.opacity = "1";
    const target = cell.offsetLeft - box.clientWidth / 2 + cell.offsetWidth / 2;
    box.scrollTo({ left: target, behavior: smooth ? "smooth" : "auto" });
  }, [run, version, smooth]);

  return (
    <div>
      <div ref={scroller} className="overflow-x-auto pb-1">
        <div className="relative w-max pt-7">
          <div
            ref={marker}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-[calc(100%-0.25rem)] opacity-0 motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out"
          >
            {next && (
              <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 rounded-sm bg-primary px-1.5 font-sans text-[11px] leading-5 font-semibold whitespace-nowrap text-primary-foreground">
                {next}
              </span>
            )}
            <span className="absolute inset-x-0 bottom-0 h-10 rounded-md border-2 border-primary" />
          </div>
          <ol aria-label="Tape around the head" className="flex gap-1 font-mono text-[15px]" data-testid="tm-tape">
            {cells.map((pos) => {
              const isHead = pos === run.head;
              const eSquare = run.machine.figureSquares && pos % 2 !== 0;
              const symbol = run.read(pos);
              return (
                <li
                  key={pos}
                  data-pos={pos}
                  data-written={written.has(pos) ? "true" : undefined}
                  aria-current={isHead ? "true" : undefined}
                  aria-label={`Square ${pos}${isHead ? ", scanned" : ""}${written.has(pos) ? ", just written" : ""}: ${symbol === BLANK ? "blank" : symbol}`}
                  className={cn(
                    "flex h-10 w-8 shrink-0 items-center justify-center rounded-md border border-border sm:w-9",
                    written.has(pos) ? "bg-primary/15 font-semibold" : eSquare ? "bg-muted" : "bg-card",
                  )}
                >
                  {cellText(symbol)}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <p className="mt-2 font-sans text-xs text-muted-foreground">
        The outlined square is the scanned one; its label is the next operation.{" "}
        {written.size > 0 && "Tinted squares were written by the last step. "}
        {run.machine.figureSquares &&
          "Shaded squares are Turing’s E-squares, kept for working marks; figures go on the F-squares between them."}
      </p>
    </div>
  );
}

export function ConfigurationLog({ log, machine }: { log: ConfigurationEntry[]; machine: Machine }) {
  const recent = log.slice(-40).reverse();
  return (
    <details className="mt-4">
      <summary className="cursor-pointer font-sans text-sm font-semibold">Complete configurations</summary>
      <p className="mt-2 font-sans text-xs text-muted-foreground">
        As in Turing’s §2: the tape, with the m-configuration written just before the scanned square. Newest first.
      </p>
      <ol className="mt-2 max-h-64 overflow-auto rounded-md border border-border bg-card p-3 font-mono text-sm">
        {recent.map((e) => (
          <li key={e.step} className="whitespace-pre">
            <span className="inline-block w-14 text-muted-foreground">{e.step}</span>
            {e.before.map(cellText).map((c) => c || " ").join("")}
            <span className="font-serif font-semibold text-primary">{stateLabel(machine, e.state)}</span>
            {e.after.map(cellText).map((c) => c || " ").join("")}
          </li>
        ))}
      </ol>
    </details>
  );
}

// ------------------------------------------------------------------ translations

type Target = "standard" | "sd" | "dn" | NotationId;

const TARGETS: { id: Target; label: string }[] = [
  { id: "standard", label: "Turing’s standard form (§5)" },
  { id: "sd", label: "Standard description (S.D.)" },
  { id: "dn", label: "Description number (D.N.)" },
  { id: "turing", label: "Turing’s table" },
  { id: "quintuples", label: "Quintuples" },
  { id: "quadruples", label: "Quadruples (Post, Davis)" },
  { id: "grid", label: "Transition grid" },
  { id: "yaml", label: "turingmachine.io YAML" },
  { id: "morphett", label: "Morphett" },
  { id: "bbchallenge", label: "bbchallenge (1RB1LB_1LA1RZ)" },
];

function translate(machine: Machine, target: Target): { ok: true; text: string } | { ok: false; reason: string } {
  if (target === "standard") {
    const sf = toStandardForm(machine);
    const states = sf.states.map((s, i) => `q${i + 1} = ${s}`).join(", ");
    const symbols = sf.symbols.map((s, i) => `S${i} = ${s === BLANK ? "blank" : s}`).join(", ");
    return { ok: true, text: `${sf.lines.map((l) => numberedLine(sf, l)).join("\n")}\n\n${states}\n${symbols}\n` };
  }
  if (target === "sd" || target === "dn") return printDescription(machine, target);
  if (target === "description") return printDescription(machine, "sd");
  return notation(target).print(machine);
}

/** The notation to edit a translation in. */
function editAs(target: Target): NotationId | undefined {
  if (target === "standard") return undefined;
  return target === "sd" || target === "dn" ? "description" : target;
}

export function Translations({ machine, onEdit }: { machine: Machine; onEdit: (id: NotationId, text: string) => void }) {
  const [target, setTarget] = useState<Target>("standard");
  const [copied, setCopied] = useState(false);
  const result = translate(machine, target);
  const sf = toStandardForm(machine);
  const added = sf.states.length - statesOf(machine).length;
  const editId = editAs(target);

  async function copy(text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function download(text: string) {
    const ext = target === "yaml" ? "yaml" : "txt";
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `turing-machine-${target}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className={label}>Translate to</span>
          <select
            className="min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]"
            value={target}
            onChange={(e) => setTarget(e.target.value as Target)}
          >
            {TARGETS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        {result.ok && (
          <>
            <Button variant="outline" onClick={() => copy(result.text)}>
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button variant="outline" onClick={() => download(result.text)}>
              Download
            </Button>
            {editId && (
              <Button variant="ghost" onClick={() => onEdit(editId, result.text)}>
                Edit in this notation
              </Button>
            )}
          </>
        )}
      </div>
      <p className="mt-3 font-sans text-sm text-muted-foreground" data-testid="tm-translation-stats">
        In standard form, {machine.rules.length} {machine.rules.length === 1 ? "row becomes" : "rows become"}{" "}
        {sf.lines.length} {sf.lines.length === 1 ? "line" : "lines"}
        {added > 0 ? `, with ${added} new m-configuration${added === 1 ? "" : "s"}` : ""}.
      </p>
      {result.ok ? (
        <pre
          className="mt-3 max-h-96 overflow-auto rounded-md border border-border bg-card p-4 font-mono text-sm break-all whitespace-pre-wrap"
          data-testid="tm-translation"
        >
          {result.text}
        </pre>
      ) : (
        <p className="mt-3 font-sans text-[15px] text-destructive" role="status">
          This machine can’t be written in that notation. {result.reason}
        </p>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ help

export function NotationHelp() {
  return (
    <details className="mt-10 max-w-prose">
      <summary className="cursor-pointer font-sans text-[15px] font-semibold">How to write a machine</summary>
      <div className="mt-3 space-y-4 text-[17px]">
        <p>
          <strong>Turing’s table.</strong> One row per line:{" "}
          <code className="font-mono text-sm">m-config | symbol | operations | final m-config</code>. Leave the
          first column empty to continue the m-configuration above. Operations are <code>P</code> followed by a
          symbol (print), <code>E</code> (erase), <code>L</code>, <code>R</code> and <code>N</code> (no move),
          separated by commas. The symbol column takes a symbol, <code>None</code>, <code>Any</code>,{" "}
          <code>not x</code>, <code>x or y</code>, or nothing (any symbol at all). Optional first lines:{" "}
          <code>input: 1011</code>, <code>tape: two-way</code>, <code>squares: plain</code>,{" "}
          <code>start: b</code>.
        </p>
        <p>You can type plain ASCII; the table always shows Turing’s notation:</p>
        <table className="font-sans text-sm">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="pr-6 font-semibold">Type</th>
              <th className="pr-6 font-semibold">Shown as</th>
              <th className="font-semibold">Meaning</th>
            </tr>
          </thead>
          <tbody>
            {ASCII_ALIASES.map((a) => (
              <tr key={a.ascii}>
                <td className="pr-6 font-mono">{a.ascii}</td>
                <td className="pr-6 font-serif text-base">{a.turing}</td>
                <td>{a.meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <strong>m-functions (Turing’s §4).</strong> An m-configuration can take variables, as in{" "}
          <code className="font-mono text-sm">go(C, α) | | Pα, R | C</code>. Capital letters stand for
          m-configurations and Greek letters for symbols (type <code>alpha</code>, <code>beta</code>, … if you like).
          A Greek letter in the symbol column that isn’t a variable matches any non-blank symbol and names it, as in
          Turing’s 𝔠₁. Add <code>use: turing</code> to use Turing’s skeleton tables (𝔣, 𝔢, 𝔭𝔢, 𝔠, 𝔠𝔢, 𝔯𝔢, 𝔠𝔭,
          𝔠𝔭𝔢, 𝔮 and the rest); the rows you use are listed under your table. The machine runs the table that
          substitution produces, and the translations show that full table.
        </p>
        <p>
          <strong>Quintuples.</strong> <code className="font-mono text-sm">state symbol write move next</code>, with{" "}
          <code>_</code> for the blank and moves <code>L</code>, <code>R</code>, <code>N</code>. Optional{" "}
          <code>start:</code> and <code>input:</code> lines.
        </p>
        <p>
          <strong>Transition grid.</strong> A header row <code className="font-mono text-sm">state | _ | 0 | 1</code>,
          then one row per state with cells like <code>1R B</code> (write, move, next) or <code>-</code>.
        </p>
        <p>
          <strong>Quadruples</strong> (Post, Davis, Boolos and Jeffrey).{" "}
          <code className="font-mono text-sm">state symbol action next</code>, where the action is <code>L</code>,{" "}
          <code>R</code> or a symbol to write: each instruction writes or moves, never both.
        </p>
        <p>
          <strong>Standard description or description number.</strong> Paste Turing’s S.D. (letters{" "}
          <code>A C D L R N ;</code>) or D.N. (digits 1 to 7) to get the machine back, with m-configurations
          numbered 𝔮1, 𝔮2, …. S1 is 0 and S2 is 1; name other symbols with a line like{" "}
          <code>symbols: 0 1 ə x</code>.
        </p>
        <p>
          <strong>bbchallenge</strong> strings like <code className="font-mono text-sm">1RB1LB_1LA1RZ</code>, the
          busy-beaver community’s format: one group per state (A, B, …), three characters per symbol read (write,
          move, next state), 0 for the blank, <code>---</code> for no rule, and Z to halt.
        </p>
        <p>
          <strong>turingmachine.io YAML</strong> and <strong>Morphett</strong> files can be pasted as they are. The
          notation of anything above is detected when you paste over the whole machine.
        </p>
        <p className="text-muted-foreground">
          A machine stops when no row applies. Turing’s own machines never stop: they print an infinite sequence,
          shown below the tape.
        </p>
      </div>
    </details>
  );
}
