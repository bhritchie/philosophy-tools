import { emptyData } from "@philosophy-tools/engine-submission-tracker";
import { useSyncExternalStore } from "react";
import { STORAGE_KEY, type TrackerSnapshot, createTrackerStore, localToday } from "./tracker-store";

export { localToday };

export const trackerStore = createTrackerStore(() => (typeof window === "undefined" ? undefined : window.localStorage));

const SERVER: TrackerSnapshot = { data: emptyData() };

function subscribe(listener: () => void) {
  const unsubscribe = trackerStore.subscribe(listener);
  // Another tab's changes.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    unsubscribe();
    window.removeEventListener("storage", onStorage);
  };
}

export function useTracker(): TrackerSnapshot {
  return useSyncExternalStore(subscribe, trackerStore.get, () => SERVER);
}

const noSubscribe = () => () => {};

/** Today's date from the browser; empty while rendering on the server, so the two agree on hydration. */
export function useToday(): string {
  return useSyncExternalStore(noSubscribe, () => localToday(), () => "");
}
