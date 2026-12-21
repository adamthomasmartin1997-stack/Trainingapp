import { describe, expect, it } from "vitest";
import { matchExercise, type NamedExercise } from "./exercise-name";

const lib: NamedExercise[] = [
  { id: "inc", name: "DB incline press", aliases: ["Incline press", "Incline bench"] },
  { id: "legext", name: "Leg extension", aliases: ["Leg ext"] },
  { id: "curl", name: "Dumbbell curl", aliases: ["Db curl"] },
  { id: "lat", name: "Lat pulldown", aliases: ["Weighted lat pulldowns"] },
  { id: "face", name: "Face pull", aliases: [] },
  { id: "lcurl", name: "Lying leg curl", aliases: ["Leg curl"] },
];

describe("exercise name matching", () => {
  it.each([
    ["Incline bench", "inc", "exact"],
    ["Incline press", "inc", "exact"],
    ["Leg ext", "legext", "exact"],
    ["Lat Pulldowns", "lat", "exact"],
    ["Weighted Lat Pulldowns", "lat", "exact"],
    ["Face pulls???", "face", "exact"],
    ["Lying Leg Curl", "lcurl", "exact"],
    ["Leg extension as ill", "legext", "fuzzy"],
    ["Db Curlsl", "curl", "fuzzy"],
  ])("%s", (typed, id, how) => {
    expect(matchExercise(typed, lib)).toEqual({ id, how });
  });

  it("returns null for unknown names", () => {
    expect(matchExercise("Stretch", lib)).toBeNull();
    expect(matchExercise("", lib)).toBeNull();
  });
});
