import { describe, expect, it } from "vitest";
import { classifyFieldRule } from "./classify-field-rule";
import { isUneditableRule } from "./is-uneditable-rule";

const keys = new Set(["a", "b"]);
const nest = (depth: number, leaf: unknown): unknown => {
  let node = leaf;
  for (let index = 0; index < depth; index += 1) node = { logic: "and", rules: [node] };
  return node;
};

describe("classifyFieldRule", () => {
  it.each<[string, unknown, Set<string> | undefined, string]>([
    ["null is no rule", null, undefined, "none"],
    ["undefined is no rule", undefined, undefined, "none"],
    ["an empty object is no rule", {}, undefined, "none"],
    ["a group with no rules is no rule", { logic: "and", rules: [] }, undefined, "none"],
    ["a text is not a rule", "equals", undefined, "not-a-rule"],
    ["a number is not a rule", 5, undefined, "not-a-rule"],
    ["an array is not a rule", [], undefined, "not-a-rule"],
    ["Oakportal's simple shape is supported", { fieldKey: "a", equals: "x" }, undefined, "supported"],
    ["an imported equals with a value is supported", { fieldKey: "a", operator: "equals", value: "x" }, undefined, "supported"],
    ["an imported equals with a number is supported", { fieldKey: "a", operator: "equals", value: 5 }, undefined, "supported"],
    ["an imported equals with a boolean is supported", { fieldKey: "a", operator: "equals", value: true }, undefined, "supported"],
    ["an imported equals with null is supported", { fieldKey: "a", operator: "equals", value: null }, undefined, "supported"],
    ["an imported equals with no value is supported", { fieldKey: "a", operator: "equals" }, undefined, "supported"],
    ["is_empty needs no value and is supported", { fieldKey: "a", operator: "is_empty" }, undefined, "supported"],
    ["not_empty is supported", { fieldKey: "a", operator: "not_empty" }, undefined, "supported"],
    ["not_equals is supported", { fieldKey: "a", operator: "not_equals", value: "x" }, undefined, "supported"],
    ["contains is supported", { fieldKey: "a", operator: "contains", value: "x" }, undefined, "supported"],
    ["is_visible is supported", { fieldKey: "a", operator: "is_visible" }, undefined, "supported"],
    ["is_not_visible is supported", { fieldKey: "a", operator: "is_not_visible" }, undefined, "supported"],
    ["an or group of supported rules is supported", { logic: "or", rules: [{ fieldKey: "a", equals: "x" }, { fieldKey: "b", operator: "is_empty" }] }, undefined, "supported"],
    ["a group with no logic is supported", { rules: [{ fieldKey: "a", equals: "x" }] }, undefined, "supported"],
    ["no fieldKey is no-question", { operator: "equals", value: "x" }, undefined, "no-question"],
    ["an empty fieldKey is no-question", { fieldKey: "", operator: "is_empty" }, undefined, "no-question"],
    ["a numeric fieldKey is no-question", { fieldKey: 5, operator: "is_empty" }, undefined, "no-question"],
    ["an unknown operator is unknown-operator", { fieldKey: "a", operator: "matches", value: "x" }, undefined, "unknown-operator"],
    ["a missing operator is unknown-operator", { fieldKey: "a", value: "x" }, undefined, "unknown-operator"],
    ["a list value is bad-value", { fieldKey: "a", operator: "equals", value: ["x"] }, undefined, "bad-value"],
    ["an object value is bad-value", { fieldKey: "a", operator: "equals", value: { v: 1 } }, undefined, "bad-value"],
    ["rules that is not a list is bad-rules", { rules: "x" }, undefined, "bad-rules"],
    ["a nested empty group is bad-rules", { logic: "and", rules: [{ rules: [] }] }, undefined, "bad-rules"],
    ["a list of texts as rules is bad-rules", { rules: ["x"] }, undefined, "bad-rules"],
    ["a group with an unknown logic is bad-rules", { logic: "xor", rules: [{ fieldKey: "a", equals: "x" }] }, undefined, "bad-rules"],
    ["a group with a text entry is bad-rules", { rules: [{ fieldKey: "a", equals: "x" }, "x"] }, undefined, "bad-rules"],
    ["a point at a missing question is missing-question", { fieldKey: "gone", equals: "x" }, keys, "missing-question"],
    ["an imported rule at a missing question is missing-question", { fieldKey: "gone", operator: "is_empty" }, keys, "missing-question"],
    ["a missing question nested in a group is missing-question", { logic: "and", rules: [{ fieldKey: "a", operator: "is_empty" }, { fieldKey: "gone", operator: "is_empty" }] }, keys, "missing-question"],
    ["a missing question is not reported without the list of questions", { fieldKey: "gone", equals: "x" }, undefined, "supported"],
    ["ten levels of groups are supported", nest(10, { fieldKey: "a", operator: "is_empty" }), undefined, "supported"],
    ["twelve levels of groups are too-deep", nest(12, { fieldKey: "a", operator: "is_empty" }), undefined, "too-deep"],
  ])("%s", (_name, condition, questionKeys, expected) => {
    expect(classifyFieldRule(condition, questionKeys)).toBe(expected);
  });

  it("marks only a rule the editor cannot hold as uneditable (an operator rule or a group of leaves is editable now)", () => {
    expect(isUneditableRule({ fieldKey: "a", operator: "is_empty" })).toBe(false);
    expect(isUneditableRule({ logic: "and", rules: [{ fieldKey: "a", operator: "is_empty" }] })).toBe(false);
    expect(isUneditableRule({ rules: "x" })).toBe(true);
    expect(isUneditableRule("not a rule")).toBe(true);
    expect(isUneditableRule({ logic: "and", rules: [{ logic: "or", rules: [{ fieldKey: "a", operator: "is_empty" }] }] })).toBe(true);
    expect(isUneditableRule({ fieldKey: "a", equals: "x" })).toBe(false);
    expect(isUneditableRule(null)).toBe(false);
    expect(isUneditableRule({})).toBe(false);
  });
});
