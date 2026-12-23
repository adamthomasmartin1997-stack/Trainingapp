import { describe, expect, it } from "vitest";
import { buildPrescription, resolveRule, type StoredRule } from "./resolve";

const rules = new Map<string, StoredRule>([
  ["lin", { id: "lin", rule_type: "linear", params: { increment_kg: 10 }, stall: null }],
  ["dbl", { id: "dbl", rule_type: "double", params: { sessions_at_top: 2 }, stall: null }],
]);

describe("rule resolution", () => {
  it("plan rule first, then the user's setting, then double progression", () => {
    expect(resolveRule("lin", "dbl", rules).rule_type).toBe("linear");
    expect(resolveRule(null, "dbl", rules).params).toEqual({ sessions_at_top: 2 });
    expect(resolveRule(null, null, rules)).toMatchObject({ rule_type: "double" });
    expect(resolveRule("missing", null, rules).rule_type).toBe("double");
  });
});

describe("prescription", () => {
  const ex = { load_type: "per_dumbbell", measure: "weight_reps", default_increment_kg: 2 };
  it("takes the plan's sets and range", () => {
    expect(buildPrescription({ exercise: ex, plan: { target_sets: 3, rep_min: 6, rep_max: 8 } })).toMatchObject({
      sets: 3, repMin: 6, repMax: 8, increment: 2,
    });
  });
  it("falls back to the user's setting, then 8–12", () => {
    expect(buildPrescription({ exercise: ex, setting: { rep_min: 10, rep_max: 15, increment_kg: 1 } })).toMatchObject({
      repMin: 10, repMax: 15, increment: 1,
    });
    expect(buildPrescription({ exercise: { ...ex, default_increment_kg: null }, fallbackSets: 4 })).toMatchObject({
      sets: 4, repMin: 8, repMax: 12, increment: 2,
    });
  });
});
