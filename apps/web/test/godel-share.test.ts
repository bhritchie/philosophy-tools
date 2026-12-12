import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare, viewOf } from "../app/tools/godel/share";

const shared = {
  coding: "two-digit" as const,
  formula: "∀x ¬S x = 0",
  number: "251725",
  proof: "0 = 0\n0 = 0 → (S0 = S0 → 0 = 0)",
  property: "∃y x = y + y",
};

describe("Gödel numbering share links", () => {
  it("round-trips the tab, the coding and every input", async () => {
    const fragment = await encodeShare("diagonal", shared);
    expect(fragment).toMatch(/^diagonal&s=[A-Za-z0-9_-]+$/);
    expect(viewOf(`#${fragment}`)).toBe("diagonal");
    expect(await decodeShare(`#${fragment}`)).toEqual(shared);
  });

  it("falls back to prime powers for an unknown coding and drops bad fields", async () => {
    const fragment = await encodeShare("encode", { ...shared, coding: "nope" as "prime", formula: "x".repeat(20_001) });
    expect(await decodeShare(fragment)).toEqual({ ...shared, coding: "prime", formula: "" });
  });

  it("ignores fragments that aren't share links", async () => {
    expect(await decodeShare("#encode")).toBeUndefined();
    expect(await decodeShare("#encode&s=notbase64!")).toBeUndefined();
    expect(await decodeShare("#s=AAAA")).toBeUndefined();
  });

  it("finds the tab in a fragment", () => {
    expect(viewOf("")).toBe("learn");
    expect(viewOf("#proofs")).toBe("proofs");
    expect(viewOf("#nonsense")).toBe("learn");
  });
});
