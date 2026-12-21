import { describe, expect, it } from "vitest";
import { parseLine } from "./line";

const sets = (line: string, opts = {}) =>
  parseLine(line, opts).sets.map((s) => [s.load_kg, s.reps ?? `${s.duration_s}s`]);

// One test per row of the brief's format table, using lines from the sample notes.
describe("shorthand line parser", () => {
  it("uniform sets: 85kg 3x8", () => {
    const p = parseLine("BB elevated squat 85kg 3x8");
    expect(p.name).toBe("BB elevated squat");
    expect(sets("BB elevated squat 85kg 3x8")).toEqual([[85, 8], [85, 8], [85, 8]]);
    expect(p.flags).toEqual([]);
  });

  it("per-set reps: 32kg 10 9 7", () => {
    expect(sets("Incline press 32kg 10 9 7")).toEqual([[32, 10], [32, 9], [32, 7]]);
  });

  it("reps only, no set count: 8kg x12 → assume 3 sets and flag", () => {
    const p = parseLine("Lateral raises 8kg x12");
    expect(sets("Lateral raises 8kg x12")).toEqual([[8, 12], [8, 12], [8, 12]]);
    expect(p.flags).toEqual([{ kind: "assumed_sets", sets: 3 }]);
  });

  it("mixed weights in one line: 32kg 12 36kg 2x12", () => {
    expect(sets("Tricep pushdown 32kg 12 36kg 2x12")).toEqual([[32, 12], [36, 12], [36, 12]]);
  });

  it("bodyweight: Pull ups 8 7", () => {
    const p = parseLine("Pull ups 8 7");
    expect(p.name).toBe("Pull ups");
    expect(sets("Pull ups 8 7")).toEqual([[null, 8], [null, 7]]);
  });

  it("timed: Planks 3x1 min", () => {
    expect(sets("Planks 3x1 min")).toEqual([[null, "60s"], [null, "60s"], [null, "60s"]]);
    expect(sets("Plank 3x45s")).toEqual([[null, "45s"], [null, "45s"], [null, "45s"]]);
  });

  it("name only, no data: flagged", () => {
    const p = parseLine("Planks");
    expect(p).toMatchObject({ name: "Planks", sets: [], flags: [{ kind: "no_data" }] });
    expect(parseLine("Face pulls???").name).toBe("Face pulls???");
  });

  it("zero load: Hack squat 0 3x12", () => {
    const p = parseLine("Hack squat 0 3x12");
    expect(p.name).toBe("Hack squat");
    expect(sets("Hack squat 0 3x12")).toEqual([[0, 12], [0, 12], [0, 12]]);
  });

  it("technique tag: drop set marks the last set", () => {
    const p = parseLine("Tricep pushdown 36kg 3x10 drop set");
    expect(p.sets.map((s) => s.set_type)).toEqual(["working", "working", "drop"]);
    expect(p.note).toBe("drop set");
  });

  describe("progression intent (kept as a note to self)", () => {
    it.each([
      ["RDL 60kg 3x12 up weight keep form", ["up_weight"], null],
      ["Db row 34kg 3x8 up reps", ["up_reps"], null],
      ["BB elevated squat 85kg 3x8 up to 10", ["up_reps"], "up to 10"],
      ["BB elevated squat 80kg 3x8 up?", [], "up?"],
      ["Bulgarian 16kg 3x8 up weight Or reps", ["up_weight", "up_reps"], "up weight or reps"],
      ["Db row 34kg 3x8 (up to 4 sets)", ["add_set"], "up to 4 sets"],
      ["Db row 26kg 3x12 (up to 4)", ["add_set"], "up to 4 sets"],
      ["RDL 50kg 3x10 up", ["up_weight"], null],
    ])("%s", (line, intents, note) => {
      const p = parseLine(line);
      expect(p.intents).toEqual(intents);
      expect(p.intentNote).toBe(note);
      expect(p.sets.length).toBe(3);
    });
  });

  it("form notes stay as a note: keep form", () => {
    expect(parseLine("RDL 60kg 3x12 up weight keep form").note).toBe("keep form");
  });

  it("flags implausible reps: Cable curls 36kg 3x23", () => {
    expect(parseLine("Cable curls 36kg 3x23").flags).toEqual([{ kind: "implausible_reps", reps: 23 }]);
    // 3x20 twists are normal for that exercise.
    expect(parseLine("Decline twists 10kg 3x20", { repMax: 20 }).flags).toEqual([]);
  });

  it("flags a load with no reps: Deadlift 100kg", () => {
    const p = parseLine("Deadlift 100kg");
    expect(p.sets).toEqual([]);
    expect(p.flags).toEqual([{ kind: "missing_reps", load_kg: 100 }]);
  });

  it("parses the data part alone, as typed in the log screen", () => {
    expect(sets("32kg 12 36kg 2x12")).toEqual([[32, 12], [36, 12], [36, 12]]);
    expect(parseLine("32kg 10 9 7 up weight").intents).toEqual(["up_weight"]);
  });

  it("accepts decimals", () => {
    expect(sets("Lat pulldown 42.5kg 2x10")).toEqual([[42.5, 10], [42.5, 10]]);
  });
});
