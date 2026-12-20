import { describe, expect, it } from "vitest";
import { readConditionGroups } from "./read-condition-groups";

const leaf = (fieldKey: string, operator: string, value?: unknown) => ({ fieldKey, operator, ...(value === undefined ? {} : { value }) });

describe("readConditionGroups", () => {
  it("reads null as no groups", () => {
    expect(readConditionGroups(null)).toEqual({ groups: [] });
    expect(readConditionGroups({})).toEqual({ groups: [] });
  });

  it("reads Oakportal's simple rule as an equals that is simple", () => {
    expect(readConditionGroups({ fieldKey: "hasDirectors", equals: "Yes" })).toEqual({
      groups: [{ logic: "and", rules: [{ fieldKey: "hasDirectors", operator: "equals", value: "Yes", simple: true }] }],
    });
  });

  it("reads a lone operator leaf as a rule that is not simple", () => {
    expect(readConditionGroups(leaf("status", "not_equals", "Closed"))).toEqual({
      groups: [{ logic: "and", rules: [{ fieldKey: "status", operator: "not_equals", value: "Closed", simple: false }] }],
    });
  });

  it("reads an and group of two leaves as one and group", () => {
    const raw = { logic: "and", rules: [leaf("a", "equals", "x"), leaf("b", "is_empty")] };
    expect(readConditionGroups(raw)).toEqual({
      groups: [
        {
          logic: "and",
          rules: [
            { fieldKey: "a", operator: "equals", value: "x", simple: false },
            { fieldKey: "b", operator: "is_empty", value: "", simple: false },
          ],
        },
      ],
    });
  });

  it("reads an or of leaves as one or group", () => {
    const raw = { logic: "or", rules: [leaf("a", "contains", "x"), leaf("b", "not_empty")] };
    const model = readConditionGroups(raw);
    expect(model?.groups).toHaveLength(1);
    expect(model?.groups[0].logic).toBe("or");
    expect(model?.groups[0].rules).toHaveLength(2);
  });

  it("reads an or of two groups as two groups", () => {
    const raw = {
      logic: "or",
      rules: [
        { logic: "and", rules: [leaf("a", "equals", "x"), leaf("b", "equals", "y")] },
        { logic: "and", rules: [leaf("c", "equals", "z")] },
      ],
    };
    const model = readConditionGroups(raw);
    expect(model?.groups.map((group) => group.rules.length)).toEqual([2, 1]);
  });

  it("reads a bare leaf beside a group as a one-rule and group", () => {
    const raw = { logic: "or", rules: [{ logic: "and", rules: [leaf("a", "equals", "x"), leaf("b", "equals", "y")] }, leaf("c", "is_empty")] };
    const model = readConditionGroups(raw);
    expect(model?.groups).toHaveLength(2);
    expect(model?.groups[1]).toEqual({ logic: "and", rules: [{ fieldKey: "c", operator: "is_empty", value: "", simple: false }] });
  });

  it("refuses an and group that holds a nested group", () => {
    const raw = { logic: "and", rules: [leaf("a", "equals", "x"), { logic: "or", rules: [leaf("b", "equals", "y")] }] };
    expect(readConditionGroups(raw)).toBeNull();
  });

  it("refuses an unknown operator", () => {
    expect(readConditionGroups(leaf("a", "matches", "x"))).toBeNull();
  });

  it("refuses an object value", () => {
    expect(readConditionGroups(leaf("a", "equals", { text: "x" }))).toBeNull();
  });

  it("refuses a rule nested four groups deep", () => {
    const deep = {
      logic: "or",
      rules: [{ logic: "or", rules: [{ logic: "or", rules: [{ logic: "or", rules: [leaf("a", "is_empty")] }] }] }],
    };
    expect(readConditionGroups(deep)).toBeNull();
  });

  it("refuses a group with no rules", () => {
    expect(readConditionGroups({ logic: "and", rules: [] })).toBeNull();
    expect(readConditionGroups({ rules: [] })).toBeNull();
  });

  it("reads a number or boolean value as its text", () => {
    expect(readConditionGroups(leaf("a", "equals", 5))).toEqual({
      groups: [{ logic: "and", rules: [{ fieldKey: "a", operator: "equals", value: "5", simple: false, typed: 5 }] }],
    });
    expect(readConditionGroups(leaf("a", "contains", true))).toEqual({
      groups: [{ logic: "and", rules: [{ fieldKey: "a", operator: "contains", value: "true", simple: false, typed: true }] }],
    });
  });

  it("refuses a value-operator leaf with no value", () => {
    expect(readConditionGroups({ fieldKey: "a", operator: "equals" })).toBeNull();
  });

  it("refuses a rule that is not an object", () => {
    expect(readConditionGroups("equals")).toBeNull();
    expect(readConditionGroups([leaf("a", "is_empty")])).toBeNull();
  });
});
