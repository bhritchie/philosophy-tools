import type { Formula } from "./formula";
import { type ParseError, parse } from "./parse";
import { type Tree, startTree } from "./tree";

export * from "./formula";
export * from "./parse";
export * from "./tree";
export * from "./model";
export * from "./examples";

export type ArgumentResult =
  | { ok: true; tree: Tree; premises: Formula[]; conclusion: Formula | undefined }
  | { ok: false; errors: { field: number | "conclusion"; error: ParseError }[] };

/** Parse an argument's premises and conclusion (blank lines are skipped; a blank conclusion tests the premises for consistency) and start its tree. */
export function startArgument(premises: string[], conclusion: string): ArgumentResult {
  const errors: { field: number | "conclusion"; error: ParseError }[] = [];
  const parsed: Formula[] = [];
  premises.forEach((text, i) => {
    if (text.trim() === "") return;
    const r = parse(text);
    if (r.ok) parsed.push(r.formula);
    else errors.push({ field: i, error: r.error });
  });
  let conc: Formula | undefined;
  if (conclusion.trim() !== "") {
    const r = parse(conclusion);
    if (r.ok) conc = r.formula;
    else errors.push({ field: "conclusion", error: r.error });
  }
  if (errors.length) return { ok: false, errors };
  if (parsed.length === 0 && !conc)
    return { ok: false, errors: [{ field: "conclusion", error: { message: "Type a conclusion, or at least one premise.", column: 1 } }] };
  return { ok: true, tree: startTree(parsed, conc), premises: parsed, conclusion: conc };
}
