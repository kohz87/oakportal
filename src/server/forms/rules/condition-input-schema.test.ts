import { describe, expect, it } from "vitest";
import { conditionInputSchema } from "./condition-input-schema";

const leaf = (fieldKey = "a", operator = "equals", value: unknown = "x") => ({ fieldKey, operator, value });
const group = (rules: unknown[], logic = "and") => ({ logic, rules });

describe("conditionInputSchema", () => {
  it("accepts a simple rule", () => {
    expect(conditionInputSchema.safeParse({ fieldKey: "hasDirectors", equals: "Yes" }).success).toBe(true);
  });

  it("accepts a group of rules, and null", () => {
    expect(conditionInputSchema.safeParse(group([leaf(), leaf("b", "is_empty", undefined)], "or")).success).toBe(true);
    expect(conditionInputSchema.safeParse(null).success).toBe(true);
  });

  it("refuses 26 rules", () => {
    const rules = Array.from({ length: 26 }, (_, index) => leaf(`k${index}`));
    expect(conditionInputSchema.safeParse(group(rules)).success).toBe(false);
  });

  it("refuses a rule nested five groups deep", () => {
    let node: unknown = leaf();
    for (let index = 0; index < 5; index += 1) node = group([node]);
    expect(conditionInputSchema.safeParse(node).success).toBe(false);
  });

  it("refuses an unknown operator", () => {
    expect(conditionInputSchema.safeParse(leaf("a", "matches")).success).toBe(false);
  });

  it("refuses a string of 2001 characters", () => {
    expect(conditionInputSchema.safeParse({ fieldKey: "a", equals: "x".repeat(2001) }).success).toBe(false);
    expect(conditionInputSchema.safeParse({ fieldKey: "a", equals: "x".repeat(2000) }).success).toBe(true);
  });
});
