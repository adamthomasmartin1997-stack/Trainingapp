// Which rule and prescription apply to an exercise. Pure.
import { DEFAULT_RULE } from "./suggest";
import type { Prescription, Rule } from "./types";

export type StoredRule = { id: string; rule_type: Rule["rule_type"]; params: unknown; stall: unknown };

const DEFAULT_INCREMENT: Record<Prescription["loadType"], number> = {
  barbell_total: 2.5,
  per_dumbbell: 2,
  machine_stack: 4,
  bodyweight: 0,
  bodyweight_plus: 2.5,
};

/** Plan day exercise rule → the user's per-exercise setting → double progression. */
export function resolveRule(
  planRuleId: string | null | undefined,
  settingRuleId: string | null | undefined,
  rules: Map<string, StoredRule>,
): Rule {
  const r = (planRuleId && rules.get(planRuleId)) || (settingRuleId && rules.get(settingRuleId)) || null;
  return r ? ({ rule_type: r.rule_type, params: r.params, stall: r.stall ?? undefined } as Rule) : DEFAULT_RULE;
}

export function buildPrescription(input: {
  exercise: { load_type: string; measure: string; default_increment_kg: number | null };
  plan?: { target_sets: number | null; rep_min: number | null; rep_max: number | null; target_rpe?: number | null } | null;
  setting?: { rep_min: number | null; rep_max: number | null; increment_kg: number | null } | null;
  /** Sets in the draft, when the exercise isn't in the plan. */
  fallbackSets?: number;
}): Prescription {
  const loadType = input.exercise.load_type as Prescription["loadType"];
  const repMin = input.plan?.rep_min ?? input.setting?.rep_min ?? 8;
  const repMax = Math.max(repMin, input.plan?.rep_max ?? input.setting?.rep_max ?? 12);
  return {
    sets: input.plan?.target_sets ?? input.fallbackSets ?? 3,
    repMin,
    repMax,
    increment: input.setting?.increment_kg ?? input.exercise.default_increment_kg ?? DEFAULT_INCREMENT[loadType] ?? 2.5,
    loadType,
    measure: input.exercise.measure as Prescription["measure"],
    targetRpe: input.plan?.target_rpe ?? null,
  };
}
