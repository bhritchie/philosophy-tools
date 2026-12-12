/**
 * Share links: the formula travels in the URL fragment, compressed, so nothing
 * is stored on a server.
 *
 *   #f=<base64url(deflate-raw(JSON {f: formula, j: judgement stroke}))>
 */
export interface Shared {
  formula: string;
  asserted: boolean;
}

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
  const json = JSON.stringify({ f: shared.formula, j: shared.asserted });
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream("deflate-raw"));
  return `f=${toBase64Url(packed)}`;
}

/** Decode a fragment (with or without the leading #). Undefined if it isn't a share link. */
export async function decodeShare(fragment: string): Promise<Shared | undefined> {
  const match = /(?:^#?|&)f=([A-Za-z0-9_-]+)/.exec(fragment);
  if (!match) return undefined;
  try {
    const bytes = await pipe(fromBase64Url(match[1] as string), new DecompressionStream("deflate-raw"));
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof data !== "object" || data === null) return undefined;
    const { f, j } = data as { f?: unknown; j?: unknown };
    if (typeof f !== "string" || f.length > 2000) return undefined;
    return { formula: f, asserted: j !== false };
  } catch {
    return undefined;
  }
}
