import { BLANK, type Machine, type Problem } from "../model";

export type NotationId = "turing" | "quintuples" | "quadruples" | "grid" | "yaml" | "morphett" | "description" | "bbchallenge";

export interface ParseResult {
  machine?: Machine;
  problems: Problem[];
}

export type PrintResult = { ok: true; text: string } | { ok: false; reason: string };

export interface Notation {
  id: NotationId;
  label: string;
  /** Can be edited and pasted, as well as shown. */
  parse(source: string): ParseResult;
  print(machine: Machine): PrintResult;
}

export class ParseError extends Error {
  constructor(
    message: string,
    readonly line?: number,
  ) {
    super(message);
  }
}

/** Wrap a throwing parser into a ParseResult. */
export function safeParse(fn: () => Machine): ParseResult {
  try {
    return { machine: fn(), problems: [] };
  } catch (e) {
    if (e instanceof ParseError) return { problems: [{ severity: "error", message: e.message, line: e.line }] };
    throw e;
  }
}

export interface SourceLine {
  n: number;
  text: string;
}

/**
 * Non-empty, trimmed lines with comments removed. A `#` comment fills a whole
 * line (so `#` can still be a symbol); a `;` comment starts anywhere after
 * whitespace, as in Morphett's format.
 */
export function sourceLines(source: string, comment: "#" | ";"): SourceLine[] {
  const out: SourceLine[] = [];
  source.split(/\r?\n/).forEach((raw, i) => {
    let text = raw.trim();
    if (comment === "#") {
      if (text.startsWith("#")) text = "";
    } else {
      const at = text.search(/(^|\s);/);
      if (at >= 0) text = text.slice(0, at);
    }
    text = text.trim();
    if (text) out.push({ n: i + 1, text });
  });
  return out;
}

/** The first symbol a notation can't write unambiguously, with the reason. */
export function reservedSymbol(symbols: string[], reserved: Record<string, string>): string | undefined {
  for (const s of symbols) {
    if (s === BLANK) continue;
    if (/\s/.test(s)) return `The symbol “${s}” contains a space.`;
    for (const [token, why] of Object.entries(reserved)) {
      if (s === token || (token.length === 1 && s.includes(token))) return `The symbol “${s}” can’t be written here: ${why}`;
    }
  }
  return undefined;
}

/** A `key: value` header line, e.g. `input: 1011`. */
export function header(text: string, keys: readonly string[]): [string, string] | undefined {
  const m = /^([a-z ]+):\s*(.*)$/i.exec(text);
  if (!m) return undefined;
  const key = (m[1] as string).trim().toLowerCase();
  return keys.includes(key) ? [key, (m[2] as string).trim()] : undefined;
}

export function padTable(rows: string[][], sep = " | "): string {
  const widths: number[] = [];
  for (const r of rows) r.forEach((c, i) => (widths[i] = Math.max(widths[i] ?? 0, [...c].length)));
  return rows
    .map((r) =>
      r
        .map((c, i) => (i === r.length - 1 ? c : c + " ".repeat((widths[i] ?? 0) - [...c].length)))
        .join(sep)
        .trimEnd(),
    )
    .join("\n");
}

export function hasSpace(s: string): boolean {
  return /\s/.test(s);
}
