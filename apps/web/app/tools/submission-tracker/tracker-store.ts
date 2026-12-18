import { type ParseResult, type TrackerData, emptyData, parseJson, serialize } from "@philosophy-tools/engine-submission-tracker";

/** The tracker document, as JSON, in this browser's localStorage. */
export const STORAGE_KEY = "philosophy-tools:submission-tracker";

export interface TrackerSnapshot {
  data: TrackerData;
  /**
   * Set when stored data couldn't be read. Saving is then blocked, so the
   * unreadable data is never overwritten until the user chooses to start over.
   */
  loadError?: string;
  /** Set when the last save failed (storage full or blocked). */
  saveError?: string;
}

type Storage_ = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** A small store over a Storage-like object, so it can be unit tested. */
export function createTrackerStore(storage: () => Storage_ | undefined) {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let snapshot: TrackerSnapshot = { data: emptyData() };
  let saveError: string | undefined;

  function read(): TrackerSnapshot {
    let raw: string | null;
    try {
      raw = storage()?.getItem(STORAGE_KEY) ?? null;
    } catch {
      raw = null;
    }
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      const parsed: ParseResult = parseJson(raw);
      snapshot = parsed.ok ? { data: parsed.data } : { data: emptyData(), loadError: parsed.error };
      if (saveError) snapshot = { ...snapshot, saveError };
    }
    return snapshot;
  }

  function notify() {
    for (const l of listeners) l();
  }

  function write(data: TrackerData): boolean {
    if (read().loadError) return false;
    const text = serialize(data);
    try {
      storage()?.setItem(STORAGE_KEY, text);
      saveError = undefined;
      cachedRaw = text;
      snapshot = { data };
    } catch {
      saveError = "Couldn’t save in this browser (storage may be full or blocked). Export your data now.";
      snapshot = { ...snapshot, data, saveError };
    }
    notify();
    return true;
  }

  return {
    get: read,
    write,
    /** The stored text, for downloading when it can't be read. */
    raw(): string | null {
      try {
        return storage()?.getItem(STORAGE_KEY) ?? null;
      } catch {
        return null;
      }
    },
    /** Replaces everything (an import, or starting over after a load error). */
    replace(data: TrackerData) {
      try {
        storage()?.removeItem(STORAGE_KEY);
      } catch {
        // Fall through: write reports a failure.
      }
      cachedRaw = undefined;
      write(data);
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    notify,
  };
}

/** Today's local date as YYYY-MM-DD. */
export function localToday(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
