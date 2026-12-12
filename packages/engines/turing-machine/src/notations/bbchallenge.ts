/**
 * The busy-beaver community's standard text format (bbchallenge.org), e.g.
 * `1RB1LB_1LA1RZ`: one group per state (A, B, C, …), three characters per
 * symbol read (0 is the blank): the digit to write, L or R, and the next
 * state. `---` leaves a transition undefined; a next state with no group
 * (conventionally Z) halts.
 */
import { BLANK, type Machine, type Op } from "../model";
import { toStandardForm, withoutStationaryMoves } from "../standard-form";
import { type Notation, ParseError, type PrintResult, header, safeParse, sourceLines } from "./common";
import { parseTapeInput, printTapeInput } from "./turing";

const HEADERS = ["input", "tape", "squares"] as const;
const BODY = /^([0-9][LR][A-Z]|---)+(_([0-9][LR][A-Z]|---)+)*$/;

export function looksLikeBbchallenge(source: string): boolean {
  const body = sourceLines(source, "#").filter(({ text }) => !header(text, HEADERS));
  return body.length === 1 && BODY.test((body[0] as { text: string }).text);
}

const symbolOf = (d: number) => (d === 0 ? BLANK : String(d));

export function parseBbchallenge(source: string): Machine {
  const m: Machine = { startState: "A", rules: [], input: [], tape: "two-way", figureSquares: false };
  let found = false;
  for (const { n, text } of sourceLines(source, "#")) {
    const h = header(text, HEADERS);
    if (h) {
      const [key, value] = h;
      if (key === "input") m.input = parseTapeInput(value);
      else if (key === "tape") {
        if (value !== "one-way" && value !== "two-way") throw new ParseError("tape must be one-way or two-way.", n);
        m.tape = value;
      } else m.figureSquares = /^f\/e$/i.test(value);
      continue;
    }
    if (found) throw new ParseError("Expected the whole machine on one line, like 1RB1LB_1LA1RZ.", n);
    found = true;
    const groups = text.split("_");
    const width = (groups[0] as string).length;
    if (groups.length > 26) throw new ParseError("At most 26 states (A to Z).", n);
    groups.forEach((g, i) => {
      if (g.length !== width || width % 3 !== 0 || width === 0) {
        throw new ParseError(`State ${String.fromCharCode(65 + i)}: every state needs three characters per symbol.`, n);
      }
      const k = width / 3;
      for (let j = 0; j < k; j++) {
        const t = g.slice(3 * j, 3 * j + 3);
        if (t === "---") continue;
        const x = /^([0-9])([LR])([A-Z])$/.exec(t);
        if (!x) throw new ParseError(`“${t}” should be a digit, L or R, and a state letter, or ---.`, n);
        const d = Number(x[1]);
        if (d >= k) throw new ParseError(`“${t}” writes ${d}, but the machine reads only ${k} symbols.`, n);
        const ops: Op[] = [d === 0 ? { kind: "erase" } : { kind: "print", symbol: String(d) }];
        ops.push({ kind: "move", dir: x[2] as "L" | "R" });
        m.rules.push({ state: String.fromCharCode(65 + i), cond: { kind: "symbols", symbols: [symbolOf(j)] }, ops, next: x[3] as string, line: n });
      }
    });
  }
  if (!found) throw new ParseError("No machine yet. Paste one like 1RB1LB_1LA1RZ.");
  return m;
}

export function printBbchallenge(m: Machine): PrintResult {
  const sf = toStandardForm(m);
  for (const s of sf.symbols) {
    if (s !== BLANK && !/^[1-9]$/.test(s)) {
      return { ok: false, reason: `The symbol “${s}” isn’t a digit from 1 to 9: this format writes symbols as digits, with 0 for the blank.` };
    }
  }
  const lines = withoutStationaryMoves(sf);
  const states = [sf.machine.startState];
  for (const l of lines) if (!states.includes(l.state)) states.push(l.state);
  if (states.length > 25) return { ok: false, reason: "This format has letters for at most 25 states besides Z." };
  const letter = (s: string) => {
    const i = states.indexOf(s);
    return i < 0 ? "Z" : String.fromCharCode(65 + i);
  };
  const k = Math.max(2, ...sf.symbols.map((s) => (s === BLANK ? 0 : Number(s))).map((d) => d + 1));
  const digit = (s: string) => (s === BLANK ? "0" : s);
  const groups = states.map((state) => {
    let g = "";
    for (let j = 0; j < k; j++) {
      const l = lines.find((x) => x.state === state && x.read === symbolOf(j));
      g += l ? `${digit(l.write)}${l.move}${letter(l.next)}` : "---";
    }
    return g;
  });
  const head: string[] = [];
  const input = printTapeInput(m.input);
  if (input) head.push(`input: ${input}`);
  if (m.tape === "one-way") head.push("tape: one-way");
  if (m.figureSquares) head.push("squares: F/E");
  return { ok: true, text: [...head, ...(head.length ? [""] : []), groups.join("_")].join("\n") + "\n" };
}

export const bbchallengeNotation: Notation = {
  id: "bbchallenge",
  label: "bbchallenge (1RB1LB_1LA1RZ)",
  parse: (s) => safeParse(() => parseBbchallenge(s)),
  print: printBbchallenge,
};
