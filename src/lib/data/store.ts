// The app's data, kept on this device (localStorage). Pure functions on a plain
// state object, plus load/save. No server: a backup file is the way to keep or move it.
import { z } from "zod";
import type { SavePayload } from "@/lib/training/draft";
import type { LoggedWorkout, PlanDay } from "@/lib/training/types";
import type { WeightUnit } from "@/lib/units";
import seed from "./seed.json";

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

export type ActivePlan = {
  enrollmentId: string;
  planId: string;
  name: string;
  notes: string | null;
  days: PlanDay[];
};

export type ExerciseSetting = {
  exercise_id: string;
  progression_rule_id: string | null;
  rep_min: number | null;
  rep_max: number | null;
  increment_kg: number | null;
};

export type Profile = { display_name: string | null; weight_unit: WeightUnit; distance_unit: "km" | "mi" };

export type State = {
  version: 1;
  profile: Profile;
  customExercises: Exercise[];
  settings: ExerciseSetting[];
  plan: ActivePlan | null;
  workouts: LoggedWorkout[];
};

export const SEED_EXERCISES = seed.exercises as Exercise[];
export const MUSCLE_GROUPS = seed.muscleGroups;
export const RULES = seed.rules as { id: string; name: string; rule_type: "double" | "linear"; params: Record<string, unknown>; stall: null }[];

export const emptyState = (): State => ({
  version: 1,
  profile: { display_name: null, weight_unit: "kg", distance_unit: "km" },
  customExercises: [],
  settings: [],
  plan: null,
  workouts: [],
});

const uuid = () => crypto.randomUUID();

/** Copies the Lower / Upper / Full split into the user's plan. Does nothing if a plan exists. */
export function installStarterSplit(s: State): State {
  if (s.plan) return s;
  const planId = uuid();
  return {
    ...s,
    plan: {
      enrollmentId: uuid(),
      planId,
      name: seed.plan.name,
      notes: seed.plan.notes,
      days: seed.plan.days.map((d) => ({
        id: uuid(),
        label: d.label,
        day_order: d.day_order,
        week_number: d.week_number,
        plan_day_exercises: d.exercises.map((x, position) => ({ id: uuid(), position, ...x })),
      })),
    },
  };
}

/** Saves a session, keyed on client_id so a retried save can't make a duplicate. */
export function saveWorkout(s: State, p: SavePayload): State {
  const existing = s.workouts.find((w) => w.client_id === p.client_id);
  const number =
    existing?.split_session_number ??
    (p.plan_day_id
      ? Math.max(0, ...s.workouts.filter((w) => w.plan_day_id === p.plan_day_id).map((w) => w.split_session_number ?? 0)) + 1
      : null);
  const w: LoggedWorkout = {
    id: existing?.id ?? uuid(),
    client_id: p.client_id,
    performed_on: p.performed_on,
    plan_day_id: p.plan_day_id,
    split_label: p.split_label,
    split_session_number: number,
    notes: p.notes || null,
    workout_exercises: p.exercises.map((e) => ({
      id: uuid(),
      exercise_id: e.exercise_id,
      position: e.position,
      skipped: e.skipped,
      next_session_intent: e.next_session_intent,
      intent_note: e.intent_note,
      notes: e.notes || null,
      raw_text: e.raw_text || null,
      suggestion_snapshot: e.suggestion_snapshot,
      sets: e.sets.map((x) => ({ ...x })),
    })),
  };
  const rest = s.workouts.filter((x) => x.client_id !== p.client_id);
  return { ...s, workouts: sortWorkouts([...rest, w]) };
}

const sortWorkouts = (ws: LoggedWorkout[]) =>
  [...ws].sort((a, b) => b.performed_on.localeCompare(a.performed_on) || (b.split_session_number ?? 0) - (a.split_session_number ?? 0));

export const deleteWorkout = (s: State, id: string): State => ({ ...s, workouts: s.workouts.filter((w) => w.id !== id) });

export function addExercise(
  s: State,
  input: Omit<Exercise, "id" | "owner_id" | "archived_at" | "aliases" | "muscles"> & { primary: string[]; secondary: string[] },
): { state: State; id: string } {
  const id = uuid();
  const { primary, secondary, ...rest } = input;
  const ex: Exercise = {
    ...rest,
    name: rest.name.trim(),
    id,
    owner_id: "me",
    archived_at: null,
    aliases: [],
    muscles: [
      ...primary.map((m) => ({ muscle_group_id: m, role: "primary" as const })),
      ...secondary.filter((m) => !primary.includes(m)).map((m) => ({ muscle_group_id: m, role: "secondary" as const })),
    ],
  };
  return { state: { ...s, customExercises: [...s.customExercises, ex] }, id };
}

export const allExercises = (s: State): Exercise[] =>
  [...SEED_EXERCISES, ...s.customExercises].filter((e) => !e.archived_at).sort((a, b) => a.name.localeCompare(b.name));

// ---- Backup file -------------------------------------------------------------

const backupSchema = z.object({
  app: z.literal("training-log"),
  version: z.literal(1),
  exported_at: z.string(),
  data: z.object({
    version: z.literal(1),
    profile: z.object({ display_name: z.string().nullable(), weight_unit: z.enum(["kg", "lb"]), distance_unit: z.enum(["km", "mi"]) }),
    customExercises: z.array(z.looseObject({ id: z.string(), name: z.string() })),
    settings: z.array(z.looseObject({ exercise_id: z.string() })),
    plan: z.looseObject({ planId: z.string(), days: z.array(z.looseObject({ id: z.string() })) }).nullable(),
    workouts: z.array(z.looseObject({ id: z.string(), client_id: z.string(), performed_on: z.iso.date() })),
  }),
});

export const toBackup = (s: State) => JSON.stringify({ app: "training-log", version: 1, exported_at: new Date().toISOString(), data: s }, null, 1);

/** Reads a backup file. Throws a plain-English error if it isn't one. */
export function fromBackup(text: string): State {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a Training log backup.");
  }
  const r = backupSchema.safeParse(json);
  if (!r.success) throw new Error("That file isn't a Training log backup, or it's from a newer version.");
  return r.data.data as unknown as State;
}

// ---- Device storage ------------------------------------------------------------

export const STORAGE_KEY = "training-log:data";

export function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const s = JSON.parse(raw) as State;
    return s.version === 1 ? { ...emptyState(), ...s } : emptyState();
  } catch {
    return emptyState();
  }
}

export function save(s: State) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}
