import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare, momentsText, readMoments, viewOf } from "../app/tools/stoic-logic/share";

describe("Stoic logic share links", () => {
  it("round-trips the argument and the history", async () => {
    const shared = {
      argument: "If it is day, it is light\nit is day\ntherefore it is light",
      moments: [
        { ante: true, cons: false },
        { ante: false, cons: true },
      ],
      names: ["it is day", "I am talking"] as [string, string],
    };
    const fragment = await encodeShare("analyse", shared);
    expect(fragment.startsWith("analyse&s=")).toBe(true);
    expect(viewOf(`#${fragment}`)).toBe("analyse");
    expect(await decodeShare(`#${fragment}`)).toEqual(shared);
  });

  it("ignores broken or missing data", async () => {
    expect(await decodeShare("#analyse")).toBeUndefined();
    expect(await decodeShare("#analyse&s=AAAA")).toBeUndefined();
    expect(viewOf("#nonsense")).toBe("learn");
    expect(viewOf("")).toBe("learn");
  });

  it("reads histories as T/F pairs", () => {
    expect(momentsText([{ ante: true, cons: false }])).toBe("TF");
    expect(readMoments("TF FT")).toEqual([
      { ante: true, cons: false },
      { ante: false, cons: true },
    ]);
    expect(readMoments("TX")).toBeUndefined();
    expect(readMoments(Array(13).fill("TT").join(" "))).toBeUndefined();
  });
});
