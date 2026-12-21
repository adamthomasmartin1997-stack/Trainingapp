import { describe, expect, it } from "vitest";
import { isActiveTab, TABS } from "./tab-bar";

describe("tab bar", () => {
  it("has the five agreed tabs in order", () => {
    expect(TABS.map((t) => t.label)).toEqual(["Today", "History", "Food", "Plans", "Progress"]);
  });
  it("marks Today only on the home path", () => {
    expect(isActiveTab("/", "/")).toBe(true);
    expect(isActiveTab("/history", "/")).toBe(false);
    expect(isActiveTab("/log", "/")).toBe(true);
  });
  it("marks a tab on its sub-pages", () => {
    expect(isActiveTab("/plans/abc", "/plans")).toBe(true);
    expect(isActiveTab("/plansx", "/plans")).toBe(false);
  });
});
