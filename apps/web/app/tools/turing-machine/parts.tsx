import { useEffect, useRef, useState } from "react";
import {
  ASCII_ALIASES,
  BLANK,
  type Machine,
  type NotationId,
  type Rule,
  type Run,
  descriptionNumber,
  notation,
  numberedLine,
  standardDescription,
  statesOf,
  toFraktur,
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

export function TuringTable({ machine, active }: { machine: Machine; active: Rule | undefined }) {
  const rows = turingRows(machine);
  return (
    <div className="overflow-x-auto rounded-md border border-border bg-card">
      <table className="w-full border-collapse text-[15px]" aria-label="The machine in Turing’s notation">
        <thead className="font-sans text-xs text-muted-foreground">
          <tr className="border-b border-border">
            <th scope="col" className="px-3 py-2 text-left font-semibold">m-config.</th>
            <th scope="col" className="px-3 py-2 text-left font-semibold">symbol</th>
            <th scope="col" className="px-3 py-2 text-left font-semibold">operations</th>
            <th scope="col" className="px-3 py-2 text-left font-semibold">final m-config.</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={i}
              data-active={row.rule === active ? "true" : undefined}
              className={cn(row.rule === active && "bg-muted", row.state && i > 0 && "border-t border-border")}
            >
              <td className={cn("px-3 py-1 text-xl", row.rule === active && "border-l-4 border-l-primary")}>{row.state}</td>
              <td className="px-3 py-1">{row.symbol}</td>
              <td className="px-3 py-1">{row.operations}</td>
              <td className="px-3 py-1 text-xl">{row.next}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ------------------------------------------------------------------ tape

export function Tape({ run, version }: { run: Run; version: number }) {
  const width = 31;
  const scroller = useRef<HTMLDivElement>(null);
  // Keep the scanned square in view, centred where the screen is narrow.
  useEffect(() => {
    const box = scroller.current;
    const cell = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !cell) return;
    box.scrollLeft = cell.offsetLeft - box.offsetLeft - box.clientWidth / 2 + cell.clientWidth / 2;
  }, [run, version]);
  const oneWay = run.machine.tape === "one-way";
  const lo = oneWay ? Math.max(0, run.head - Math.floor(width / 2)) : run.head - Math.floor(width / 2);
  const cells = Array.from({ length: width }, (_, i) => lo + i);
  return (
    <div>
      <div ref={scroller} className="overflow-x-auto pb-1">
      <ol
        aria-label="Tape around the head"
        className="flex gap-1 font-mono text-[15px]"
        data-testid="tm-tape"
      >
        {cells.map((pos) => {
          const isHead = pos === run.head;
          const eSquare = run.machine.figureSquares && pos % 2 !== 0;
          return (
            <li
              key={pos}
              aria-current={isHead ? "true" : undefined}
              aria-label={`Square ${pos}${isHead ? ", scanned" : ""}: ${run.read(pos) === BLANK ? "blank" : run.read(pos)}`}
              className={cn(
                "flex h-10 w-8 shrink-0 items-center justify-center rounded-md sm:w-9",
                eSquare ? "bg-muted" : "bg-card",
                isHead ? "border-2 border-primary" : "border border-border",
              )}
            >
              {cellText(run.read(pos))}
            </li>
          );
        })}
      </ol>
      </div>
      {run.machine.figureSquares && (
        <p className="mt-2 font-sans text-xs text-muted-foreground">
          Shaded squares are Turing’s E-squares, kept for working marks; figures go on the F-squares between them.
        </p>
      )}
    </div>
  );
}

export function ConfigurationLog({ log }: { log: ConfigurationEntry[] }) {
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
            <span className="font-serif font-semibold text-primary">{toFraktur(e.state)}</span>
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
  { id: "grid", label: "Transition grid" },
  { id: "yaml", label: "turingmachine.io YAML" },
  { id: "morphett", label: "Morphett" },
];

function translate(machine: Machine, target: Target): { ok: true; text: string } | { ok: false; reason: string } {
  if (target === "standard" || target === "sd" || target === "dn") {
    const sf = toStandardForm(machine);
    if (target === "standard") {
      const states = sf.states.map((s, i) => `q${i + 1} = ${s}`).join(", ");
      const symbols = sf.symbols.map((s, i) => `S${i} = ${s === BLANK ? "blank" : s}`).join(", ");
      return { ok: true, text: `${sf.lines.map((l) => numberedLine(sf, l)).join("\n")}\n\n${states}\n${symbols}\n` };
    }
    const sd = standardDescription(sf);
    return { ok: true, text: target === "sd" ? sd : descriptionNumber(sd) };
  }
  return notation(target).print(machine);
}

export function Translations({ machine, onEdit }: { machine: Machine; onEdit: (id: NotationId, text: string) => void }) {
  const [target, setTarget] = useState<Target>("standard");
  const [copied, setCopied] = useState(false);
  const result = translate(machine, target);
  const sf = toStandardForm(machine);
  const added = sf.states.length - statesOf(machine).length;
  const editable = target !== "standard" && target !== "sd" && target !== "dn";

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
            {editable && (
              <Button variant="ghost" onClick={() => onEdit(target, result.text)}>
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
          <code>input: 1011</code>, <code>tape: two-way</code>, <code>squares: plain</code>.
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
          <strong>Quintuples.</strong> <code className="font-mono text-sm">state symbol write move next</code>, with{" "}
          <code>_</code> for the blank and moves <code>L</code>, <code>R</code>, <code>N</code>. Optional{" "}
          <code>start:</code> and <code>input:</code> lines.
        </p>
        <p>
          <strong>Transition grid.</strong> A header row <code className="font-mono text-sm">state | _ | 0 | 1</code>,
          then one row per state with cells like <code>1R B</code> (write, move, next) or <code>-</code>.
        </p>
        <p>
          <strong>turingmachine.io YAML</strong> and <strong>Morphett</strong> files can be pasted as they are. The
          notation is detected when you paste over the whole machine.
        </p>
        <p className="text-muted-foreground">
          A machine stops when no row applies. Turing’s own machines never stop: they print an infinite sequence,
          shown below the tape.
        </p>
      </div>
    </details>
  );
}
