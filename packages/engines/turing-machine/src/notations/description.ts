/**
 * Turing's standard description (S.D.) and description number (D.N.), §5,
 * read back into a machine. An S.D. is a string over A, C, D, L, R, N and ;
 * and a D.N. is the same with digits 1 to 7.
 */
import { BLANK, type Machine } from "../model";
import { type StandardLine, descriptionNumber, machineFromLines, standardDescription, toStandardForm } from "../standard-form";
import { normaliseSymbol } from "../turing-script";
import { type Notation, ParseError, type PrintResult, header, safeParse, sourceLines } from "./common";
import { parseTapeInput, printTapeInput } from "./turing";

const HEADERS = ["input", "tape", "squares", "symbols"] as const;

/** Turing's convention: S1 is 0 and S2 is 1. */
const DEFAULT_SYMBOLS = ["0", "1"];

const FROM_DIGIT: Record<string, string> = { "1": "A", "2": "C", "3": "D", "4": "L", "5": "R", "6": "N", "7": ";" };

/** Is this text (headers and comments aside) an S.D. or a D.N.? */
export function looksLikeDescription(source: string): boolean {
  const body = sourceLines(source, "#")
    .filter(({ text }) => !header(text, HEADERS))
    .map(({ text }) => text.replace(/\s+/g, ""))
    .join("");
  return (/^[1-7]+$/.test(body) && body.includes("7")) || (/^[ACDLRN;]+$/.test(body) && body.includes(";"));
}

export function parseDescription(source: string): Machine {
  const m: Machine = { startState: "q1", rules: [], input: [], tape: "one-way", figureSquares: true };
  let names = DEFAULT_SYMBOLS;
  let body = "";
  let line: number | undefined;
  for (const { n, text } of sourceLines(source, "#")) {
    const h = header(text, HEADERS);
    if (h) {
      const [key, value] = h;
      if (key === "input") m.input = parseTapeInput(value);
      else if (key === "symbols") names = value.split(/\s+/).filter(Boolean).map(normaliseSymbol);
      else if (key === "tape") {
        if (value !== "one-way" && value !== "two-way") throw new ParseError("tape must be one-way or two-way.", n);
        m.tape = value;
      } else {
        if (!/^(f\/e|plain)$/i.test(value)) throw new ParseError("squares must be F/E or plain.", n);
        m.figureSquares = /^f\/e$/i.test(value);
      }
      continue;
    }
    line ??= n;
    body += text.replace(/\s+/g, "");
  }
  if (!body) throw new ParseError("No description yet.");
  let sd = body;
  if (/^[0-9]+$/.test(body)) {
    const bad = [...body].find((d) => !FROM_DIGIT[d]);
    if (bad) throw new ParseError(`A description number uses only the digits 1 to 7, not ${bad}.`, line);
    sd = [...body].map((d) => FROM_DIGIT[d]).join("");
  } else {
    const bad = [...body].find((c) => !"ACDLRN;".includes(c));
    if (bad) throw new ParseError(`A standard description uses only A, C, D, L, R, N and ;, not “${bad}”.`, line);
  }
  const symbol = (j: number) => (j === 0 ? BLANK : (names[j - 1] ?? `S${j}`));
  const parts = sd.split(";");
  if (parts[parts.length - 1] === "") parts.pop();
  const lines: StandardLine[] = parts.map((part, i) => {
    const x = /^D(A+)D(C*)D(C*)([LRN])D(A+)$/.exec(part);
    if (!x) {
      throw new ParseError(
        `Instruction ${i + 1}, “${part}”, should have the form D A… D C… D C… L/R/N D A… (Turing’s q S S move q).`,
        line,
      );
    }
    const [, from, read, write, move, to] = x as unknown as [string, string, string, string, "L" | "R" | "N", string];
    return { state: `q${from.length}`, read: symbol(read.length), write: symbol(write.length), move, next: `q${to.length}` };
  });
  const machine = machineFromLines(lines, { ...m });
  machine.rules.forEach((r) => (r.line = line));
  return machine;
}

/** The S.D. or D.N., with header lines for whatever the bare description can't say. */
export function printDescription(m: Machine, form: "sd" | "dn"): PrintResult {
  const sf = toStandardForm(m);
  const names = sf.symbols.slice(1);
  for (const s of names) if (/\s/.test(s)) return { ok: false, reason: `The symbol “${s}” contains a space.` };
  const head: string[] = [];
  if (names.some((s, i) => s !== DEFAULT_SYMBOLS[i])) head.push(`symbols: ${names.join(" ")}`);
  const input = printTapeInput(m.input);
  if (input) head.push(`input: ${input}`);
  if (m.tape !== "one-way") head.push(`tape: ${m.tape}`);
  if (!m.figureSquares) head.push("squares: plain");
  const sd = standardDescription(sf);
  const text = form === "sd" ? sd : descriptionNumber(sd);
  return { ok: true, text: head.length ? `${head.join("\n")}\n\n${text}` : text };
}

export const descriptionNotation: Notation = {
  id: "description",
  label: "Standard description (S.D. or D.N.)",
  parse: (s) => safeParse(() => parseDescription(s)),
  print: (m) => printDescription(m, "sd"),
};
