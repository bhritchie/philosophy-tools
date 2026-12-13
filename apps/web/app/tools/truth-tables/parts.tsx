import { Fragment, type ReactNode, useMemo } from "react";
import {
  type Analysis,
  type Formula,
  type Item,
  type NotationId,
  displayLetter,
  isBinary,
  nodeValues,
  pieces,
  print,
  rowValues,
  subformulas,
} from "@philosophy-tools/engine-truth-tables";
import { cn } from "@philosophy-tools/ui";
import type { Settings } from "./share";

export const label = "font-sans text-sm font-semibold text-muted-foreground";
export const select = "min-h-11 rounded-md border border-input bg-card px-3 font-sans text-[15px]";
export const card = "rounded-lg border border-border bg-card p-4";

/** The table shows at most this many letters (256 rows). */
export const MAX_SHOWN_LETTERS = 8;

export function show(value: boolean, values: Settings["values"]): string {
  return values === "10" ? (value ? "1" : "0") : value ? "T" : "F";
}

/** Printed text with ⊕ scaled down: the serif face lacks it, and the fallback glyph is oversized. */
export function Sym({ text }: { text: string }) {
  if (!text.includes("⊕")) return <>{text}</>;
  return (
    <>
      {text.split("⊕").map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="text-[0.7em]">⊕</span>}
          {part}
        </Fragment>
      ))}
    </>
  );
}

/** A formula in running text. */
export function F({ children }: { children: ReactNode }) {
  return (
    <span className="rounded bg-muted px-1 py-px font-serif whitespace-nowrap">
      {typeof children === "string" ? <Sym text={children} /> : children}
    </span>
  );
}

function roleName(items: readonly Item[], i: number): string {
  const item = items[i] as Item;
  if (item.role === "conclusion") return "Conclusion";
  const same = items.filter((it) => it.role === item.role);
  const n = items.slice(0, i + 1).filter((it) => it.role === item.role).length;
  const base = item.role === "premise" ? "Premise" : "Formula";
  return same.length > 1 ? `${base} ${n}` : base;
}

interface Column {
  key: string;
  header: string;
  /** The value in a row, given the node values of every item in that row. */
  value: (nodes: Map<Formula, boolean>[]) => boolean | undefined;
  main?: boolean;
  letter?: boolean;
  /** Starts a new group (draws a rule on its left). */
  first?: boolean;
}

export function TruthTable({
  items,
  analysis,
  settings,
}: {
  items: readonly Item[];
  analysis: Analysis;
  settings: Settings;
}) {
  const { letters, rows } = analysis;
  const n = settings.notation;
  const counterexamples = useMemo(() => new Set(analysis.argument?.counterexamples ?? []), [analysis]);
  const allTrue = useMemo(() => new Set(analysis.allTrueRows), [analysis]);
  // Mark the rows where a set is all true, unless every formula is equivalent (then it says little).
  const markAllTrue = !analysis.argument && items.length > 1 && analysis.equivalent[0]?.length !== items.length;

  // Column groups: one per item for "under" and "formulas"; one shared group for "subformulas".
  const groups = useMemo(() => {
    if (settings.layout === "subformulas") {
      const seen = new Set<string>();
      const cols: Column[] = [];
      items.forEach((item, i) => {
        for (const g of subformulas(item.formula, (x) => print(x))) {
          if (g.kind === "atom") continue;
          const key = print(g);
          const main = g === item.formula;
          if (seen.has(key)) {
            if (main) {
              const existing = cols.find((c) => c.key === key);
              if (existing) existing.main = true;
            }
            continue;
          }
          seen.add(key);
          cols.push({ key, header: print(g, n), value: (nodes) => nodes[i]?.get(g), main });
        }
      });
      if (cols[0]) cols[0].first = true;
      return [{ title: "Subformulas, built up from the letters", cols }];
    }
    return items.map((item, i) => {
      if (settings.layout === "formulas") {
        return {
          title: roleName(items, i),
          cols: [
            {
              key: `${i}`,
              header: print(item.formula, n),
              value: (nodes: Map<Formula, boolean>[]) => nodes[i]?.get(item.formula),
              main: true,
              first: true,
            },
          ] as Column[],
        };
      }
      const ps = pieces(item.formula, n);
      return {
        title: roleName(items, i),
        cols: ps.map(
          (p, j): Column => ({
            key: `${i}-${j}`,
            header: p.text,
            value: (nodes) => (p.node ? nodes[i]?.get(p.node) : undefined),
            main: p.node === item.formula,
            letter: p.role === "letter" || p.role === "constant",
            first: j === 0,
          }),
        ),
      };
    });
  }, [items, settings.layout, n]);

  const body = [];
  for (let r = 0; r < rows; r++) {
    const values = rowValues(r, letters.length, settings.order);
    const valuation = Object.fromEntries(letters.map((l, j) => [l, values[j] as boolean]));
    const nodes = items.map((it) => nodeValues(it.formula, valuation));
    const bad = counterexamples.has(r);
    const good = markAllTrue && allTrue.has(r);
    body.push(
      <tr
        key={r}
        className={cn("border-t border-border", bad && "bg-destructive/10", good && "bg-success/10")}
        data-testid={bad ? "tt-counterexample" : good ? "tt-all-true" : undefined}
      >
        <th scope="row" className="px-2 py-1 text-right font-sans text-xs font-normal text-muted-foreground">
          {r + 1}
        </th>
        {letters.map((l, j) => (
          <td key={l} className={cn("px-2 py-1 text-center", j === 0 && "border-l border-border")}>
            {show(values[j] as boolean, settings.values)}
          </td>
        ))}
        {groups.map((g, gi) =>
          g.cols.map((c) => {
            const v = c.value(nodes);
            return (
              <td
                key={`${gi}-${c.key}`}
                className={cn(
                  "px-1.5 py-1 text-center",
                  c.first && "border-l border-border pl-3",
                  c.main ? "font-bold text-foreground" : "text-muted-foreground",
                  c.letter && "opacity-70",
                )}
              >
                {v === undefined ? "" : show(v, settings.values)}
              </td>
            );
          }),
        )}
        {(analysis.argument || markAllTrue) && (
          <td className="border-l border-border px-3 py-1 font-sans text-sm">
            {bad ? "counterexample" : good ? "all true" : ""}
          </td>
        )}
      </tr>,
    );
  }

  return (
    <div className="w-fit max-w-full overflow-x-auto rounded-lg border border-border bg-card">
      <table className="font-serif text-[17px] tabular-nums" data-testid="tt-table">
        <caption className="sr-only">
          Truth table: {rows} {rows === 1 ? "row" : "rows"}, one for each way of assigning values to{" "}
          {letters.length === 0 ? "no sentence letters" : letters.map(displayLetter).join(", ")}.
        </caption>
        <thead>
          <tr className="font-sans text-xs text-muted-foreground">
            <td />
            {letters.length > 0 && (
              <th scope="colgroup" colSpan={letters.length} className="border-l border-border px-2 pt-2 font-normal">
                Letters
              </th>
            )}
            {groups.map((g) => (
              <th
                key={g.title}
                scope="colgroup"
                colSpan={g.cols.length}
                className="border-l border-border px-3 pt-2 text-left font-normal"
              >
                {g.title}
              </th>
            ))}
            {(analysis.argument || markAllTrue) && <td className="border-l border-border" />}
          </tr>
          <tr>
            <th scope="col" className="px-2 py-1 font-sans text-xs font-normal text-muted-foreground">
              <span className="sr-only">Row</span>
            </th>
            {letters.map((l, j) => (
              <th key={l} scope="col" className={cn("px-2 py-1 text-center font-semibold", j === 0 && "border-l border-border")}>
                {displayLetter(l)}
              </th>
            ))}
            {groups.map((g, gi) => (
              <Fragment key={gi}>
                {g.cols.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    className={cn(
                      "px-1.5 py-1 text-center whitespace-nowrap",
                      c.first && "border-l border-border pl-3",
                      c.main ? "font-bold" : "font-normal",
                      c.main && settings.layout === "under" && "underline decoration-primary decoration-2 underline-offset-4",
                    )}
                  >
                    <Sym text={c.header} />
                  </th>
                ))}
              </Fragment>
            ))}
            {(analysis.argument || markAllTrue) && (
              <th scope="col" className="border-l border-border px-3 py-1 text-left font-sans text-xs font-normal text-muted-foreground">
                Note
              </th>
            )}
          </tr>
        </thead>
        <tbody>{body}</tbody>
      </table>
    </div>
  );
}

function premisesInconsistent(items: readonly Item[], analysis: Analysis): boolean {
  const premises = analysis.columns.filter((_, i) => items[i]?.role === "premise");
  if (premises.length === 0) return false;
  for (let r = 0; r < analysis.rows; r++) if (premises.every((c) => c[r] === 1)) return false;
  return true;
}

function listRows(rows: readonly number[]): string {
  const shown = rows.slice(0, 12).map((r) => String(r + 1));
  const more = rows.length - shown.length;
  const text = shown.length > 1 ? `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}` : (shown[0] ?? "");
  return more > 0 ? `${shown.join(", ")} and ${more.toLocaleString("en")} more` : text;
}

function rowWord(rows: readonly number[]): string {
  return rows.length === 1 ? "Row" : "Rows";
}

/** What the table shows, in sentences. */
export function Verdicts({
  items,
  analysis,
  notation,
  order,
}: {
  items: readonly Item[];
  analysis: Analysis;
  notation: NotationId;
  order: Settings["order"];
}) {
  const name = (i: number) => <F>{print((items[i] as Item).formula, notation)}</F>;
  const out: ReactNode[] = [];
  const { argument } = analysis;

  if (argument) {
    const counter = argument.counterexamples[0];
    let assignment = "";
    if (counter !== undefined) {
      const values = rowValues(counter, analysis.letters.length, order);
      assignment = analysis.letters.map((l, j) => `${displayLetter(l)} ${values[j] ? "true" : "false"}`).join(", ");
    }
    out.push(
      <p key="argument" data-testid="tt-validity" className="text-lg">
        {argument.valid ? (
          <>
            <strong>Valid.</strong> No row makes every premise true and the conclusion false.
            {premisesInconsistent(items, analysis)
              ? " No row makes the premises all true, so no row can be a counterexample."
              : ""}
          </>
        ) : (
          <>
            <strong>Invalid.</strong> {rowWord(argument.counterexamples)} {listRows(argument.counterexamples)}{" "}
            {argument.counterexamples.length === 1 ? "makes" : "make"} every premise true and the conclusion false: for
            example, {assignment}.
          </>
        )}
      </p>,
    );
  }

  if (!argument && items.length > 1) {
    out.push(
      <p key="consistency" data-testid="tt-consistency">
        {analysis.allTrueRows.length > 0 ? (
          <>
            <strong>Consistent.</strong> {rowWord(analysis.allTrueRows)} {listRows(analysis.allTrueRows)}{" "}
            {analysis.allTrueRows.length === 1 ? "makes" : "make"} every formula true.
          </>
        ) : (
          <>
            <strong>Inconsistent.</strong> No row makes every formula true.
          </>
        )}
      </p>,
    );
  }

  if (!argument && items.length > 1) {
    const eq = analysis.equivalent;
    out.push(
      <div key="equivalence" data-testid="tt-equivalence">
        {eq.length === 0 ? (
          <p>
            {items.length === 2 ? (
              <>
                <strong>Not equivalent.</strong> The two columns differ in at least one row.
              </>
            ) : (
              "No two formulas are equivalent."
            )}
          </p>
        ) : (
          eq.map((group) => (
            <p key={group.join()}>
              <strong>Equivalent:</strong>{" "}
              {group.map((i, k) => (
                <Fragment key={i}>
                  {k > 0 && (k === group.length - 1 ? " and " : ", ")}
                  {name(i)}
                </Fragment>
              ))}{" "}
              have the same column.
            </p>
          ))
        )}
      </div>,
    );
  }

  out.push(
    <ul key="each" className="space-y-1" data-testid="tt-status">
      {items.map((item, i) => {
        const v = analysis.verdicts[i];
        if (!v) return null;
        const word = v.status === "tautology" ? "a tautology" : v.status === "contradiction" ? "a contradiction" : "contingent";
        return (
          <li key={i}>
            {name(i)} is <strong>{word}</strong>: true in {v.trueRows.toLocaleString("en")} of{" "}
            {analysis.rows.toLocaleString("en")} {analysis.rows === 1 ? "row" : "rows"}.
          </li>
        );
      })}
    </ul>,
  );

  return <div className="space-y-3">{out}</div>;
}

/** A small table defining connectives, for the Learn tab. */
export function DefinitionTable({ formulas, caption }: { formulas: Formula[]; caption: string }) {
  const letters = [...new Set(formulas.flatMap((f) => collectLetters(f)))].sort();
  const rows = 2 ** letters.length;
  return (
    <table className="rounded-lg border border-border bg-card font-serif text-[17px]">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {letters.map((l) => (
            <th key={l} scope="col" className="px-3 py-1">
              {l}
            </th>
          ))}
          {formulas.map((f, i) => (
            <th key={i} scope="col" className={cn("px-3 py-1 whitespace-nowrap", i === 0 && "border-l border-border")}>
              <Sym text={print(f)} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rows }, (_, r) => {
          const values = rowValues(r, letters.length);
          const valuation = Object.fromEntries(letters.map((l, j) => [l, values[j] as boolean]));
          return (
            <tr key={r} className="border-t border-border">
              {values.map((v, j) => (
                <td key={j} className="px-3 py-1 text-center">
                  {v ? "T" : "F"}
                </td>
              ))}
              {formulas.map((f, i) => (
                <td key={i} className={cn("px-3 py-1 text-center font-bold", i === 0 && "border-l border-border")}>
                  {nodeValues(f, valuation).get(f) ? "T" : "F"}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function collectLetters(f: Formula): string[] {
  if (f.kind === "atom") return [f.name];
  if (f.kind === "not") return collectLetters(f.operand);
  if (isBinary(f)) return [...collectLetters(f.left), ...collectLetters(f.right)];
  return [];
}
