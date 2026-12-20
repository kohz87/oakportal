import type { ConditionModel } from "@/server/forms/rules/condition-model";
import { describe, expect, it } from "vitest";
import { reduceConditionModel } from "./reduce-condition-model";

const rule = (fieldKey: string, value = "yes") => ({ fieldKey, operator: "equals" as const, value, simple: true });
const ONE: ConditionModel = { groups: [{ logic: "and", rules: [rule("zz_a"), rule("zz_b")] }] };
const TWO: ConditionModel = { groups: [{ logic: "and", rules: [rule("zz_a")] }, { logic: "or", rules: [rule("zz_c")] }] };

describe("reduceConditionModel", () => {
  it("adds a group that starts with one rule on the question given", () => {
    const next = reduceConditionModel(ONE, { kind: "addGroup", firstKey: "zz_d" });
    expect(next.groups[1]).toEqual({ logic: "and", rules: [{ fieldKey: "zz_d", operator: "equals", value: "", simple: true }] });
  });

  it("removes a group by its index", () => {
    expect(reduceConditionModel(TWO, { kind: "removeGroup", i: 0 }).groups).toEqual([TWO.groups[1]]);
  });

  it("sets the logic of a group", () => {
    expect(reduceConditionModel(TWO, { kind: "setLogic", i: 1, logic: "and" }).groups[1].logic).toBe("and");
  });

  it("adds a rule to a group", () => {
    const next = reduceConditionModel(TWO, { kind: "addRule", i: 0, firstKey: "zz_e" });
    expect(next.groups[0].rules.map((r) => r.fieldKey)).toEqual(["zz_a", "zz_e"]);
  });

  it("removes a rule, and removes the group when its last rule goes", () => {
    expect(reduceConditionModel(ONE, { kind: "removeRule", i: 0, j: 0 }).groups[0].rules.map((r) => r.fieldKey)).toEqual(["zz_b"]);
    expect(reduceConditionModel(TWO, { kind: "removeRule", i: 0, j: 0 }).groups).toEqual([TWO.groups[1]]);
  });

  it("sets part of a rule", () => {
    expect(reduceConditionModel(ONE, { kind: "setRule", i: 0, j: 1, partial: { value: "no" } }).groups[0].rules[1]).toEqual({
      ...rule("zz_b", "no"),
    });
  });

  it("clears every group", () => {
    expect(reduceConditionModel(TWO, { kind: "clear" })).toEqual({ groups: [] });
  });

  it("changes nothing when an index is out of range", () => {
    expect(reduceConditionModel(ONE, { kind: "removeGroup", i: 4 })).toEqual(ONE);
    expect(reduceConditionModel(ONE, { kind: "setRule", i: 0, j: 9, partial: { value: "x" } })).toEqual(ONE);
  });

  it.each(["not_equals", "contains"] as const)("a simple rule set to %s is no longer simple", (operator) => {
    const next = reduceConditionModel(ONE, { kind: "setRule", i: 0, j: 0, partial: { operator } });
    expect(next.groups[0].rules[0]).toEqual({ fieldKey: "zz_a", operator, value: "yes", simple: false });
  });

  it("clears the value when the operator needs no value", () => {
    const next = reduceConditionModel(ONE, { kind: "setRule", i: 0, j: 0, partial: { operator: "is_empty" } });
    expect(next.groups[0].rules[0]).toEqual({ fieldKey: "zz_a", operator: "is_empty", value: "", simple: false });
  });

  it("resets the value when the question changes", () => {
    const next = reduceConditionModel(ONE, { kind: "setRule", i: 0, j: 0, partial: { fieldKey: "zz_z" } });
    expect(next.groups[0].rules[0]).toEqual({ fieldKey: "zz_z", operator: "equals", value: "", simple: true });
  });

  it("never changes the model it is given", () => {
    const before = JSON.stringify(ONE);
    reduceConditionModel(ONE, { kind: "setRule", i: 0, j: 0, partial: { operator: "is_empty" } });
    reduceConditionModel(ONE, { kind: "removeRule", i: 0, j: 0 });
    expect(JSON.stringify(ONE)).toBe(before);
  });

  it("forgets a stored number type when the question changes, so typing the same digits saves text", () => {
    const typed = { groups: [{ logic: "and" as const, rules: [{ fieldKey: "zz_a", operator: "equals" as const, value: "5", simple: false, typed: 5 }] }] };
    const changed = reduceConditionModel(typed, { kind: "setRule", i: 0, j: 0, partial: { fieldKey: "zz_b" } });
    const retyped = reduceConditionModel(changed, { kind: "setRule", i: 0, j: 0, partial: { value: "5" } });
    expect(retyped.groups[0].rules[0]).not.toHaveProperty("typed");
    const edited = reduceConditionModel(typed, { kind: "setRule", i: 0, j: 0, partial: { value: "6" } });
    expect(edited.groups[0].rules[0]).not.toHaveProperty("typed");
    expect(reduceConditionModel(typed, { kind: "setRule", i: 0, j: 0, partial: { operator: "not_equals" } }).groups[0].rules[0].typed).toBe(5);
  });
});
