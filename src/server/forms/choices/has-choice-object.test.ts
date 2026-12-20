import { describe, expect, it } from "vitest";
import { hasChoiceObject } from "./has-choice-object";

describe("hasChoiceObject", () => {
  it("is true for a choice object or a list holding one", () => {
    expect(hasChoiceObject({ value: "a", detailText: "t" })).toBe(true);
    expect(hasChoiceObject(["x", { value: "a" }])).toBe(true);
  });

  it("is false for text, a list of text, an object with no value and nothing", () => {
    expect(hasChoiceObject("a")).toBe(false);
    expect(hasChoiceObject(["a", "b"])).toBe(false);
    expect(hasChoiceObject({ masked: "S••••" })).toBe(false);
    expect(hasChoiceObject(null)).toBe(false);
  });
});
