import { describe, expect, it } from "vitest";
import { parseLine } from "@/parser/line";
import { applyShorthand, draftToPayload, newDraftExercise, type Draft } from "./draft";

const ex = newDraftExercise(
  { id: "11111111-1111-4111-8111-111111111111", name: "DB incline press", measure: "weight_reps", load_type: "per_dumbbell" },
  { target_sets: 3, rep_min: 8, rep_max: 12 },
);
const draft = (exercises = [ex]): Draft => ({
  version: 1, clientId: "22222222-2222-4222-8222-222222222222", performedOn: "2026-12-08",
  planDayId: null, enrollmentId: null, splitLabel: "Upper", notes: "", exercises, index: 0,
});

describe("draft", () => {
  it("starts with the target number of empty sets", () => {
    expect(ex.sets).toHaveLength(3);
  });

  it("fills sets and intents from a shorthand line", () => {
    const e = applyShorthand(ex, "32kg 10 9 7 up weight", "kg");
    expect(e.sets.map((s) => `${s.load}x${s.reps}`)).toEqual(["32x10", "32x9", "32x7"]);
    expect(e.intents).toEqual(["up_weight"]);
  });

  it("builds a save payload in kg with only filled sets", () => {
    const e = applyShorthand(ex, "32kg 10 9", "kg");
    const p = draftToPayload(draft([{ ...e, sets: [...e.sets, { load: "", reps: "", secs: "" }] }]), "kg");
    expect(p.exercises[0].sets).toEqual([
      { set_index: 0, load_kg: 32, reps: 10, duration_s: null, set_type: "working" },
      { set_index: 1, load_kg: 32, reps: 9, duration_s: null, set_type: "working" },
    ]);
    expect(p.source).toBe("shorthand");
  });

  it("converts pounds to kg", () => {
    const e = { ...ex, sets: [{ load: "100", reps: "5", secs: "" }] };
    expect(draftToPayload(draft([e]), "lb").exercises[0].sets[0].load_kg).toBe(45.36);
  });

  it("marks an exercise with nothing filled in as skipped", () => {
    expect(draftToPayload(draft(), "kg").exercises[0].skipped).toBe(true);
  });

  it("keeps the drop set from the shorthand", () => {
    const e = applyShorthand(ex, "36kg 3x10 drop set", "kg");
    expect(draftToPayload(draft([e]), "kg").exercises[0].sets.map((s) => s.set_type)).toEqual(["working", "working", "drop"]);
    expect(parseLine("x 36kg 3x10 drop set").note).toBe("drop set");
  });
});
