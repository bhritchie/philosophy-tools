/**
 * Share links: the tab and the inputs travel in the URL fragment, compressed,
 * so nothing is stored on a server.
 *
 *   #<tab>&s=<base64url(deflate-raw(JSON {c, f, n, p, q}))>
 */
import { type CodingId, coding } from "@philosophy-tools/engine-godel";

export type View = "learn" | "encode" | "decode" | "proofs" | "diagonal";
export const VIEWS: readonly View[] = ["learn", "encode", "decode", "proofs", "diagonal"];

export interface Shared {
  coding: CodingId;
  /** The formula on the Encode tab. */
  formula: string;
  /** The number on the Decode tab. */
  number: string;
  /** The proof, one formula per line. */
  proof: string;
  /** The property on the Diagonal lemma tab. */
  property: string;
}

const LIMIT = 20_000;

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
  const json = JSON.stringify({ c: shared.coding, f: shared.formula, n: shared.number, p: shared.proof, q: shared.property });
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
    const { c, f, n, p, q } = data as Record<string, unknown>;
    const text = (v: unknown) => (typeof v === "string" && v.length <= LIMIT ? v : "");
    const found = typeof c === "string" ? coding(c) : undefined;
    return {
      coding: found?.id ?? "prime",
      formula: text(f),
      number: text(n),
      proof: text(p),
      property: text(q),
    };
  } catch {
    return undefined;
  }
}
