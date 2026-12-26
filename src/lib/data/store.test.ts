import { describe, expect, it } from "vitest";
import type { SavePayload } from "@/lib/training/draft";
import { emptyState, fromBackup, installStarterSplit, saveWorkout, SEED_EXERCISES, toBackup } from "./store";

const payload = (over: Partial<SavePayload> = {}): SavePayload => ({
  client_id: crypto.randomUUID(),
  performed_on: "2026-12-20",
  plan_day_id: null,
  enrollment_id: null,
  split_label: null,
  notes: "",
  source: "manual",
  exercises: [],
  ...over,
});

describe("on-device store", () => {
  it("installs the starter split once, with seeded exercises", () => {
    const s = installStarterSplit(emptyState());
    expect(s.plan?.days.map((d) => [d.label, d.plan_day_exercises.length])).toEqual([["Lower", 5], ["Upper", 12], ["Full", 9]]);
    const ids = new Set(SEED_EXERCISES.map((e) => e.id));
    expect(s.plan!.days.every((d) => d.plan_day_exercises.every((x) => ids.has(x.exercise_id)))).toBe(true);
    expect(installStarterSplit(s)).toBe(s);
  });

  it("numbers sessions per split day and doesn't duplicate a retried save", () => {
    let s = installStarterSplit(emptyState());
    const day = s.plan!.days[0].id;
    const first = payload({ plan_day_id: day, performed_on: "2026-12-01" });
    s = saveWorkout(s, first);
    s = saveWorkout(s, first);
    s = saveWorkout(s, payload({ plan_day_id: day, performed_on: "2026-12-08" }));
    expect(s.workouts.map((w) => [w.performed_on, w.split_session_number])).toEqual([["2026-12-08", 2], ["2026-12-01", 1]]);
  });

  it("round-trips a backup file and rejects other files", () => {
    const s = saveWorkout(installStarterSplit(emptyState()), payload());
    expect(fromBackup(toBackup(s))).toEqual(s);
    expect(() => fromBackup("{}")).toThrow(/isn't a Training log backup/);
    expect(() => fromBackup("not json")).toThrow(/isn't a Training log backup/);
  });
});
