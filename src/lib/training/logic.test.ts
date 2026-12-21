import { describe, expect, it } from "vitest";
import { formatSets, lastTime, liftDirection, nextSplitDay, weekOf, workoutDirections } from "./logic";
import type { LoggedSet, LoggedWorkout, PlanDay } from "./types";

const set = (load_kg: number | null, reps: number | null, i = 0, duration_s: number | null = null): LoggedSet => ({
  set_index: i, load_kg, reps, duration_s, set_type: "working",
});
const sets = (load: number | null, ...reps: number[]) => reps.map((r, i) => set(load, r, i));
const day = (id: string, order: number): PlanDay => ({ id, label: id, day_order: order, week_number: null, plan_day_exercises: [] });
const workout = (id: string, on: string, planDay: string | null, ex: Record<string, LoggedSet[]>): LoggedWorkout => ({
  id, client_id: `c-${id}`, performed_on: on, plan_day_id: planDay, split_label: planDay, split_session_number: 1, notes: null,
  workout_exercises: Object.entries(ex).map(([exercise_id, s], position) => ({
    id: `${id}-${exercise_id}`, exercise_id, position, skipped: false, next_session_intent: [], intent_note: null,
    notes: null, raw_text: null, sets: s,
  })),
});

const days = [day("lower", 1), day("upper", 2), day("full", 3)];

describe("next split day", () => {
  it("starts with the first day", () => expect(nextSplitDay(days, [])?.id).toBe("lower"));
  it("follows the most recently logged day, wrapping round", () => {
    expect(nextSplitDay(days, [workout("1", "2026-12-01", "lower", {})])?.id).toBe("upper");
    expect(nextSplitDay(days, [workout("1", "2026-12-01", "lower", {}), workout("2", "2026-12-03", "full", {})])?.id).toBe("lower");
  });
});

describe("last time", () => {
  const history = [
    workout("a", "2026-11-28", "upper", { incline: sets(32, 10, 9, 7) }),
    workout("b", "2026-12-03", "full", { incline: sets(34, 8, 6, 6) }),
  ];
  it("prefers the same split day", () => {
    const lt = lastTime("incline", "upper", history);
    expect(lt?.workout.id).toBe("a");
    expect(lt?.sameDay).toBe(true);
  });
  it("falls back to the most recent time anywhere", () => {
    const lt = lastTime("incline", "lower", history);
    expect(lt?.workout.id).toBe("b");
    expect(lt?.sameDay).toBe(false);
  });
  it("ignores the draft being edited", () => {
    expect(lastTime("incline", null, history, "c-b")?.workout.id).toBe("a");
  });
});

describe("history arrows", () => {
  it("green when the weight went up (lat pulldown 40 → 50)", () => {
    expect(liftDirection(sets(50, 8, 8, 8), sets(40, 12, 12, 12))).toBe("weight");
  });
  it("orange when reps went up at the same weight (32kg 8 8 6 → 10 9 7)", () => {
    expect(liftDirection(sets(32, 10, 9, 7), sets(32, 8, 8, 6))).toBe("reps");
  });
  it("mixed loads compare the top load", () => {
    const now = [set(32, 12, 0), set(36, 12, 1), set(36, 12, 2)];
    expect(liftDirection(now, [set(32, 12, 0), set(36, 10, 1), set(36, 10, 2)])).toBe("reps");
    // Fewer total reps at the top weight is not "up".
    expect(liftDirection(now, sets(36, 10, 10, 10))).toBeNull();
  });
  it("nothing when it stayed the same or went down", () => {
    expect(liftDirection(sets(45, 12, 12, 12), sets(45, 12, 12, 12))).toBeNull();
    expect(liftDirection(sets(40, 12), sets(45, 12))).toBeNull();
  });
  it("bodyweight: more reps is up", () => {
    expect(liftDirection(sets(null, 8, 7), sets(null, 6, 6))).toBe("reps");
  });
  it("works out arrows per workout against older sessions", () => {
    const all = [
      workout("new", "2026-12-08", "upper", { lat: sets(50, 8, 8, 8), row: sets(34, 10, 10, 10) }),
      workout("old", "2026-12-01", "upper", { lat: sets(40, 12, 12, 12), row: sets(34, 10, 10, 10) }),
    ];
    const d = workoutDirections(all[0], all);
    expect(d.get("lat")).toBe("weight");
    expect(d.get("row")).toBeNull();
  });
});

describe("formatting", () => {
  it("writes sets in the owner's shorthand", () => {
    expect(formatSets(sets(60, 12, 12, 12))).toBe("60kg 3x12");
    expect(formatSets(sets(32, 10, 9, 7))).toBe("32kg 10 9 7");
    expect(formatSets([set(32, 12, 0), set(36, 12, 1), set(36, 12, 2)])).toBe("32kg 12 36kg 2x12");
    expect(formatSets(sets(null, 8, 7))).toBe("8 7");
    expect(formatSets([set(null, null, 0, 60), set(null, null, 1, 60)])).toBe("2x60s");
  });
  it("finds the Monday-first week", () => {
    expect(weekOf("2026-12-03")).toEqual([
      "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06",
    ]);
  });
});
