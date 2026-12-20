import { describe, expect, it } from "vitest";
import { isUneditableRule } from "./is-uneditable-rule";

const leaf = (fieldKey: string, operator: string, value?: unknown) => ({ fieldKey, operator, ...(value === undefined ? {} : { value }) });

describe("isUneditableRule", () => {
  it("is false for a simple rule", () => {
    expect(isUneditableRule({ fieldKey: "hasDirectors", equals: "Yes" })).toBe(false);
  });

  it("is false for an and group of leaves, which the editor can show", () => {
    expect(isUneditableRule({ logic: "and", rules: [leaf("a", "equals", "x"), leaf("b", "is_empty")] })).toBe(false);
  });

  it("is true for a nested group inside an and group", () => {
    expect(isUneditableRule({ logic: "and", rules: [leaf("a", "equals", "x"), { logic: "or", rules: [leaf("b", "is_empty")] }] })).toBe(true);
  });

  it("is false for null", () => {
    expect(isUneditableRule(null)).toBe(false);
  });

  it("is true for an unknown operator", () => {
    expect(isUneditableRule(leaf("a", "matches", "x"))).toBe(true);
  });
});
