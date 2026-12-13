/**
 * Share links: the tab and the inputs travel in the URL fragment, compressed,
 * so nothing is stored on a server.
 *
 *   #<tab>&s=<base64url(deflate-raw(JSON {t, l, v, o, n, k, f}))>
 */
import type { NotationId, RowOrder } from "@philosophy-tools/engine-truth-tables";

export type View = "learn" | "table" | "find";
export const VIEWS: readonly View[] = ["learn", "table", "find"];

export type Layout = "under" | "formulas" | "subformulas";
export type Values = "TF" | "10";

export interface Settings {
  layout: Layout;
  values: Values;
  order: RowOrder;
  notation: NotationId;
}

export interface Shared extends Settings {
  /** The Table tab's input. */
  text: string;
  /** Find a formula: how many letters, and the output column as T/F. */
  letters: number;
  outputs: string;
}

export const DEFAULT_SETTINGS: Settings = { layout: "under", values: "TF", order: "true-first", notation: "modern" };

const LIMIT = 20_000;
const LAYOUTS: readonly Layout[] = ["under", "formulas", "subformulas"];
const NOTATION_IDS: readonly NotationId[] = ["modern", "classic", "polish"];

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes.slice()]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array {
  const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** The tab a fragment opens; Learn if it names none. */
export function viewOf(hash: string): View {
  const name = /^#?([a-z]+)/.exec(hash)?.[1];
  return VIEWS.find((v) => v === name) ?? "learn";
}

export async function encodeShare(view: View, shared: Shared): Promise<string> {
  const json = JSON.stringify({
    t: shared.text,
    l: shared.layout,
    v: shared.values,
    o: shared.order,
    n: shared.notation,
    k: shared.letters,
    f: shared.outputs,
  });
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream("deflate-raw"));
  return `${view}&s=${toBase64Url(packed)}`;
}

/** Decode a fragment (with or without the leading #). Undefined if it carries no share data. */
export async function decodeShare(fragment: string): Promise<Shared | undefined> {
  const match = /(?:^#?|&)s=([A-Za-z0-9_-]+)/.exec(fragment);
  if (!match) return undefined;
  try {
    const bytes = await pipe(fromBase64Url(match[1] as string), new DecompressionStream("deflate-raw"));
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof data !== "object" || data === null) return undefined;
    const { t, l, v, o, n, k, f } = data as Record<string, unknown>;
    const letters = typeof k === "number" && Number.isInteger(k) && k >= 1 && k <= 4 ? k : 2;
    const outputs = typeof f === "string" && new RegExp(`^[TF]{${2 ** letters}}$`).test(f) ? f : "F".repeat(2 ** letters);
    return {
      text: typeof t === "string" && t.length <= LIMIT ? t : "",
      layout: LAYOUTS.includes(l as Layout) ? (l as Layout) : DEFAULT_SETTINGS.layout,
      values: v === "10" ? "10" : "TF",
      order: o === "false-first" ? "false-first" : "true-first",
      notation: NOTATION_IDS.includes(n as NotationId) ? (n as NotationId) : "modern",
      letters,
      outputs,
    };
  } catch {
    return undefined;
  }
}
