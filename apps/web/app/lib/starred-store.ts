/**
 * Starred tools, kept in this browser's localStorage only (no accounts yet).
 * The store is a JSON array of tool slugs under STORAGE_KEY.
 */
export const STORAGE_KEY = "philosophy-tools:starred";

export type Listener = () => void;

/** Parses a stored value, ignoring anything that isn't an array of strings. */
export function parseStarred(raw: string | null): readonly string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((v): v is string => typeof v === "string"))];
  } catch {
    return [];
  }
}

/** Starred items first, each group keeping its original order. */
export function sortStarredFirst<T extends { slug: string }>(items: readonly T[], starred: readonly string[]): T[] {
  const set = new Set(starred);
  return [...items.filter((t) => set.has(t.slug)), ...items.filter((t) => !set.has(t.slug))];
}

export function toggleSlug(starred: readonly string[], slug: string): string[] {
  return starred.includes(slug) ? starred.filter((s) => s !== slug) : [...starred, slug];
}

/** A small store over a Storage-like object, so it can be unit tested. */
export function createStarredStore(storage: () => Pick<Storage, "getItem" | "setItem"> | undefined) {
  const listeners = new Set<Listener>();
  let cachedRaw: string | null = null;
  let cached: readonly string[] = [];

  function read(): readonly string[] {
    let raw: string | null;
    try {
      raw = storage()?.getItem(STORAGE_KEY) ?? null;
    } catch {
      raw = null;
    }
    // Keep the same array while the stored value is unchanged, as
    // useSyncExternalStore requires a stable snapshot.
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cached = parseStarred(raw);
    }
    return cached;
  }

  function notify() {
    for (const l of listeners) l();
  }

  return {
    get: read,
    toggle(slug: string) {
      const next = toggleSlug(read(), slug);
      try {
        storage()?.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage can be full or blocked; starring is a convenience, so fail quietly.
      }
      notify();
    },
    subscribe(listener: Listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Lets other tabs' changes reach this one. */
    notify,
  };
}

