/**
 * Share links: the tab and the inputs travel in the URL fragment, compressed,
 * so nothing is stored on a server.
 *
 *   #<tab>&s=<base64url(deflate-raw(JSON {a, h, m}))>
 */
import type { Moment } from "@philosophy-tools/engine-stoic-logic";

export type View = "learn" | "analyse" | "conditionals";
export const VIEWS: readonly View[] = ["learn", "analyse", "conditionals"];

export interface Shared {
  /** The argument on the Analyse tab, as typed. */
  argument: string;
  /** The history on the Conditionals tab. */
  moments: Moment[];
  /** The antecedent and consequent named there. */
  names: [string, string];
}

const LIMIT = 20_000;
export const MAX_MOMENTS = 12;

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

/** Moments as a string of T and F pairs, e.g. "TT TF FF". */
export function momentsText(moments: readonly Moment[]): string {
  return moments.map((m) => `${m.ante ? "T" : "F"}${m.cons ? "T" : "F"}`).join(" ");
}

export function readMoments(text: string): Moment[] | undefined {
  const parts = text.trim().split(/\s+/);
  if (parts.length === 0 || parts.length > MAX_MOMENTS || !parts.every((p) => /^[TF]{2}$/.test(p))) return undefined;
  return parts.map((p) => ({ ante: p[0] === "T", cons: p[1] === "T" }));
}

export async function encodeShare(view: View, shared: Shared): Promise<string> {
  const json = JSON.stringify({ a: shared.argument, h: momentsText(shared.moments), m: shared.names });
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream("deflate-raw"));
  return `${view}&s=${toBase64Url(packed)}`;
}

/** Decode a fragment (with or without the leading #). Undefined if it carries no share data. */
export async function decodeShare(fragment: string): Promise<Partial<Shared> | undefined> {
  const match = /(?:^#?|&)s=([A-Za-z0-9_-]+)/.exec(fragment);
  if (!match) return undefined;
  try {
    const bytes = await pipe(fromBase64Url(match[1] as string), new DecompressionStream("deflate-raw"));
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof data !== "object" || data === null) return undefined;
    const { a, h, m } = data as Record<string, unknown>;
    const out: Partial<Shared> = {};
    if (typeof a === "string" && a.length <= LIMIT) out.argument = a;
    const moments = typeof h === "string" ? readMoments(h) : undefined;
    if (moments) out.moments = moments;
    if (Array.isArray(m) && m.length === 2 && m.every((x) => typeof x === "string" && x.length <= 200)) {
      out.names = [m[0] as string, m[1] as string];
    }
    return out;
  } catch {
    return undefined;
  }
}
