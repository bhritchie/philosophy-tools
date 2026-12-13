import { describe, expect, it } from "vitest";
import { DEFAULT_STATE, formatState, parseState } from "../app/tools/llull/share";

describe("Llull's Art URL state", () => {
  it("opens on the intro when the fragment is empty or unknown", () => {
    expect(parseState("")).toEqual(DEFAULT_STATE);
    expect(parseState("#view=nonsense")).toEqual(DEFAULT_STATE);
  });

  it("round-trips a wheel setting", () => {
    const state = { ...DEFAULT_STATE, view: "wheel" as const, middle: 1, inner: 2, pos: 3 };
    const fragment = formatState(state);
    expect(fragment).toBe("#view=wheel&middle=1&inner=2&pos=3");
    expect(parseState(fragment)).toEqual(state);
  });

  it("round-trips a column and chamber of the table", () => {
    const state = { ...DEFAULT_STATE, view: "table" as const, column: ["B", "E", "K"] as ["B", "E", "K"], chamber: "BTEK" };
    expect(parseState(formatState(state))).toEqual(state);
  });

  it("round-trips a pair of the third figure, sorting its letters", () => {
    expect(parseState("#view=third&pair=KB")).toEqual({ ...DEFAULT_STATE, view: "third", pair: ["B", "K"] });
    expect(formatState({ ...DEFAULT_STATE, view: "third", pair: ["B", "K"] })).toBe("#view=third&pair=BK");
  });

  it("wraps wheel offsets and drops what isn't valid", () => {
    expect(parseState("#view=wheel&middle=10&inner=-1&pos=x")).toMatchObject({ middle: 1, inner: 8, pos: 0 });
    expect(parseState("#view=table&column=BBC&chamber=BCTD")).toEqual({ ...DEFAULT_STATE, view: "table", chamber: "BCTD" });
    expect(parseState("#view=table&column=BCD&chamber=BETC")).toEqual({ ...DEFAULT_STATE, view: "table" });
    expect(parseState("#view=first&pair=BJ")).toEqual({ ...DEFAULT_STATE, view: "first" });
  });

  it("writes only what the view needs", () => {
    expect(formatState({ ...DEFAULT_STATE, middle: 3, pair: ["B", "C"] })).toBe("#view=intro");
    expect(formatState({ ...DEFAULT_STATE, view: "alphabet" })).toBe("#view=alphabet");
  });
});
