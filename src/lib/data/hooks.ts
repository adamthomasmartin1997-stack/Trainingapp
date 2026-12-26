"use client";

// Data hooks over the on-device store. TanStack Query keeps the screens' loading
// and refresh behaviour the same as when the data lived on a server.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import type { SuggestionContext } from "@/lib/training/suggestions";
import type { SavePayload } from "@/lib/training/draft";
import { kgTo } from "@/lib/units";
import * as store from "./store";

export type { ActivePlan, Exercise } from "./store";
type Exercise = store.Exercise;

export const keys = { all: ["data"] as const };
const q = <T,>(name: string, pick: (s: store.State) => T) => ({
  queryKey: [...keys.all, name],
  queryFn: async () => pick(store.load()),
});

/** Applies a change to the stored data and refreshes every screen. */
function useChange<A, R = void>(fn: (s: store.State, a: A) => { state: store.State; result?: R }) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: A) => {
      const { state, result } = fn(store.load(), a);
      store.save(state);
      return result as R;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export const useProfile = () => useQuery(q("profile", (s) => s.profile));
export const useExercises = () => useQuery(q("exercises", store.allExercises));
export const useMuscleGroups = () => useQuery(q("muscles", () => store.MUSCLE_GROUPS));
export const useActivePlan = () => useQuery(q("plan", (s) => s.plan));
export const useWorkouts = () => useQuery(q("workouts", (s) => s.workouts));
export const useRules = () => useQuery(q("rules", () => store.RULES));
export const useExerciseSettings = () => useQuery(q("settings", (s) => s.settings));

export const useInstallStarterSplit = () => useChange<void>((s) => ({ state: store.installStarterSplit(s) }));
export const useSaveWorkout = () => useChange<SavePayload>((s, p) => ({ state: store.saveWorkout(s, p) }));
export const useDeleteWorkout = () => useChange<string>((s, id) => ({ state: store.deleteWorkout(s, id) }));

export type NewExercise = {
  name: string;
  equipment: string;
  load_type: string;
  measure: Exercise["measure"];
  default_increment_kg: number | null;
  primary: string[];
  secondary: string[];
};
export const useCreateExercise = () =>
  useChange<NewExercise, string>((s, input) => {
    const { state, id } = store.addExercise(s, input);
    return { state, result: id };
  });

/** Replaces everything on this device with a backup file's contents. */
export const useRestoreBackup = () => useChange<string>((_, text) => ({ state: store.fromBackup(text) }));

/** Everything the progression engine needs, or null while loading. */
export function useSuggestionContext(): SuggestionContext | null {
  const exercises = useExercises();
  const rules = useRules();
  const settings = useExerciseSettings();
  const workouts = useWorkouts();
  const profile = useProfile();
  return useMemo(() => {
    if (!exercises.data || !rules.data || !settings.data || !workouts.data) return null;
    const unit = profile.data?.weight_unit ?? "kg";
    return {
      exercises: new Map(exercises.data.map((e) => [e.id, e])),
      rules: new Map(rules.data.map((r) => [r.id, r])),
      settings: new Map(settings.data.map((x) => [x.exercise_id, x])),
      workouts: workouts.data,
      fmt: (kg: number) => `${Number(kgTo(kg, unit).toFixed(1))} ${unit}`,
    };
  }, [exercises.data, rules.data, settings.data, workouts.data, profile.data]);
}
