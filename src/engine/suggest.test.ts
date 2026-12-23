import { describe, expect, it } from "vitest";
import { parseLine } from "@/parser/line";
import { DEFAULT_RULE, suggest } from "./suggest";
import type { Prescription, Rule, Session } from "./types";

/** A session built from one line of the sample notes. */
const s = (line: string, on = "2026-12-01"): Session => {
  const p = parseLine(line);
  return { performed_on: on, sets: p.sets, intents: p.intents, intentNote: p.intentNote };
};
const rx = (over: Partial<Prescription> = {}): Prescription => ({
  sets: 3, repMin: 8, repMax: 12, increment: 2, loadType: "per_dumbbell", measure: "weight_reps", ...over,
});
const pick = ({ load, reps, sets, kind, levelUp, source }: ReturnType<typeof suggest>) => ({ load, reps, sets, kind, levelUp, source });

describe("double progression (default)", () => {
  it("12/12/12 → add the increment and drop back to the bottom", () => {
    const out = suggest(DEFAULT_RULE, [s("Lying leg curl 45kg 3x12")], rx({ increment: 4, loadType: "machine_stack" }));
    expect(pick(out)).toEqual({ load: 49, reps: 8, sets: 3, kind: "weight", levelUp: true, source: "rule" });
    expect(out.why).toBe("You hit 12/12/12 at 45 kg last time → +4 kg, back to 8.");
  });

  it("reps climb in steps of 2: 8/8/8 → 10s", () => {
    const out = suggest(DEFAULT_RULE, [s("Incline press 28kg 3x8")], rx());
    expect(pick(out)).toMatchObject({ load: 28, reps: 10, kind: "reps", levelUp: false });
    expect(out.why).toBe("You did 8/8/8 at 28 kg → aim for 10s.");
  });

  it("12/10/10 → aim for 12s", () => {
    expect(suggest(DEFAULT_RULE, [s("Tricep Overhead extension 26kg 12 10 10")], rx({ increment: 4 })).reps).toBe(12);
  });

  it("10/9/7 → get every set to 8 first", () => {
    const out = suggest(DEFAULT_RULE, [s("Incline press 32kg 10 9 7")], rx());
    expect(pick(out)).toMatchObject({ load: 32, reps: 8, kind: "repeat" });
    expect(out.why).toBe("You did 10/9/7 at 32 kg → get every set to 8 first.");
  });

  it("mixed loads (32 kg ×12 then 36 kg 2×12) → all sets at the top load", () => {
    const out = suggest(DEFAULT_RULE, [s("Tricep pushdown 32kg 12 36kg 2x12")], rx({ increment: 4 }));
    expect(pick(out)).toMatchObject({ load: 36, reps: 12, sets: 3, kind: "repeat" });
    expect(out.why).toContain("all 3 sets at 36 kg");
  });

  it("sessions at the top before adding weight is configurable", () => {
    const rule: Rule = { rule_type: "double", params: { sessions_at_top: 2 } };
    const once = suggest(rule, [s("Lying leg curl 45kg 3x12"), s("Lying leg curl 45kg 3x10")], rx({ increment: 4 }));
    expect(pick(once)).toMatchObject({ load: 45, kind: "repeat", levelUp: false });
    expect(once.why).toContain("1 more session at the top");
    const twice = suggest(rule, [s("Lying leg curl 45kg 3x12"), s("Lying leg curl 45kg 3x12")], rx({ increment: 4 }));
    expect(twice.load).toBe(49);
  });

  it("ignores drop sets when judging progress", () => {
    const out = suggest(DEFAULT_RULE, [s("Tricep pushdown 36kg 3x10 drop set")], rx({ increment: 4 }));
    expect(pick(out)).toMatchObject({ load: 36, reps: 12, kind: "reps" });
  });

  it("bodyweight + added weight: pull-ups at the top of 6–8 → add 2.5 kg", () => {
    const p = rx({ sets: 2, repMin: 6, repMax: 8, increment: 2.5, loadType: "bodyweight_plus" });
    expect(suggest(DEFAULT_RULE, [s("Pull ups 8 7")], p)).toMatchObject({ load: null, reps: 8, kind: "reps" });
    expect(suggest(DEFAULT_RULE, [s("Pull ups 8 8")], p)).toMatchObject({ load: 2.5, reps: 6, kind: "weight", levelUp: true });
  });

  it("plain bodyweight at the top → suggest a harder variation, not weight", () => {
    const p = rx({ sets: 2, repMin: 6, repMax: 8, loadType: "bodyweight" });
    expect(suggest(DEFAULT_RULE, [s("Pull ups 8 8")], p)).toMatchObject({ load: null, kind: "repeat", levelUp: false });
  });

  it("timed holds: 3×60s → 65s", () => {
    const out = suggest(DEFAULT_RULE, [s("Planks 3x1 min")], rx({ measure: "time", loadType: "bodyweight" }));
    expect(out).toMatchObject({ duration_s: 65, sets: 3 });
  });

  it("first time → no load, the bottom of the range", () => {
    expect(pick(suggest(DEFAULT_RULE, [], rx()))).toEqual({
      load: null, reps: 8, sets: 3, kind: "start", levelUp: false, source: "none",
    });
    expect(suggest(DEFAULT_RULE, [], rx()).why).toBe("First time: pick a weight you can do for 3 × 8–12.");
    expect(suggest(DEFAULT_RULE, [], rx({ measure: "time", loadType: "bodyweight" })).why).toBe(
      "First time: log how long you hold each of your 3 sets.",
    );
    expect(suggest(DEFAULT_RULE, [], rx({ sets: 2, repMin: 6, repMax: 8, loadType: "bodyweight_plus" })).why).toBe(
      "First time: aim for 2 × 6–8.",
    );
  });
});

describe("intent flags beat the rule", () => {
  it("“up weight” → add weight even mid-range", () => {
    const out = suggest(DEFAULT_RULE, [s("RDL 60kg 3x12 up weight keep form")], rx({ increment: 5, loadType: "barbell_total" }));
    expect(pick(out)).toMatchObject({ load: 65, reps: 8, kind: "weight", levelUp: true, source: "intent" });
    expect(out.why).toBe("You noted “up weight” → 65 kg, back to 8.");
    // Mid-range too: the rule alone would say 10s.
    expect(suggest(DEFAULT_RULE, [s("Bulgarian 12kg 3x8 up")], rx()).load).toBe(14);
  });

  it("“up reps” → same weight, next rung", () => {
    const out = suggest(DEFAULT_RULE, [s("Db row 34kg 3x8 up reps")], rx());
    expect(pick(out)).toMatchObject({ load: 34, reps: 10, kind: "reps", source: "intent" });
  });

  it("“up to 10” → exactly 10", () => {
    const out = suggest(DEFAULT_RULE, [s("BB elevated squat 85kg 3x8 up to 10")], rx({ increment: 5, loadType: "barbell_total" }));
    expect(pick(out)).toMatchObject({ load: 85, reps: 10, kind: "reps" });
    expect(out.why).toBe("You noted “up to 10” → 10s at 85 kg.");
  });

  it("“(up to 4 sets)” → 4 sets at the same weight", () => {
    const out = suggest(DEFAULT_RULE, [s("Db row 34kg 3x8 (up to 4 sets)")], rx());
    expect(pick(out)).toMatchObject({ load: 34, reps: 8, sets: 4, kind: "sets", source: "intent" });
  });

  it("“(up to 4)” after Db row 3x12 → 4 sets", () => {
    expect(suggest(DEFAULT_RULE, [s("Db row 26kg 3x12 (up to 4)")], rx()).sets).toBe(4);
  });

  it("“up weight or reps” → the rule decides, but it must move", () => {
    const mid = suggest(DEFAULT_RULE, [s("Bulgarian 16kg 3x8 up weight Or reps")], rx());
    expect(pick(mid)).toMatchObject({ load: 16, reps: 10, kind: "reps", source: "intent" });
    const top = suggest(DEFAULT_RULE, [s("Bulgarian 16kg 3x12 up weight Or reps")], rx());
    expect(pick(top)).toMatchObject({ load: 18, reps: 8, kind: "weight" });
  });

  it("“up?” is only a maybe: the rule decides and the note is shown", () => {
    const out = suggest(DEFAULT_RULE, [s("BB elevated squat 80kg 3x8 up?")], rx({ increment: 5 }));
    expect(pick(out)).toMatchObject({ load: 80, reps: 10, source: "rule" });
    expect(out.why).toContain("(You wrote “up?”.)");
  });
});

describe("linear", () => {
  const rule: Rule = { rule_type: "linear", params: { increment_kg: 10 } };
  const p = rx({ repMin: 5, repMax: 8, increment: 2.5, loadType: "barbell_total" });
  it("all sets done → +10 kg (deadlift 120 → 130)", () => {
    const out = suggest(rule, [s("Deadlift 120kg 3x6")], p);
    expect(pick(out)).toMatchObject({ load: 130, reps: 5, kind: "weight", levelUp: true });
    expect(out.why).toBe("All 3 sets of 5+ at 120 kg → +10 kg.");
  });
  it("missed reps → same weight", () => {
    expect(suggest(rule, [s("Deadlift 130kg 5 5 4")], p)).toMatchObject({ load: 130, kind: "repeat" });
  });
});

describe("stall → deload", () => {
  const rule: Rule = { rule_type: "double", params: {}, stall: { after_sessions: 3, deload_pct: 0.1 } };
  const p = rx({ increment: 4, loadType: "machine_stack" });
  it("three sessions with no progress → drop 10%, rounded to the machine's steps", () => {
    const h = [s("Leg curl 45kg 3x10"), s("Leg curl 45kg 3x10"), s("Leg curl 45kg 3x10")];
    const out = suggest(rule, h, p);
    expect(pick(out)).toMatchObject({ load: 40, reps: 8, kind: "deload", source: "stall" });
    expect(out.why).toBe("No progress in your last 3 sessions at 45 kg → drop to 40 kg and build back up.");
  });
  it("any progress in the window → no deload", () => {
    const h = [s("Leg curl 45kg 3x10"), s("Leg curl 45kg 10 10 8"), s("Leg curl 45kg 3x10")];
    expect(suggest(rule, h, p).kind).toBe("reps");
  });
  it("a note to self still wins", () => {
    const h = [s("Leg curl 45kg 3x10 up weight"), s("Leg curl 45kg 3x10"), s("Leg curl 45kg 3x10")];
    expect(suggest(rule, h, p)).toMatchObject({ load: 49, source: "intent" });
  });
});

describe("RPE", () => {
  const rule: Rule = { rule_type: "rpe", params: { target_rpe: 8 } };
  const withRpe = (rpe: number, reps = 8): Session => ({
    performed_on: "2026-12-01", intents: [], intentNote: null,
    sets: [0, 1, 2].map(() => ({ load_kg: 100, reps, duration_s: null, rpe })),
  });
  const p = rx({ increment: 2.5, loadType: "barbell_total" });
  it("easy (RPE 6) → add weight", () => expect(suggest(rule, [withRpe(6)], p)).toMatchObject({ load: 102.5, kind: "weight" }));
  it("a bit easy (RPE 7.5) → one more rep", () => expect(suggest(rule, [withRpe(7.5)], p)).toMatchObject({ load: 100, reps: 9 }));
  it("on target → same again", () => expect(suggest(rule, [withRpe(8)], p).kind).toBe("repeat"));
  it("too hard (RPE 9.5) → ease back", () => expect(suggest(rule, [withRpe(9.5)], p)).toMatchObject({ load: 97.5, kind: "deload" }));
  it("no RPE logged → falls back to reps then weight", () => {
    expect(suggest(rule, [s("Bench 100kg 3x8")], p).why).toContain("No RPE logged");
  });
});

describe("% of training max", () => {
  const rule: Rule = {
    rule_type: "percent_tm",
    params: {
      training_max_kg: 120,
      tm_increment_kg: 5,
      weeks: [
        { pct: [0.65, 0.75, 0.85], reps: [5, 5, 5] },
        { pct: [0.7, 0.8, 0.9], reps: [3, 3, 3] },
        { pct: [0.75, 0.85, 0.95], reps: [5, 3, 1] },
      ],
    },
  };
  const p = rx({ increment: 2.5, loadType: "barbell_total" });
  it("week 1 from the training max, rounded to the plates", () => {
    const out = suggest(rule, [], p);
    expect(out.perSet).toEqual([{ load: 77.5, reps: 5 }, { load: 90, reps: 5 }, { load: 102.5, reps: 5 }]);
    expect(out.why).toBe("Week 1 of 3: 65/75/85% of your 120 kg training max.");
  });
  it("next cycle raises the training max", () => {
    const h = [s("Bench 110kg 5 3 1"), s("Bench 95kg 3x3"), s("Bench 100kg 3x5")];
    const out = suggest(rule, h, p);
    expect(out).toMatchObject({ levelUp: true, kind: "planned" });
    expect(out.why).toContain("125 kg training max");
  });
});

describe("add a set", () => {
  const rule: Rule = { rule_type: "add_set", params: { max_sets: 4 } };
  it("top of the range → one more set", () => {
    expect(suggest(rule, [s("Db row 34kg 3x12")], rx())).toMatchObject({ load: 34, sets: 4, reps: 8, kind: "sets" });
  });
  it("at max sets and the top → add weight, back to the base sets", () => {
    expect(suggest(rule, [s("Db row 34kg 4x12")], rx())).toMatchObject({ load: 36, sets: 3, kind: "weight", levelUp: true });
  });
  it("below the top → reps first", () => {
    expect(suggest(rule, [s("Db row 34kg 4x8")], rx())).toMatchObject({ load: 34, sets: 4, reps: 10 });
  });
});
