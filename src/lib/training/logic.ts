// Pure helpers for logging and history. No I/O.
import type { LoggedSet, LoggedWorkout, PlanDay } from "./types";

/** Workouts newest first: by date, then by when they were saved (input order). */
export function newestFirst(workouts: LoggedWorkout[]): LoggedWorkout[] {
  return workouts
    .map((w, i) => ({ w, i }))
    .sort((a, b) => b.w.performed_on.localeCompare(a.w.performed_on) || a.i - b.i)
    .map((x) => x.w);
}

/**
 * The next day in the rotation: the one after the split day you logged most recently.
 * With nothing logged yet, the first day.
 */
export function nextSplitDay(days: PlanDay[], workouts: LoggedWorkout[]): PlanDay | null {
  const ordered = [...days].sort((a, b) => a.day_order - b.day_order);
  if (!ordered.length) return null;
  const ids = new Set(ordered.map((d) => d.id));
  const last = newestFirst(workouts).find((w) => w.plan_day_id && ids.has(w.plan_day_id));
  if (!last) return ordered[0];
  const i = ordered.findIndex((d) => d.id === last.plan_day_id);
  return ordered[(i + 1) % ordered.length];
}

export type LastTime = {
  workout: LoggedWorkout;
  sets: LoggedSet[];
  intents: string[];
  intentNote: string | null;
  /** true when it came from the same split day (the suggestion source). */
  sameDay: boolean;
};

/**
 * The last time an exercise was done: on the same split day if it has been, else anywhere.
 * Skipped entries and entries with no sets don't count.
 */
export function lastTime(
  exerciseId: string,
  planDayId: string | null,
  workouts: LoggedWorkout[],
  excludeClientId?: string,
): LastTime | null {
  let fallback: LastTime | null = null;
  for (const w of newestFirst(workouts)) {
    if (excludeClientId && w.client_id === excludeClientId) continue;
    const we = w.workout_exercises.find((e) => e.exercise_id === exerciseId && !e.skipped && e.sets.length);
    if (!we) continue;
    const hit: LastTime = {
      workout: w,
      sets: [...we.sets].sort((a, b) => a.set_index - b.set_index),
      intents: we.next_session_intent,
      intentNote: we.intent_note,
      sameDay: Boolean(planDayId) && w.plan_day_id === planDayId,
    };
    if (hit.sameDay || !planDayId) return hit;
    fallback ??= hit;
  }
  return fallback;
}

export type Direction = "weight" | "reps" | null;

const working = (sets: LoggedSet[]) => sets.filter((s) => s.set_type !== "warmup");

/**
 * History arrows: did this lift go up vs the previous time?
 * "weight" = heavier top load; "reps" = same top load, more reps at it.
 */
export function liftDirection(current: LoggedSet[], previous: LoggedSet[]): Direction {
  const cur = working(current);
  const prev = working(previous);
  if (!cur.length || !prev.length) return null;
  const top = (s: LoggedSet[]) => Math.max(...s.map((x) => x.load_kg ?? 0));
  const repsAt = (s: LoggedSet[], load: number) =>
    s.filter((x) => (x.load_kg ?? 0) === load).reduce((n, x) => n + (x.reps ?? 0), 0);
  const ct = top(cur);
  const pt = top(prev);
  if (ct > pt) return "weight";
  if (ct === pt && repsAt(cur, ct) > repsAt(prev, pt)) return "reps";
  if (ct === pt) {
    const secs = (s: LoggedSet[]) => s.reduce((n, x) => n + (x.duration_s ?? 0), 0);
    if (secs(cur) > secs(prev)) return "reps";
  }
  return null;
}

/** Direction for each exercise in a workout, compared with the previous time it was done. */
export function workoutDirections(workout: LoggedWorkout, all: LoggedWorkout[]): Map<string, Direction> {
  const ordered = newestFirst(all);
  const older = ordered.slice(ordered.findIndex((w) => w.id === workout.id) + 1);
  const out = new Map<string, Direction>();
  for (const we of workout.workout_exercises) {
    if (we.skipped) continue;
    const prev = lastTime(we.exercise_id, null, older);
    out.set(we.exercise_id, prev ? liftDirection(we.sets, prev.sets) : null);
  }
  return out;
}

/** Sets in the owner's own shorthand: "60kg 3x12", "32kg 10 9 7", "8 7", "3x60s". */
export function formatSets(sets: LoggedSet[], load: (kg: number) => string = (kg) => `${kg}kg`): string {
  const ordered = [...sets].sort((a, b) => a.set_index - b.set_index);
  const groups: { load: number | null; values: string[] }[] = [];
  for (const s of ordered) {
    const value = s.duration_s != null ? `${s.duration_s}s` : `${s.reps ?? "?"}`;
    const g = groups[groups.length - 1];
    if (g && g.load === s.load_kg) g.values.push(value);
    else groups.push({ load: s.load_kg, values: [value] });
  }
  return groups
    .map((g) => {
      const prefix = g.load === null ? "" : `${load(g.load)} `;
      const same = g.values.every((v) => v === g.values[0]);
      return prefix + (same && g.values.length > 1 ? `${g.values.length}x${g.values[0]}` : g.values.join(" "));
    })
    .join(" ");
}

/** Monday-first dates (YYYY-MM-DD) of the week containing `day`. */
export function weekOf(day: string): string[] {
  const d = new Date(`${day}T12:00:00Z`);
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(monday);
    x.setUTCDate(monday.getUTCDate() + i);
    return x.toISOString().slice(0, 10);
  });
}

/** Today's date in London as YYYY-MM-DD. */
export function todayISO(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
}
