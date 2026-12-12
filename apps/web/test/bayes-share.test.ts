import { describe, expect, it } from "vitest";
import { presets } from "@philosophy-tools/engine-bayes";
import { decodeShare, encodeShare } from "../app/tools/bayes/share";

async function pack(data: unknown): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(data));
  const packed = new Uint8Array(
    await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer(),
  );
  return btoa(String.fromCharCode(...packed)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

describe("Bayes share links", () => {
  it("round-trips every preset's scenario", async () => {
    for (const { scenario } of presets) {
      const fragment = await encodeShare(scenario);
      expect(fragment).toMatch(/^s=[A-Za-z0-9_-]+$/);
      expect(await decodeShare(`#${fragment}`)).toEqual(scenario);
    }
  });

  it("refuses links with another version or an invalid scenario", async () => {
    const scenario = presets[0]!.scenario;
    expect(await decodeShare(`#s=${await pack({ v: 2, s: scenario })}`)).toBeUndefined();
    expect(await decodeShare(`#s=${await pack({ v: 1, s: { ...scenario, prior: 7 } })}`)).toBeUndefined();
    expect(await decodeShare(`#s=${await pack("text")}`)).toBeUndefined();
  });

  it("ignores fragments that aren't share links", async () => {
    expect(await decodeShare("#learn")).toBeUndefined();
    expect(await decodeShare("#s=notbase64!")).toBeUndefined();
    expect(await decodeShare("#s=AAAA")).toBeUndefined();
  });
});
