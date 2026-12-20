import { readConditionGroups } from "./read-condition-groups";
import { describe, expect, it } from "vitest";
import type { ConditionModel, ConditionRule } from "./condition-model";
import { writeConditionGroups } from "./write-condition-groups";

const rule = (fieldKey: string, operator: ConditionRule["operator"], value = "", simple = false): ConditionRule => ({ fieldKey, operator, value, simple });

describe("writeConditionGroups", () => {
  it("writes an empty model as null", () => {
    expect(writeConditionGroups({ groups: [] })).toBeNull();
    expect(writeConditionGroups({ groups: [{ logic: "and", rules: [] }] })).toBeNull();
  });

  it("writes a lone simple equals in the simple shape", () => {
    const model: ConditionModel = { groups: [{ logic: "and", rules: [rule("hasDirectors", "equals", "Yes", true)] }] };
    expect(writeConditionGroups(model)).toEqual({ fieldKey: "hasDirectors", equals: "Yes" });
  });

  it("writes a lone not_equals as an operator leaf", () => {
    const model: ConditionModel = { groups: [{ logic: "and", rules: [rule("status", "not_equals", "Closed")] }] };
    expect(writeConditionGroups(model)).toEqual({ fieldKey: "status", operator: "not_equals", value: "Closed" });
  });

  it("writes two rules in one and group", () => {
    const model: ConditionModel = {
      groups: [{ logic: "and", rules: [rule("a", "equals", "x"), rule("b", "contains", "y")] }],
    };
    expect(writeConditionGroups(model)).toEqual({
      logic: "and",
      rules: [
        { fieldKey: "a", operator: "equals", value: "x" },
        { fieldKey: "b", operator: "contains", value: "y" },
      ],
    });
  });

  it("writes two groups as an or of groups", () => {
    const model: ConditionModel = {
      groups: [
        { logic: "and", rules: [rule("a", "equals", "x"), rule("b", "equals", "y")] },
        { logic: "and", rules: [rule("c", "not_empty")] },
      ],
    };
    expect(writeConditionGroups(model)).toEqual({
      logic: "or",
      rules: [
        {
          logic: "and",
          rules: [
            { fieldKey: "a", operator: "equals", value: "x" },
            { fieldKey: "b", operator: "equals", value: "y" },
          ],
        },
        { logic: "and", rules: [{ fieldKey: "c", operator: "not_empty" }] },
      ],
    });
  });

  it("keeps an equals on a multiple-choice question as equals", () => {
    const model: ConditionModel = {
      groups: [{ logic: "and", rules: [rule("tags", "equals", "Payroll"), rule("a", "equals", "x")] }],
    };
    expect(writeConditionGroups(model)).toEqual({
      logic: "and",
      rules: [
        { fieldKey: "tags", operator: "equals", value: "Payroll" },
        { fieldKey: "a", operator: "equals", value: "x" },
      ],
    });
  });

  it("writes no value for an operator that takes none", () => {
    const model: ConditionModel = { groups: [{ logic: "and", rules: [rule("a", "is_empty", "ignored")] }] };
    expect(writeConditionGroups(model)).toEqual({ fieldKey: "a", operator: "is_empty" });
  });

  it("drops a rule with no fieldKey", () => {
    const model: ConditionModel = {
      groups: [{ logic: "and", rules: [rule("", "equals", "x"), rule("a", "not_empty")] }],
    };
    expect(writeConditionGroups(model)).toEqual({ fieldKey: "a", operator: "not_empty" });
  });

  it.each(["not_equals", "contains"] as const)("writes a rule changed to %s in full, never as equals", (operator) => {
    const model = { groups: [{ logic: "and" as const, rules: [{ fieldKey: "zz_a", operator, value: "yes", simple: true }] }] };
    expect(writeConditionGroups(model)).toEqual({ fieldKey: "zz_a", operator, value: "yes" });
  });

  it("writes a number or yes/no value back as the same type when it was not edited, and as text once it was", () => {
    const stored = { logic: "and", rules: [{ fieldKey: "zz_a", operator: "equals", value: 5 }, { fieldKey: "zz_b", operator: "equals", value: true }] };
    const model = readConditionGroups(stored);
    expect(model && writeConditionGroups(model)).toEqual(stored);
    const edited = model && { groups: [{ ...model.groups[0], rules: [{ ...model.groups[0].rules[0], value: "6" }, model.groups[0].rules[1]] }] };
    expect(edited && writeConditionGroups(edited)).toEqual({ logic: "and", rules: [{ fieldKey: "zz_a", operator: "equals", value: "6" }, { fieldKey: "zz_b", operator: "equals", value: true }] });
  });
});
