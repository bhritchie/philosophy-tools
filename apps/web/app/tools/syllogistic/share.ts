/**
 * Share links: the argument and settings travel in the URL fragment,
 * compressed, so nothing is stored on a server.
 *
 *   #a=<base64url(deflate-raw(JSON {t: text, p: profile, l: letter style, f: three figures only}))>
 */
import type { LetterStyle, Profile } from "@philosophy-tools/engine-syllogistic";

export interface Shared {
  text: string;
  profile: Profile;
  letters: LetterStyle;
  threeFigures: boolean;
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
  const json = JSON.stringify({ t: shared.text, p: shared.profile, l: shared.letters, f: shared.threeFigures });
  const packed = await pipe(new TextEncoder().encode(json), new CompressionStream("deflate-raw"));
  return `a=${toBase64Url(packed)}`;
}

/** Decode a fragment (with or without the leading #). Undefined if it isn't a share link. */
export async function decodeShare(fragment: string): Promise<Shared | undefined> {
  const match = /(?:^#?|&)a=([A-Za-z0-9_-]+)/.exec(fragment);
  if (!match) return undefined;
  try {
    const bytes = await pipe(fromBase64Url(match[1] as string), new DecompressionStream("deflate-raw"));
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof data !== "object" || data === null) return undefined;
    const { t, p, l, f } = data as { t?: unknown; p?: unknown; l?: unknown; f?: unknown };
    if (typeof t !== "string" || t.length > 4000) return undefined;
    const profile: Profile = p === "modern" || p === "medieval" ? p : "nonempty";
    return { text: t, profile, letters: l === "Aab" ? "Aab" : "SaP", threeFigures: f === true };
  } catch {
    return undefined;
  }
}
