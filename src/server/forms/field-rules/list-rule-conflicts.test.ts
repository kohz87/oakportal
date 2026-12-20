import { describe, expect, it } from "vitest";
import { listRuleConflicts } from "./list-rule-conflicts";

const dates = ["start", "end"];

describe("listRuleConflicts", () => {
  it("flags a shortest length above the longest", () => {
    expect(listRuleConflicts({ minLength: 9, maxLength: 4 }, "text", "f", dates)).toEqual({
      minLength: "The shortest length is above the longest.",
    });
  });

  it("flags a length outside its range", () => {
    expect(listRuleConflicts({ maxLength: 6000 }, null, "f", dates)).toEqual({ maxLength: "The longest length must be from 1 to 5000." });
    expect(listRuleConflicts({ minLength: -1 }, null, "f", dates)).toEqual({ minLength: "The shortest length must be from 0 to 5000." });
  });

  it("flags a number minimum above its maximum", () => {
    expect(listRuleConflicts({ min: 10, max: 2 }, "number", "f", dates)).toEqual({ min: "The smallest number is above the largest." });
  });

  it("flags an exact number outside the bounds", () => {
    expect(listRuleConflicts({ min: 1, max: 5, equal: 9 }, "number", "f", dates)).toEqual({
      equal: "The exact number is outside the smallest or largest number.",
    });
  });

  it("flags a default that is not a number for a number question", () => {
    expect(listRuleConflicts({ defaultValue: "1,000" }, "number", "f", dates)).toEqual({});
    expect(listRuleConflicts({ defaultValue: "lots" }, "number", "f", dates)).toEqual({ defaultValue: "Use a number for the default." });
  });

  it("flags an earliest date after the latest", () => {
    expect(listRuleConflicts({ minDate: "2027-02-01", maxDate: "2027-01-01" }, "date", "f", dates)).toEqual({
      minDate: "The earliest date is after the latest date.",
    });
  });

  it("does not flag today as a bound", () => {
    expect(listRuleConflicts({ minDate: "today", maxDate: "2000-01-01" }, "date", "f", dates)).toEqual({});
  });

  it("flags an offset with no date question", () => {
    expect(listRuleConflicts({ minDateOffsetDays: 3 }, "date", "f", dates)).toEqual({
      minDateOffsetDays: "Pick the date question this offset counts from.",
    });
    expect(listRuleConflicts({ maxDateOffsetMonths: 1 }, "date", "f", dates)).toEqual({
      maxDateOffsetMonths: "Pick the date question this offset counts from.",
    });
  });

  it("flags a date that depends on itself", () => {
    expect(listRuleConflicts({ minDateFieldKey: "f" }, "date", "f", dates)).toEqual({ minDateFieldKey: "A date cannot depend on itself." });
  });

  it("flags a date question that is not on the form", () => {
    expect(listRuleConflicts({ maxDateFieldKey: "gone" }, "date", "f", dates)).toEqual({
      maxDateFieldKey: "Pick a date question from this form.",
    });
  });

  it("flags a default date that does not exist", () => {
    expect(listRuleConflicts({ defaultValue: "2026-02-30" }, "date", "f", dates)).toEqual({
      defaultValue: "Use a real date, for example 2026-12-31.",
    });
  });

  it("flags a country code that is not a code", () => {
    expect(listRuleConflicts({ phoneDefaultCountryCode: "65" }, "phone", "f", dates)).toEqual({
      phoneDefaultCountryCode: "Use a country code such as +65.",
    });
  });

  it("flags an upload size above 25 MB and too many file types", () => {
    expect(listRuleConflicts({ maxFileSizeMb: 26 }, null, "f", dates)).toEqual({ maxFileSizeMb: "The largest file must be from 1 to 25 MB." });
    const many = Array.from({ length: 21 }, (_, i) => "type/" + i);
    expect(listRuleConflicts({ allowedMimeTypes: many }, null, "f", dates)).toEqual({ allowedMimeTypes: "Pick up to 20 file types." });
  });

  it("returns nothing for a valid set", () => {
    expect(listRuleConflicts({ minLength: 2, maxLength: 9, startsWith: "AB" }, "text", "f", dates)).toEqual({});
  });

  it("applies only the checks that fit the answer type", () => {
    expect(listRuleConflicts({ min: 10, max: 2 }, "date", "f", dates)).toEqual({});
  });
});
