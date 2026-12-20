import { describe, expect, it } from "vitest";
import { rewriteFieldKeyReferences } from "./rewrite-field-key-references";

describe("rewriteFieldKeyReferences", () => {
  it("rewrites a group rule and a date key", () => {
    const out = rewriteFieldKeyReferences(
      {
        condition: { groups: [{ logic: "and", rules: [{ fieldKey: "a", operator: "equals", value: "x" }] }] },
        options: null,
        validation: { minDateFieldKey: "a" },
      },
      "a",
      "b",
    );
    expect(out.condition).toEqual({ groups: [{ logic: "and", rules: [{ fieldKey: "b", operator: "equals", value: "x" }] }] });
    expect(out.validation).toEqual({ minDateFieldKey: "b" });
  });

  it("rewrites an option condition at any depth", () => {
    const options = [{ label: "Yes", value: "yes", condition: { fieldKey: "a", equals: "1" }, childOptions: [{ label: "Sub", value: "s", condition: { fieldKey: "a", equals: "2" } }] }];
    const out = rewriteFieldKeyReferences({ condition: null, options, validation: null }, "a", "b");
    expect(out.options).toEqual([
      { label: "Yes", value: "yes", condition: { fieldKey: "b", equals: "1" }, childOptions: [{ label: "Sub", value: "s", condition: { fieldKey: "b", equals: "2" } }] },
    ]);
  });

  it("rewrites the bracketed key in an upload file name template", () => {
    const out = rewriteFieldKeyReferences({ condition: null, options: null, validation: { uploadFileNameTemplate: "[a]-[b]" } }, "a", "x");
    expect(out.validation).toEqual({ uploadFileNameTemplate: "[x]-[b]" });
  });

  it("returns an empty object when nothing refers to the key", () => {
    expect(rewriteFieldKeyReferences({ condition: null, options: null, validation: { minDateFieldKey: "z" } }, "a", "b")).toEqual({});
  });

  it("rewrites entries of the repeat role key list", () => {
    const out = rewriteFieldKeyReferences({ condition: null, options: null, validation: { optionsFromRepeatRoleKeys: ["a", "q"] } }, "a", "b");
    expect(out.validation).toEqual({ optionsFromRepeatRoleKeys: ["b", "q"] });
  });

  it("rewrites the question a conditional date offset reads, and the repeat summary list", () => {
    const validation = {
      minDateFieldKey: "start",
      minDateOffsetDaysWhen: { fieldKey: "a", equals: "Yes", offsetDays: 0 },
      maxDateOffsetDaysWhen: { fieldKey: "other", equals: "Yes", offsetDays: 3 },
      repeatSummaryFieldKeys: ["a", "q"],
    };
    const out = rewriteFieldKeyReferences({ condition: null, options: null, validation }, "a", "b");
    expect(out.validation).toEqual({
      ...validation,
      minDateOffsetDaysWhen: { fieldKey: "b", equals: "Yes", offsetDays: 0 },
      repeatSummaryFieldKeys: ["b", "q"],
    });
  });
});
