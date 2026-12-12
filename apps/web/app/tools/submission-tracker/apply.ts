import { type TrackerData, TrackerError } from "@philosophy-tools/engine-submission-tracker";
import { trackerStore } from "./use-tracker";

export type Notice = { kind: "error" | "ok"; text: string } | undefined;

/** Applies a change and saves it; returns whether it worked. */
export type Apply = (change: (d: TrackerData) => TrackerData, ok?: string) => boolean;

/** Makes an Apply that turns a broken rule into a message instead of an exception. */
export function makeApply(setNotice: (n: Notice) => void): Apply {
  return (change, ok) => {
    try {
      // Always start from the latest saved data, so quick successive changes don't clobber each other.
      const next = change(trackerStore.get().data);
      if (!trackerStore.write(next)) {
        setNotice({ kind: "error", text: "Your saved data couldn’t be read, so nothing will be saved until that is sorted out." });
        return false;
      }
      setNotice(ok ? { kind: "ok", text: ok } : undefined);
      return true;
    } catch (e) {
      if (e instanceof TrackerError) {
        setNotice({ kind: "error", text: e.message });
        return false;
      }
      throw e;
    }
  };
}
