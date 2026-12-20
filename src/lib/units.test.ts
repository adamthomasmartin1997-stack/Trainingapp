import { describe, expect, it } from "vitest";
import { formatDistance, formatPace, formatWeight, kgTo, toKg } from "./units";

describe("units", () => {
  it("formats kg without trailing zeros", () => {
    expect(formatWeight(32, "kg")).toBe("32 kg");
    expect(formatWeight(32.5, "kg")).toBe("32.5 kg");
  });
  it("converts to lb for display, rounded to the half pound", () => {
    expect(formatWeight(100, "lb")).toBe("220.5 lb");
  });
  it("round-trips kg ↔ lb", () => {
    expect(toKg(kgTo(36, "lb"), "lb")).toBeCloseTo(36, 9);
  });
  it("formats distance and pace", () => {
    expect(formatDistance(5000, "km")).toBe("5 km");
    expect(formatDistance(21097.5, "mi")).toBe("13.11 mi");
    expect(formatPace(300, "km")).toBe("5:00 /km");
    expect(formatPace(300, "mi")).toBe("8:03 /mi");
  });
});
