import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare } from "../app/tools/turing-machine/share";

describe("Turing machine share links", () => {
  it("round-trips a machine, including Turing's typography", async () => {
    const shared = { notation: "turing" as const, source: "𝔟 | None | Pə, R | 𝔠\n" };
    const fragment = await encodeShare(shared);
    expect(fragment).toMatch(/^m=[A-Za-z0-9_-]+$/);
    expect(await decodeShare(`#${fragment}`)).toEqual(shared);
  });

  it("ignores fragments that aren't share links", async () => {
    expect(await decodeShare("#main")).toBeUndefined();
    expect(await decodeShare("#m=notbase64!")).toBeUndefined();
    expect(await decodeShare("#m=AAAA")).toBeUndefined();
  });

  it("rejects unknown notations", async () => {
    const fragment = await encodeShare({ notation: "jflap" as never, source: "x" });
    expect(await decodeShare(fragment)).toBeUndefined();
  });
});
