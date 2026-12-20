import { describe, expect, it } from "vitest";
import { resolveConditionTreeValues } from "./resolve-condition-tree-values";

const controllers = [
  {
    key: "hasDirectors",
    type: "SINGLE_CHOICE" as const,
    options: [
      { label: "Yes, I have directors", value: "Yes" },
      { label: "No", value: "No" },
    ],
  },
  {
    key: "tags",
    type: "MULTIPLE_CHOICE" as const,
    options: [
      { label: "Payroll", value: "payroll" },
      { label: "Tax", value: "tax" },
    ],
  },
];

describe("resolveConditionTreeValues", () => {
  it("turns the wording of a choice into its stored value in a simple rule", () => {
    expect(resolveConditionTreeValues({ fieldKey: "hasDirectors", equals: "Yes, I have directors" }, controllers)).toEqual({
      fieldKey: "hasDirectors",
      equals: "Yes",
    });
  });

  it("resolves each leaf of a group against its own question", () => {
    const tree = {
      logic: "and",
      rules: [
        { fieldKey: "hasDirectors", operator: "equals", value: "Yes, I have directors" },
        { fieldKey: "tags", operator: "contains", value: "Payroll" },
      ],
    };
    expect(resolveConditionTreeValues(tree, controllers)).toEqual({
      logic: "and",
      rules: [
        { fieldKey: "hasDirectors", operator: "equals", value: "Yes" },
        { fieldKey: "tags", operator: "contains", value: "payroll" },
      ],
    });
  });

  it("keeps the typed value for a question that is not in the list", () => {
    const tree = { fieldKey: "unknown", operator: "equals", value: "Typed text" };
    expect(resolveConditionTreeValues(tree, controllers)).toEqual(tree);
  });

  it("leaves an is_empty leaf untouched", () => {
    const tree = { fieldKey: "hasDirectors", operator: "is_empty", value: "Yes, I have directors" };
    expect(resolveConditionTreeValues(tree, controllers)).toEqual(tree);
  });
});
