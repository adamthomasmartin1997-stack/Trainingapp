import type { Intent } from "@/parser/line";

export type LoggedSet = {
  set_index: number;
  load_kg: number | null;
  reps: number | null;
  duration_s: number | null;
  set_type: "working" | "drop" | "warmup";
};

export type LoggedExercise = {
  id: string;
  exercise_id: string;
  position: number;
  skipped: boolean;
  next_session_intent: Intent[];
  intent_note: string | null;
  notes: string | null;
  raw_text: string | null;
  suggestion_snapshot?: Record<string, unknown> | null;
  sets: LoggedSet[];
};

export type LoggedWorkout = {
  id: string;
  client_id: string;
  performed_on: string; // YYYY-MM-DD
  plan_day_id: string | null;
  split_label: string | null;
  split_session_number: number | null;
  notes: string | null;
  workout_exercises: LoggedExercise[];
};

export type PlanDayExercise = {
  id: string;
  position: number;
  exercise_id: string;
  target_sets: number | null;
  rep_min: number | null;
  rep_max: number | null;
  progression_rule_id: string | null;
};

export type PlanDay = {
  id: string;
  label: string;
  day_order: number;
  week_number: number | null;
  plan_day_exercises: PlanDayExercise[];
};
