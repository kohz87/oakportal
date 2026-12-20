import { describe, expect, it } from "vitest";
import { rewriteRuleKey } from "./rewrite-rule-key";

describe("rewriteRuleKey", () => {
  it("renames the key of a simple rule", () => {
    expect(rewriteRuleKey({ fieldKey: "a", equals: "Yes" }, "a", "b")).toEqual({ fieldKey: "b", equals: "Yes" });
  });

  it("renames one leaf of a nested group and leaves the other", () => {
    const group = { logic: "and", rules: [{ fieldKey: "a", operator: "equals", value: "x" }, { fieldKey: "c", operator: "equals", value: "y" }] };
    expect(rewriteRuleKey({ groups: [group] }, "a", "b")).toEqual({
      groups: [{ logic: "and", rules: [{ fieldKey: "b", operator: "equals", value: "x" }, { fieldKey: "c", operator: "equals", value: "y" }] }],
    });
  });

  it("returns an equal structure when nothing matches", () => {
    const condition = { groups: [{ logic: "or", rules: [{ fieldKey: "z", equals: "1" }] }] };
    expect(rewriteRuleKey(condition, "a", "b")).toEqual(condition);
  });

  it("returns a non-object as it is", () => {
    expect(rewriteRuleKey(null, "a", "b")).toBeNull();
    expect(rewriteRuleKey("text", "a", "b")).toBe("text");
  });

  it("does not rename a value that equals the old key", () => {
    expect(rewriteRuleKey({ fieldKey: "c", equals: "a" }, "a", "b")).toEqual({ fieldKey: "c", equals: "a" });
  });
});
