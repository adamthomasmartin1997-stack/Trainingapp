"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { draftStore, loadDraft, storeDraft, type Draft } from "./draft";

/** The in-progress log, stored in this browser. `hydrated` is false during server render. */
export function useDraft() {
  const raw = useSyncExternalStore(draftStore.subscribe, draftStore.getSnapshot, draftStore.getServerSnapshot);
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const draft = useMemo(() => draftStore.parse(raw), [raw]);
  const update = useCallback((fn: (d: Draft) => Draft) => {
    const current = loadDraft();
    if (current) storeDraft(fn(current));
  }, []);
  return { draft, hydrated, update, set: storeDraft };
}
