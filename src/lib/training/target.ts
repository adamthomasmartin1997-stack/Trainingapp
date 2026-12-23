// Shows an engine suggestion in the owner's shorthand, and turns it into set rows.
import type { Suggestion } from "@/engine";
import type { DraftSet } from "./draft";

/** "34kg 3x8", "3x65s", "2x8", "77.5kg 5 · 90kg 5 · 102.5kg 5" */
export function formatTarget(s: Suggestion, load: (kg: number) => string): string {
  if (s.perSet) {
    return s.perSet.map((x) => `${x.load === null ? "" : `${load(x.load)} `}${x.reps ?? ""}`.trim()).join(" · ");
  }
  if (s.duration_s) return `${s.sets}x${s.duration_s}s`;
  const reps = s.reps ?? "?";
  return s.load === null ? `${s.sets}x${reps}` : `${load(s.load)} ${s.sets}x${reps}`;
}

/** Per-set targets, for placeholders and "Use target". */
export function targetRows(s: Suggestion): { load: number | null; reps: number | null; duration_s: number | null }[] {
  if (s.perSet) return s.perSet.map((x) => ({ ...x, duration_s: null }));
  return Array.from({ length: s.sets }, () => ({ load: s.load, reps: s.reps, duration_s: s.duration_s ?? null }));
}

/** Fills the inputs with the target (in the display unit). */
export function rowsToDraft(s: Suggestion, show: (kg: number) => string): DraftSet[] {
  return targetRows(s).map((r) => ({
    load: r.load === null ? "" : show(r.load),
    reps: r.reps === null ? "" : String(r.reps),
    secs: r.duration_s === null ? "" : String(r.duration_s),
  }));
}
