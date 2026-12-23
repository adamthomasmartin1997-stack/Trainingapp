// Bridges logged workouts to the progression engine. Pure.
import { buildPrescription, resolveRule, suggest, type Session, type StoredRule, type Suggestion } from "@/engine";
import type { Format } from "@/engine/suggest";
import { newestFirst } from "./logic";
import type { LoggedWorkout, PlanDayExercise } from "./types";

/**
 * Past sessions of an exercise, newest first. The suggestion comes from the same split
 * day when it has been done there; otherwise from every time it was done.
 */
export function historyFor(
  exerciseId: string,
  planDayId: string | null,
  workouts: LoggedWorkout[],
  excludeClientId?: string,
): Session[] {
  const all = newestFirst(workouts)
    .filter((w) => w.client_id !== excludeClientId)
    .flatMap((w) => {
      const we = w.workout_exercises.find((e) => e.exercise_id === exerciseId && !e.skipped && e.sets.length);
      return we ? [{ w, we }] : [];
    });
  const same = planDayId ? all.filter((x) => x.w.plan_day_id === planDayId) : [];
  return (same.length ? same : all).map(({ w, we }) => ({
    performed_on: w.performed_on,
    sets: we.sets,
    intents: we.next_session_intent,
    intentNote: we.intent_note,
  }));
}

export type SuggestionContext = {
  exercises: Map<string, { load_type: string; measure: string; default_increment_kg: number | null }>;
  rules: Map<string, StoredRule>;
  settings: Map<string, { progression_rule_id: string | null; rep_min: number | null; rep_max: number | null; increment_kg: number | null }>;
  workouts: LoggedWorkout[];
  fmt?: Format;
};

/** The engine's suggestion for one exercise in a session. */
export function suggestionFor(
  ctx: SuggestionContext,
  exerciseId: string,
  planDayId: string | null,
  plan: Pick<PlanDayExercise, "target_sets" | "rep_min" | "rep_max" | "progression_rule_id"> | null,
  opts: { excludeClientId?: string; fallbackSets?: number; extraHistory?: Session } = {},
): Suggestion | null {
  const exercise = ctx.exercises.get(exerciseId);
  if (!exercise) return null;
  const setting = ctx.settings.get(exerciseId) ?? null;
  const rule = resolveRule(plan?.progression_rule_id, setting?.progression_rule_id, ctx.rules);
  const prescription = buildPrescription({ exercise, plan, setting, fallbackSets: opts.fallbackSets });
  const history = historyFor(exerciseId, planDayId, ctx.workouts, opts.excludeClientId);
  return suggest(rule, opts.extraHistory ? [opts.extraHistory, ...history] : history, prescription, ctx.fmt);
}
