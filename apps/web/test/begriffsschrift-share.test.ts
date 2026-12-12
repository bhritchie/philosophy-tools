import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare } from "../app/tools/begriffsschrift/share";

describe("Begriffsschrift share links", () => {
  it("round-trips a formula, the judgement stroke setting and the notation", async () => {
    for (const shared of [
      { formula: "∀a f(a) → f(c)", asserted: true, profile: "1879" as const },
      { formula: "a ∧ ¬b", asserted: false, profile: "1879" as const },
      { formula: "{x : F(x)} = {x : G(x)}", asserted: true, profile: "1893" as const },
    ]) {
      const fragment = await encodeShare(shared);
      expect(fragment).toMatch(/^f=[A-Za-z0-9_-]+$/);
      expect(await decodeShare(`#${fragment}`)).toEqual(shared);
    }
  });

  it("opens links made before the notation choice in 1879", async () => {
    const json = new TextEncoder().encode(JSON.stringify({ f: "a → b", j: true }));
    const packed = new Uint8Array(
      await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer(),
    );
    const b64 = btoa(String.fromCharCode(...packed)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    expect(await decodeShare(`#f=${b64}`)).toEqual({ formula: "a → b", asserted: true, profile: "1879" });
  });

  it("ignores fragments that aren't share links", async () => {
    expect(await decodeShare("#main")).toBeUndefined();
    expect(await decodeShare("#f=notbase64!")).toBeUndefined();
    expect(await decodeShare("#f=AAAA")).toBeUndefined();
  });
});
