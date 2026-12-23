import { describe, expect, it } from "vitest";
import { historyFor, suggestionFor, type SuggestionContext } from "./suggestions";
import type { LoggedWorkout } from "./types";

const w = (id: string, on: string, day: string, load: number, reps: number[], intents: ("up_weight")[] = []): LoggedWorkout => ({
  id, client_id: `c-${id}`, performed_on: on, plan_day_id: day, split_label: day, split_session_number: 1, notes: null,
  workout_exercises: [{
    id: `${id}-x`, exercise_id: "incline", position: 0, skipped: false, next_session_intent: intents, intent_note: null,
    notes: null, raw_text: null,
    sets: reps.map((r, i) => ({ set_index: i, load_kg: load, reps: r, duration_s: null, set_type: "working" as const })),
  }],
});

const workouts = [
  w("u", "2026-11-30", "upper", 32, [10, 9, 7]),
  w("f", "2026-12-03", "full", 34, [8, 6, 6]),
];
const ctx: SuggestionContext = {
  exercises: new Map([["incline", { load_type: "per_dumbbell", measure: "weight_reps", default_increment_kg: 2 }]]),
  rules: new Map(),
  settings: new Map(),
  workouts,
};

describe("suggestions from the log", () => {
  it("uses the same split day as the source", () => {
    expect(historyFor("incline", "upper", workouts)[0].performed_on).toBe("2026-11-30");
    expect(historyFor("incline", "full", workouts)[0].performed_on).toBe("2026-12-03");
  });
  it("falls back to any day when it hasn't been done on this one", () => {
    expect(historyFor("incline", "lower", workouts)[0].performed_on).toBe("2026-12-03");
  });
  it("Upper: incline press 32kg 10 9 7 → get every set to 8 at 32 kg", () => {
    const s = suggestionFor(ctx, "incline", "upper", { target_sets: 3, rep_min: 8, rep_max: 12, progression_rule_id: null });
    expect(s).toMatchObject({ load: 32, reps: 8, kind: "repeat" });
  });
  it("Full (6–8): incline bench 34kg 8 6 6 → aim for 8s", () => {
    const s = suggestionFor(ctx, "incline", "full", { target_sets: 3, rep_min: 6, rep_max: 8, progression_rule_id: null });
    expect(s).toMatchObject({ load: 34, reps: 8, kind: "reps" });
  });
  it("next time, from the session just logged", () => {
    const s = suggestionFor(ctx, "incline", "upper", { target_sets: 3, rep_min: 8, rep_max: 12, progression_rule_id: null }, {
      extraHistory: { performed_on: "2026-12-08", intents: ["up_weight"], intentNote: null,
        sets: [12, 12, 12].map((r) => ({ load_kg: 32, reps: r, duration_s: null })) },
    });
    expect(s).toMatchObject({ load: 34, reps: 8, levelUp: true });
  });
});
