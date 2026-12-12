import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare } from "../app/tools/begriffsschrift/share";

describe("Begriffsschrift share links", () => {
  it("round-trips a formula and the judgement stroke setting", async () => {
    for (const shared of [
      { formula: "∀a f(a) → f(c)", asserted: true },
      { formula: "a ∧ ¬b", asserted: false },
    ]) {
      const fragment = await encodeShare(shared);
      expect(fragment).toMatch(/^f=[A-Za-z0-9_-]+$/);
      expect(await decodeShare(`#${fragment}`)).toEqual(shared);
    }
  });

  it("ignores fragments that aren't share links", async () => {
    expect(await decodeShare("#main")).toBeUndefined();
    expect(await decodeShare("#f=notbase64!")).toBeUndefined();
    expect(await decodeShare("#f=AAAA")).toBeUndefined();
  });
});
