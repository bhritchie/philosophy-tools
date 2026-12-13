/**
 * What the page shows lives in the URL fragment, so every view, wheel setting
 * and chamber can be shared as a link and Back and Forward move between them.
 *
 *   #view=wheel&middle=1&inner=2&pos=0
 *   #view=table&column=BCD&chamber=BCTD
 *   #view=third&pair=BC
 */
import { LETTERS, type Letter, chambers, chamberName, isLetter } from "@philosophy-tools/engine-llull";

export type View = "intro" | "alphabet" | "first" | "second" | "third" | "wheel" | "table";
export const VIEWS: readonly [View, string][] = [
  ["intro", "Intro"],
  ["alphabet", "Alphabet"],
  ["first", "First figure"],
  ["second", "Second figure"],
  ["third", "Third figure"],
  ["wheel", "Fourth figure"],
  ["table", "Table"],
];

export interface State {
  view: View;
  /** A pair of letters, for the first and third figures. */
  pair?: [Letter, Letter];
  middle: number;
  inner: number;
  /** The position of the outer ring being read, 0 for B. */
  pos: number;
  column: [Letter, Letter, Letter];
  chamber?: string;
}

export const DEFAULT_STATE: State = { view: "intro", middle: 0, inner: 0, pos: 0, column: ["B", "C", "D"] };

const n = LETTERS.length;

function offset(value: string | null): number {
  const v = Number(value);
  return Number.isInteger(v) ? ((v % n) + n) % n : 0;
}

function letters(value: string | null, count: number): Letter[] | undefined {
  if (!value || value.length !== count) return undefined;
  const ls = [...value];
  if (!ls.every(isLetter) || new Set(ls).size !== count) return undefined;
  return [...ls].sort((a, b) => LETTERS.indexOf(a as Letter) - LETTERS.indexOf(b as Letter)) as Letter[];
}

/** Read the state from a fragment (with or without the leading #). Anything unrecognised falls back to the default. */
export function parseState(fragment: string): State {
  const params = new URLSearchParams(fragment.replace(/^#/, ""));
  const viewName = params.get("view");
  const view = VIEWS.find(([v]) => v === viewName)?.[0] ?? "intro";
  const pair = letters(params.get("pair"), 2) as [Letter, Letter] | undefined;
  const column = (letters(params.get("column"), 3) as [Letter, Letter, Letter] | undefined) ?? DEFAULT_STATE.column;
  const chamberText = params.get("chamber") ?? undefined;
  const chamber =
    chamberText && chambers(LETTERS, column).some((c) => chamberName(c) === chamberText) ? chamberText : undefined;
  return {
    view,
    ...(pair ? { pair } : {}),
    middle: offset(params.get("middle")),
    inner: offset(params.get("inner")),
    pos: offset(params.get("pos")),
    column,
    ...(chamber ? { chamber } : {}),
  };
}

/** Write the parts of the state that matter for its view. */
export function formatState(state: State): string {
  const params = new URLSearchParams({ view: state.view });
  if ((state.view === "first" || state.view === "third") && state.pair) params.set("pair", state.pair.join(""));
  if (state.view === "wheel") {
    params.set("middle", String(state.middle));
    params.set("inner", String(state.inner));
    params.set("pos", String(state.pos));
  }
  if (state.view === "table") {
    params.set("column", state.column.join(""));
    if (state.chamber) params.set("chamber", state.chamber);
  }
  return `#${params.toString()}`;
}
