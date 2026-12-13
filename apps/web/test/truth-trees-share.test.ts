import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare } from "../app/tools/truth-trees/share";

async function pack(data: unknown): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(data));
  const packed = new Uint8Array(
    await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer(),
  );
  return btoa(String.fromCharCode(...packed)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

describe("Truth trees share links", () => {
  it("round-trips premises and a conclusion", async () => {
    for (const shared of [
      { premises: ["∀x(Fx → Gx)", "Fa"], conclusion: "Ga" },
      { premises: [], conclusion: "((P → Q) → P) → P" },
      { premises: ["P ∨ Q", "¬P"], conclusion: "" },
    ]) {
      const fragment = await encodeShare(shared);
      expect(fragment).toMatch(/^a=[A-Za-z0-9_-]+$/);
      expect(await decodeShare(`#${fragment}`)).toEqual(shared);
    }
  });

  it("ignores fragments that aren't share links, or are malformed", async () => {
    expect(await decodeShare("#learn")).toBeUndefined();
    expect(await decodeShare("#a=notbase64!")).toBeUndefined();
    expect(await decodeShare("#a=AAAA")).toBeUndefined();
    expect(await decodeShare(`#a=${await pack(null)}`)).toBeUndefined();
    expect(await decodeShare(`#a=${await pack({ p: "P", c: "Q" })}`)).toBeUndefined();
    expect(await decodeShare(`#a=${await pack({ p: [1], c: "Q" })}`)).toBeUndefined();
    expect(await decodeShare(`#a=${await pack({ p: ["P"], c: 2 })}`)).toBeUndefined();
  });
});
