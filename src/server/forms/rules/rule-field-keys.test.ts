// Every question a show or hide rule reads, so removing one of them can be refused while a rule still uses it.
import { describe, expect, it } from "vitest";
import { ruleFieldKeys } from "@/server/forms/rules/rule-field-keys";

describe("ruleFieldKeys", () => {
  it("returns nothing for null or anything that is not a rule", () => {
    expect(ruleFieldKeys(null)).toEqual([]);
    expect(ruleFieldKeys(undefined)).toEqual([]);
    expect(ruleFieldKeys("q1")).toEqual([]);
    expect(ruleFieldKeys(["q1"])).toEqual([]);
    expect(ruleFieldKeys({ unrelated: true })).toEqual([]);
  });

  it("returns the key of a simple rule", () => {
    expect(ruleFieldKeys({ fieldKey: "declare", equals: "No" })).toEqual(["declare"]);
  });

  it("returns every key of a nested and/or tree once, in order", () => {
    const condition = {
      logic: "and",
      rules: [
        { fieldKey: "declare", operator: "equals", value: "No" },
        {
          logic: "or",
          rules: [
            { fieldKey: "company", operator: "not_empty" },
            { fieldKey: "declare", operator: "contains", value: "No" },
          ],
        },
      ],
    };
    expect(ruleFieldKeys(condition)).toEqual(["declare", "company"]);
  });

  it("counts a visibility rule's key", () => {
    expect(ruleFieldKeys({ logic: "and", rules: [{ fieldKey: "address", operator: "is_visible" }] })).toEqual(["address"]);
  });
});
