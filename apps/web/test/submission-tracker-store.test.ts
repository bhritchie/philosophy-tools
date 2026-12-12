import { addPaper, emptyData, serialize } from "@philosophy-tools/engine-submission-tracker";
import { describe, expect, it } from "vitest";
import { STORAGE_KEY, createTrackerStore, localToday } from "../app/tools/submission-tracker/tracker-store";

function memoryStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(STORAGE_KEY, initial);
  let full = false;
  return {
    data,
    fill: () => void (full = true),
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (full) throw new Error("QuotaExceededError");
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
  };
}

describe("tracker store", () => {
  it("starts empty and keeps a stable snapshot", () => {
    const store = createTrackerStore(() => memoryStorage());
    expect(store.get().data).toEqual(emptyData());
    expect(store.get()).toBe(store.get());
  });

  it("saves, notifies, and reads back", () => {
    const storage = memoryStorage();
    const store = createTrackerStore(() => storage);
    let calls = 0;
    store.subscribe(() => calls++);
    const d = addPaper(emptyData(), "p", { title: "T", areas: [] });
    expect(store.write(d)).toBe(true);
    expect(calls).toBe(1);
    expect(JSON.parse(storage.data.get(STORAGE_KEY) ?? "")).toEqual(d);
    expect(createTrackerStore(() => storage).get().data).toEqual(d);
  });

  it("never overwrites data it couldn't read until told to start over", () => {
    const storage = memoryStorage('{"schemaVersion":99}');
    const store = createTrackerStore(() => storage);
    expect(store.get().loadError).toMatch(/version 99/);
    expect(store.write(emptyData())).toBe(false);
    expect(store.raw()).toBe('{"schemaVersion":99}');
    store.replace(emptyData());
    expect(store.get().loadError).toBeUndefined();
    expect(storage.data.get(STORAGE_KEY)).toBe(serialize(emptyData()));
  });

  it("keeps the change in memory and reports when saving fails", () => {
    const storage = memoryStorage();
    const store = createTrackerStore(() => storage);
    storage.fill();
    const d = addPaper(emptyData(), "p", { title: "T", areas: [] });
    store.write(d);
    expect(store.get().data).toEqual(d);
    expect(store.get().saveError).toMatch(/Export your data/);
  });

  it("works with no storage at all (server rendering)", () => {
    const store = createTrackerStore(() => undefined);
    expect(store.get().data).toEqual(emptyData());
    expect(store.raw()).toBeNull();
  });
});

describe("localToday", () => {
  it("formats the local date", () => {
    expect(localToday(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});
