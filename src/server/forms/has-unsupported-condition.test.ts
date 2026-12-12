import { describe, expect, it } from "vitest";
import { hasUnsupportedCondition } from "./has-unsupported-condition";

describe("hasUnsupportedCondition", () => {
  const keys = new Set(["a"]);
  it("passes both imported shapes, no condition, an empty one and Oakportal's own", () => {
    for (const raw of [
      null,
      undefined,
      {},
      { logic: "and", rules: [] },
      { fieldKey: "a", equals: "x" },
      { fieldKey: "a", operator: "equals", value: "x" },
      { logic: "or", rules: [{ fieldKey: "a", operator: "is_empty" }] },
    ]) {
      expect(hasUnsupportedCondition(raw, keys)).toBe(false);
    }
  });
  it("flags malformed rules, unknown operators and rules that point at a missing question", () => {
    for (const raw of ["x", { fieldKey: "a", operator: "matches" }, { logic: "and", rules: ["x"] }, { fieldKey: "gone", operator: "equals", value: "x" }, { fieldKey: "gone", equals: "x" }]) {
      expect(hasUnsupportedCondition(raw, keys)).toBe(true);
    }
  });
});
