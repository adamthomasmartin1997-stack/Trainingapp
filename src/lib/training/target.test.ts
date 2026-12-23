import { describe, expect, it } from "vitest";
import type { Suggestion } from "@/engine";
import { formatTarget, rowsToDraft } from "./target";

const base: Suggestion = { load: 34, reps: 8, sets: 3, kind: "weight", levelUp: true, why: "", source: "rule" };
const kg = (n: number) => `${n}kg`;

describe("target display", () => {
  it("uses the owner's shorthand", () => {
    expect(formatTarget(base, kg)).toBe("34kg 3x8");
    expect(formatTarget({ ...base, load: null }, kg)).toBe("3x8");
    expect(formatTarget({ ...base, load: null, reps: null, duration_s: 65 }, kg)).toBe("3x65s");
    expect(formatTarget({ ...base, perSet: [{ load: 77.5, reps: 5 }, { load: 90, reps: 3 }] }, kg)).toBe("77.5kg 5 · 90kg 3");
  });
  it("fills one row per suggested set", () => {
    expect(rowsToDraft(base, String)).toEqual([0, 1, 2].map(() => ({ load: "34", reps: "8", secs: "" })));
  });
});
