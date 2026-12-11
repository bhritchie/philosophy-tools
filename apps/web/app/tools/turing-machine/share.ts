/**
 * Share links: the machine travels in the URL fragment, compressed, so nothing
 * is stored on a server and links in a syllabus keep working.
 *
 *   #m=<base64url(deflate-raw(JSON {n: notation, s: source}))>
 */
import type { NotationId } from "@philosophy-tools/engine-turing-machine";

export interface Shared {
  notation: NotationId;
  source: string;
}

const NOTATIONS: readonly NotationId[] = ["turing", "quintuples", "grid", "yaml", "morphett"];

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

export async function encodeShare(shared: Shared): Promise<string> {
  const json = JSON.stringify({ n: shared.notation, s: shared.source });
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream("deflate-raw"));
  return `m=${toBase64Url(packed)}`;
}

/** Decode a fragment (with or without the leading #). Undefined if it isn't a share link. */
export async function decodeShare(fragment: string): Promise<Shared | undefined> {
  const match = /(?:^#?|&)m=([A-Za-z0-9_-]+)/.exec(fragment);
  if (!match) return undefined;
  try {
    const bytes = await pipe(fromBase64Url(match[1] as string), new DecompressionStream("deflate-raw"));
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof data !== "object" || data === null) return undefined;
    const { n, s } = data as { n?: unknown; s?: unknown };
    if (typeof s !== "string" || !NOTATIONS.includes(n as NotationId)) return undefined;
    return { notation: n as NotationId, source: s };
  } catch {
    return undefined;
  }
}
