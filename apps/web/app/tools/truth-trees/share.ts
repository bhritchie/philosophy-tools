/**
 * Share links: the argument travels in the URL fragment, compressed, so
 * nothing is stored on a server.
 *
 *   #a=<base64url(deflate-raw(JSON {p: premises[], c: conclusion}))>
 */

export interface SharedArgument {
  premises: string[];
  conclusion: string;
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

export async function encodeShare(shared: SharedArgument): Promise<string> {
  const json = JSON.stringify({ p: shared.premises, c: shared.conclusion });
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream("deflate-raw"));
  return `a=${toBase64Url(packed)}`;
}

/** Decode a fragment (with or without the leading #). Undefined if it isn't a share link. */
export async function decodeShare(fragment: string): Promise<SharedArgument | undefined> {
  const match = /(?:^#?|&)a=([A-Za-z0-9_-]+)/.exec(fragment);
  if (!match) return undefined;
  try {
    const bytes = await pipe(fromBase64Url(match[1] as string), new DecompressionStream("deflate-raw"));
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof data !== "object" || data === null) return undefined;
    const { p, c } = data as { p?: unknown; c?: unknown };
    if (!Array.isArray(p) || p.length > 50 || !p.every((x) => typeof x === "string" && x.length <= 500)) return undefined;
    if (typeof c !== "string" || c.length > 500) return undefined;
    return { premises: p as string[], conclusion: c };
  } catch {
    return undefined;
  }
}
