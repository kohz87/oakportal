import { describe, expect, it } from "vitest";
import { hasUnsupportedCondition } from "./has-unsupported-condition";

describe("hasUnsupportedCondition", () => {
  it("flags both imported shapes", () => {
    expect(hasUnsupportedCondition({ fieldKey: "a", operator: "equals", value: "x" })).toBe(true);
    expect(hasUnsupportedCondition({ logic: "and", rules: [{ fieldKey: "a", operator: "equals", value: "x" }] })).toBe(true);
  });
  it("passes no condition, an empty one and one Oakportal applies", () => {
    for (const raw of [null, undefined, {}, { logic: "and", rules: [] }, { fieldKey: "a", equals: "x" }]) {
      expect(hasUnsupportedCondition(raw)).toBe(false);
    }
  });
});
