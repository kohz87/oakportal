import { describe, expect, it } from "vitest";
import { isChoiceType } from "./is-choice-type";

describe("isChoiceType", () => {
  it("is true for the three choice types only", () => {
    expect(isChoiceType("SINGLE_CHOICE")).toBe(true);
    expect(isChoiceType("MULTIPLE_CHOICE")).toBe(true);
    expect(isChoiceType("DROPDOWN")).toBe(true);
    expect(isChoiceType("SHORT_TEXT")).toBe(false);
    expect(isChoiceType(undefined)).toBe(false);
  });
});
