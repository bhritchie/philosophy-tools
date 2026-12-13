import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare, viewOf } from "../app/tools/truth-tables/share";

const shared = {
  text: "p → q\np\n∴ q",
  layout: "subformulas" as const,
  values: "10" as const,
  order: "false-first" as const,
  notation: "polish" as const,
  letters: 3,
  outputs: "TFTFTFTF",
};

describe("truth tables share links", () => {
  it("round-trips the tab and the inputs", async () => {
    const fragment = await encodeShare("table", shared);
    expect(fragment).toMatch(/^table&s=[A-Za-z0-9_-]+$/);
    expect(viewOf(`#${fragment}`)).toBe("table");
    expect(await decodeShare(`#${fragment}`)).toEqual(shared);
  });

  it("falls back to defaults for bad values", async () => {
    const fragment = await encodeShare("find", { ...shared, layout: "x" as never, notation: "y" as never, letters: 9, outputs: "TT" });
    expect(await decodeShare(fragment)).toEqual({
      ...shared,
      layout: "under",
      notation: "modern",
      letters: 2,
      outputs: "FFFF",
    });
  });

  it("ignores fragments without share data", async () => {
    expect(await decodeShare("#table")).toBeUndefined();
    expect(await decodeShare("#table&s=!!!")).toBeUndefined();
    expect(await decodeShare("#s=AAAA")).toBeUndefined();
  });

  it("opens Learn for an unknown or missing tab", () => {
    expect(viewOf("")).toBe("learn");
    expect(viewOf("#nope")).toBe("learn");
    expect(viewOf("#find")).toBe("find");
  });
});
