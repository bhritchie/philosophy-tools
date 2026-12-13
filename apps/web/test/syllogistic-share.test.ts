import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare } from "../app/tools/syllogistic/share";

describe("Syllogistic share links", () => {
  it("round-trips the argument and settings", async () => {
    for (const shared of [
      { text: "All men are mortal\nAll Greeks are men\n∴ All Greeks are mortal", profile: "nonempty" as const, letters: "SaP" as const, threeFigures: false },
      { text: "Eab\nAbc\n∴ Eac", profile: "medieval" as const, letters: "Aab" as const, threeFigures: true },
      { text: "MaP\nMaS\n∴ SiP", profile: "modern" as const, letters: "SaP" as const, threeFigures: false },
    ]) {
      const fragment = await encodeShare(shared);
      expect(fragment).toMatch(/^a=[A-Za-z0-9_-]+$/);
      expect(await decodeShare(`#${fragment}`)).toEqual(shared);
    }
  });

  it("falls back to defaults for unknown settings", async () => {
    const json = new TextEncoder().encode(JSON.stringify({ t: "MaP\n∴ SaP", p: "nope", l: 3 }));
    const packed = new Uint8Array(
      await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer(),
    );
    const b64 = btoa(String.fromCharCode(...packed)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    expect(await decodeShare(`#a=${b64}`)).toEqual({ text: "MaP\n∴ SaP", profile: "nonempty", letters: "SaP", threeFigures: false });
  });

  it("ignores fragments that aren't share links", async () => {
    expect(await decodeShare("#main")).toBeUndefined();
    expect(await decodeShare("#a=notbase64!")).toBeUndefined();
    expect(await decodeShare("#a=AAAA")).toBeUndefined();
  });
});
