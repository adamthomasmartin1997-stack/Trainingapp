"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import type { StoredRule } from "@/engine";
import type { Json } from "@/lib/db/database.types";
import type { SuggestionContext } from "@/lib/training/suggestions";
import { kgTo } from "@/lib/units";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { SavePayload } from "@/lib/training/draft";
import type { LoggedWorkout, PlanDay } from "@/lib/training/types";
import type { WeightUnit } from "@/lib/units";

const db = () => supabaseBrowser();

function check<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<T>;
}

export type Exercise = {
  id: string;
  owner_id: string | null;
  name: string;
  equipment: string;
  load_type: string;
  measure: "weight_reps" | "reps" | "time";
  default_increment_kg: number | null;
  archived_at: string | null;
  aliases: string[];
  muscles: { muscle_group_id: string; role: "primary" | "secondary" }[];
};

export const keys = {
  exercises: ["exercises"] as const,
  muscles: ["muscle_groups"] as const,
  plan: ["active_plan"] as const,
  workouts: ["workouts"] as const,
  profile: ["profile"] as const,
  rules: ["progression_rules"] as const,
  settings: ["user_exercise_settings"] as const,
};

export function useProfile() {
  return useQuery({
    queryKey: keys.profile,
    queryFn: async () => {
      const data = check(await db().from("profiles").select("id, display_name, weight_unit, distance_unit").single());
      return { ...data, weight_unit: data.weight_unit as WeightUnit };
    },
  });
}

export function useExercises() {
  return useQuery({
    queryKey: keys.exercises,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Exercise[]> => {
      const rows = check(
        await db()
          .from("exercises")
          .select(
            "id, owner_id, name, equipment, load_type, measure, default_increment_kg, archived_at, exercise_aliases(alias), exercise_muscles!exercise_muscles_exercise_id_fkey(muscle_group_id, role)",
          )
          .is("archived_at", null)
          .order("name"),
      );
      return rows.map(({ exercise_aliases, exercise_muscles, ...e }) => ({
        ...e,
        aliases: exercise_aliases.map((a) => a.alias),
        muscles: exercise_muscles,
      }));
    },
  });
}

export function useMuscleGroups() {
  return useQuery({
    queryKey: keys.muscles,
    staleTime: Infinity,
    queryFn: async () => check(await db().from("muscle_groups").select("id, name, region, sort").order("sort")),
  });
}

export type ActivePlan = {
  enrollmentId: string;
  planId: string;
  name: string;
  notes: string | null;
  days: PlanDay[];
};

export function useActivePlan() {
  return useQuery({
    queryKey: keys.plan,
    queryFn: async (): Promise<ActivePlan | null> => {
      const rows = check(
        await db()
          .from("plan_enrollments")
          .select(
            "id, plans(id, name, notes, plan_days(id, label, day_order, week_number, plan_day_exercises(id, position, exercise_id, target_sets, rep_min, rep_max, progression_rule_id)))",
          )
          .is("end_date", null)
          .order("created_at", { ascending: false })
          .limit(1),
      );
      const row = rows[0];
      if (!row?.plans) return null;
      const days = [...row.plans.plan_days]
        .sort((a, b) => a.day_order - b.day_order)
        .map((d) => ({ ...d, plan_day_exercises: [...d.plan_day_exercises].sort((a, b) => a.position - b.position) }));
      return { enrollmentId: row.id, planId: row.plans.id, name: row.plans.name, notes: row.plans.notes, days };
    },
  });
}

export function useWorkouts() {
  return useQuery({
    queryKey: keys.workouts,
    queryFn: async (): Promise<LoggedWorkout[]> => {
      const rows = check(
        await db()
          .from("workouts")
          .select(
            "id, client_id, performed_on, plan_day_id, split_label, split_session_number, notes, workout_exercises(id, exercise_id, position, skipped, next_session_intent, intent_note, notes, raw_text, sets(set_index, load_kg, reps, duration_s, set_type))",
          )
          .order("performed_on", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(200),
      );
      return rows.map((w) => ({
        ...w,
        workout_exercises: [...w.workout_exercises]
          .sort((a, b) => a.position - b.position)
          .map((we) => ({ ...we, sets: [...we.sets].sort((a, b) => a.set_index - b.set_index) })),
      }));
    },
  });
}

export function useInstallStarterSplit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => check(await db().rpc("install_starter_split")),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.plan }),
  });
}

export function useSaveWorkout() {
  const qc = useQueryClient();
  return useMutation({
    // Retries are safe: the server keys the workout on client_id.
    retry: 3,
    mutationFn: async (payload: SavePayload) => check(await db().rpc("save_workout", { p: payload as unknown as Json })),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.workouts }),
  });
}

export function useDeleteWorkout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await db().from("workouts").delete().eq("id", id);
      if (res.error) throw new Error(res.error.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.workouts }),
  });
}

export type NewExercise = {
  name: string;
  equipment: string;
  load_type: string;
  measure: Exercise["measure"];
  default_increment_kg: number | null;
  primary: string[];
  secondary: string[];
};

export function useCreateExercise() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewExercise) => {
      const supabase = db();
      const created = check(
        await supabase
          .from("exercises")
          .insert({
            name: input.name.trim(),
            equipment: input.equipment as never,
            load_type: input.load_type as never,
            measure: input.measure,
            default_increment_kg: input.default_increment_kg,
          })
          .select("id")
          .single(),
      );
      const muscles = [
        ...input.primary.map((m) => ({ exercise_id: created.id, muscle_group_id: m, role: "primary" as const })),
        ...input.secondary
          .filter((m) => !input.primary.includes(m))
          .map((m) => ({ exercise_id: created.id, muscle_group_id: m, role: "secondary" as const })),
      ];
      if (muscles.length) {
        const res = await supabase.from("exercise_muscles").insert(muscles);
        if (res.error) {
          await supabase.from("exercises").delete().eq("id", created.id);
          throw new Error(res.error.message);
        }
      }
      return created.id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.exercises }),
  });
}

export function useRules() {
  return useQuery({
    queryKey: keys.rules,
    staleTime: 5 * 60_000,
    queryFn: async () =>
      check(await db().from("progression_rules").select("id, name, rule_type, params, stall")).map((r) => ({
        ...r,
        rule_type: r.rule_type as StoredRule["rule_type"],
      })),
  });
}

export function useExerciseSettings() {
  return useQuery({
    queryKey: keys.settings,
    queryFn: async () =>
      check(await db().from("user_exercise_settings").select("exercise_id, progression_rule_id, rep_min, rep_max, increment_kg")),
  });
}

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
