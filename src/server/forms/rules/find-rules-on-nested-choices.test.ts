// A show or hide rule that waits for a nested choice may not work as intended, so publishing is refused for it.
import { describe, expect, it } from "vitest";
import { findRulesOnNestedChoices } from "@/server/forms/rules/find-rules-on-nested-choices";

const controller = {
  key: "declare",
  label: "Declaration",
  type: "SINGLE_CHOICE",
  condition: null,
  options: [
    { label: "Yes", value: "Yes", childOptions: [{ label: "Sub", value: "Sub" }] },
    { label: "No", value: "No" },
  ],
};

describe("findRulesOnNestedChoices", () => {
  it("returns a question whose rule compares with a nested choice", () => {
    const fields = [controller, { key: "details", label: "Details", type: "SHORT_TEXT", condition: { fieldKey: "declare", equals: "Sub" }, options: null }];
    expect(findRulesOnNestedChoices(fields)).toEqual(["Details"]);
  });

  it("does not return a rule that compares with a top-level choice", () => {
    const fields = [controller, { key: "details", label: "Details", type: "SHORT_TEXT", condition: { fieldKey: "declare", equals: "No" }, options: null }];
    expect(findRulesOnNestedChoices(fields)).toEqual([]);
  });

  it("returns a question whose and-rule has one nested leaf", () => {
    const fields = [
      controller,
      {
        key: "details",
        label: "Details",
        type: "SHORT_TEXT",
        condition: {
          logic: "and",
          rules: [
            { fieldKey: "declare", operator: "equals", value: "No" },
            { fieldKey: "declare", operator: "contains", value: "Sub" },
          ],
        },
        options: null,
      },
    ];
    expect(findRulesOnNestedChoices(fields)).toEqual(["Details"]);
  });

  it("ignores a rule that points at a question that is not on the form", () => {
    const fields = [{ key: "details", label: "Details", type: "SHORT_TEXT", condition: { fieldKey: "missing", equals: "Sub" }, options: null }];
    expect(findRulesOnNestedChoices(fields)).toEqual([]);
  });

  it("does not return a value that is both top-level and nested", () => {
    const shared = {
      key: "pick",
      label: "Pick",
      type: "SINGLE_CHOICE",
      condition: null,
      options: [
        { label: "Shared", value: "Shared" },
        { label: "Parent", value: "Parent", childOptions: [{ label: "Shared", value: "Shared" }] },
      ],
    };
    const fields = [shared, { key: "details", label: "Details", type: "SHORT_TEXT", condition: { fieldKey: "pick", equals: "Shared" }, options: null }];
    expect(findRulesOnNestedChoices(fields)).toEqual([]);
  });

  it("compares a number in a rule with a nested choice's value", () => {
    const fields = [
      { key: "size", label: "Size", type: "DROPDOWN", condition: null, options: [{ label: "Big", value: "big", childOptions: [{ label: "Five", value: 5 }] }] },
      { key: "more", label: "More", type: "SHORT_TEXT", condition: { logic: "and", rules: [{ fieldKey: "size", operator: "equals", value: 5 }] }, options: null },
    ];
    expect(findRulesOnNestedChoices(fields)).toEqual(["More"]);
  });

  it("ignores a rule on a short text question that still carries a nested list", () => {
    const text = { ...controller, type: "SHORT_TEXT" };
    const fields = [text, { key: "details", label: "Details", type: "SHORT_TEXT", condition: { fieldKey: "declare", equals: "Sub" }, options: null }];
    expect(findRulesOnNestedChoices(fields)).toEqual([]);
  });
});
