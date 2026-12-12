import { describe, expect, it } from "vitest";
import { STORAGE_KEY, createStarredStore, parseStarred, sortStarredFirst, toggleSlug } from "../app/lib/starred-store";

function memoryStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(STORAGE_KEY, initial);
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe("parseStarred", () => {
  it("reads an array of slugs", () => {
    expect(parseStarred('["a","b"]')).toEqual(["a", "b"]);
  });
  it("ignores missing, malformed and wrong-shaped values", () => {
    expect(parseStarred(null)).toEqual([]);
    expect(parseStarred("{not json")).toEqual([]);
    expect(parseStarred('{"a":1}')).toEqual([]);
    expect(parseStarred('["a",3,null,"a"]')).toEqual(["a"]);
  });
});

describe("sortStarredFirst", () => {
  const tools = [{ slug: "a" }, { slug: "b" }, { slug: "c" }, { slug: "d" }];
  it("moves starred tools to the front, keeping registry order in each group", () => {
    expect(sortStarredFirst(tools, ["d", "b"]).map((t) => t.slug)).toEqual(["b", "d", "a", "c"]);
  });
  it("leaves the order alone with nothing starred, and ignores unknown slugs", () => {
    expect(sortStarredFirst(tools, ["gone"]).map((t) => t.slug)).toEqual(["a", "b", "c", "d"]);
  });
});

describe("toggleSlug", () => {
  it("adds and removes", () => {
    expect(toggleSlug(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleSlug(["a", "b"], "a")).toEqual(["b"]);
  });
});

describe("starred store", () => {
  it("persists toggles and notifies subscribers", () => {
    const storage = memoryStorage();
    const store = createStarredStore(() => storage);
    let calls = 0;
    store.subscribe(() => calls++);
    store.toggle("turing-machine");
    expect(storage.data.get(STORAGE_KEY)).toBe('["turing-machine"]');
    expect(store.get()).toEqual(["turing-machine"]);
    store.toggle("turing-machine");
    expect(store.get()).toEqual([]);
    expect(calls).toBe(2);
  });
  it("returns the same snapshot while storage is unchanged", () => {
    const store = createStarredStore(() => memoryStorage('["a"]'));
    expect(store.get()).toBe(store.get());
  });
  it("works with no storage at all", () => {
    const store = createStarredStore(() => undefined);
    store.toggle("a");
    expect(store.get()).toEqual([]);
  });
  it("survives storage that throws", () => {
    const store = createStarredStore(() => ({
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    }));
    expect(() => store.toggle("a")).not.toThrow();
    expect(store.get()).toEqual([]);
  });
});
