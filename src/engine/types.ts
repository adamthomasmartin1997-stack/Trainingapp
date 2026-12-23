// Progression engine types. Pure data: no I/O.
import { z } from "zod";

export type Intent = "up_weight" | "up_reps" | "add_set";

export type EngineSet = {
  /** kg; null = bodyweight */
  load_kg: number | null;
  reps: number | null;
  duration_s: number | null;
  rpe?: number | null;
  set_type?: "working" | "drop" | "warmup";
};

/** One past session of this exercise, newest first in the history array. */
export type Session = {
  performed_on: string;
  sets: EngineSet[];
  intents: Intent[];
  intentNote: string | null;
};

/** What the plan asks for, with per-exercise overrides already applied. */
export type Prescription = {
  sets: number;
  repMin: number;
  repMax: number;
  /** kg per jump (per hand for dumbbells) */
  increment: number;
  loadType: "barbell_total" | "per_dumbbell" | "machine_stack" | "bodyweight" | "bodyweight_plus";
  measure: "weight_reps" | "reps" | "time";
  targetRpe?: number | null;
};

// Rule parameters, validated with Zod (rules are user-configurable).
export const doubleParams = z.object({
  /** Sessions at the top of the range before adding weight. */
  sessions_at_top: z.number().int().min(1).default(1),
  /** Reps climb in steps of this many (8 → 10 → 12). */
  rep_step: z.number().int().min(1).default(2),
});
export const linearParams = z.object({
  /** Overrides the exercise increment, e.g. deadlift +10 kg. */
  increment_kg: z.number().positive().optional(),
});
export const rpeParams = z.object({
  target_rpe: z.number().min(5).max(10).default(8),
});
export const percentTmParams = z.object({
  training_max_kg: z.number().positive(),
  /** One entry per week of the cycle; each lists % of TM and reps per set. */
  weeks: z
    .array(z.object({ pct: z.array(z.number().positive().max(1.2)).min(1), reps: z.array(z.number().int().positive()).min(1) }))
    .min(1),
  /** Added to the training max after each full cycle. */
  tm_increment_kg: z.number().min(0).default(2.5),
});
export const addSetParams = z.object({
  max_sets: z.number().int().min(1).default(4),
});
export const stallParams = z.object({
  /** Sessions without progress before a deload. */
  after_sessions: z.number().int().min(2).default(3),
  /** Drop the load by this fraction. */
  deload_pct: z.number().min(0.05).max(0.5).default(0.1),
});

export type Rule =
  | { rule_type: "double"; params: unknown; stall?: unknown }
  | { rule_type: "linear"; params: unknown; stall?: unknown }
  | { rule_type: "rpe"; params: unknown; stall?: unknown }
  | { rule_type: "percent_tm"; params: unknown; stall?: unknown }
  | { rule_type: "add_set"; params: unknown; stall?: unknown };

export type SuggestionKind =
  | "start" // nothing logged yet
  | "weight" // add weight
  | "reps" // same weight, more reps
  | "sets" // add a set
  | "repeat" // same again
  | "deload" // drop the weight after a stall
  | "planned"; // %TM: whatever this week prescribes

export type Suggestion = {
  /** kg for every set (null = bodyweight or not known yet) */
  load: number | null;
  /** target reps per set (the bottom of what to aim for) */
  reps: number | null;
  /** per-set targets when they differ (%TM weeks) */
  perSet?: { load: number | null; reps: number | null }[];
  duration_s?: number | null;
  sets: number;
  kind: SuggestionKind;
  /** true when this session should add weight: shown as ↑ and a "Level up" chip */
  levelUp: boolean;
  /** plain-English reason */
  why: string;
  /** what drove it */
  source: "rule" | "intent" | "stall" | "none";
};
