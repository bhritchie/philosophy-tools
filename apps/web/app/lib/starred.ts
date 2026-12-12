import { useCallback, useSyncExternalStore } from "react";
import { type Listener, STORAGE_KEY, createStarredStore } from "./starred-store";

export { sortStarredFirst } from "./starred-store";

const store = createStarredStore(() => (typeof window === "undefined" ? undefined : window.localStorage));

const EMPTY: readonly string[] = [];

function subscribe(listener: Listener) {
  const unsubscribe = store.subscribe(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    unsubscribe();
    window.removeEventListener("storage", onStorage);
  };
}

/** The starred slugs and a toggle. Renders with nothing starred on the server. */
export function useStarred() {
  const starred = useSyncExternalStore(subscribe, store.get, () => EMPTY);
  const toggle = useCallback((slug: string) => store.toggle(slug), []);
  return { starred, toggle, isStarred: (slug: string) => starred.includes(slug) };
}
