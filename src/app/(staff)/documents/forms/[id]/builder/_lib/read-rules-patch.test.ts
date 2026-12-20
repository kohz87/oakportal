import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { readRulesPatch } from "./read-rules-patch";

// The posted form of the editor for a question whose stored rules are `stored` (read with readFieldValidation).
function posted(stored: Record<string, unknown>, fields: Record<string, string>, toggles: string[] = []): FormData {
  const data = new FormData();
  data.set("originalRules", JSON.stringify(readFieldValidation(stored)));
  data.set("originalInputType", "");
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  for (const name of toggles) data.set("rule-set:" + name, "1");
  return data;
}

describe("readRulesPatch", () => {
  it("returns nothing when nothing changed", () => {
    const data = posted({ minLength: 5 }, { "rule:minLength": "5", "rule:maxLength": "" });
    expect(readRulesPatch(data)).toEqual({});
  });

  it("returns one changed key as a number", () => {
    expect(readRulesPatch(posted({}, { "rule:minLength": "3" }))).toEqual({ rules: { minLength: 3 } });
  });

  it("clears a key that was blanked", () => {
    expect(readRulesPatch(posted({ startsWith: "AB" }, { "rule:startsWith": "" }))).toEqual({ rules: { startsWith: null } });
  });

  it("sets the count from another date without touching the fixed limit of the same end", () => {
    const data = posted(
      { minDate: "2027-01-01" },
      { "date-mode:min": "fixed", "rule:minDate": "2027-01-01", "rule:minDateFieldKey": "start", "rule:minDateOffsetDays": "2", "rule:minDateOffsetMonths": "" },
    );
    expect(readRulesPatch(data)).toEqual({ rules: { minDateFieldKey: "start", minDateOffsetDays: 2 } });
  });

  it("keeps a fixed limit and a count from another date that are both stored on one end when a plain save posts them back", () => {
    // Regression: the editor opened such a bound as "counted from another date" and the save cleared the fixed day.
    const stored = { minDate: "today", minDateFieldKey: "start", minDateOffsetDays: 14 };
    const data = posted(stored, { "date-mode:min": "today", "rule:minDateFieldKey": "start", "rule:minDateOffsetDays": "14", "rule:minDateOffsetMonths": "0" });
    expect(readRulesPatch(data)).toEqual({});
  });

  it("changes the fixed day alone and leaves the relative keys as stored", () => {
    const data = posted({ minDateFieldKey: "start", minDateOffsetDays: 2 }, { "date-mode:min": "fixed", "rule:minDate": "2027-03-01", "rule:minDateFieldKey": "start", "rule:minDateOffsetDays": "2" });
    expect(readRulesPatch(data)).toEqual({ rules: { minDate: "2027-03-01" } });
  });

  it("clears the counts too when the date this one is counted from is cleared", () => {
    const stored = { minDateFieldKey: "start", minDateOffsetDays: 2, minDateOffsetMonths: 1 };
    const data = posted(stored, { "date-mode:min": "fixed", "rule:minDateFieldKey": "", "rule:minDateOffsetDays": "2", "rule:minDateOffsetMonths": "1" });
    expect(readRulesPatch(data)).toEqual({ rules: { minDateFieldKey: null, minDateOffsetDays: null, minDateOffsetMonths: null } });
  });

  it("keeps a count typed with no date question, so the save can refuse it", () => {
    const data = posted({}, { "date-mode:min": "fixed", "rule:minDateFieldKey": "", "rule:minDateOffsetDays": "14" });
    expect(readRulesPatch(data)).toEqual({ rules: { minDateOffsetDays: 14 } });
  });

  it("keeps a text rule exactly as typed, trailing space included", () => {
    expect(readRulesPatch(posted({}, { "rule:startsWith": "Mr " }))).toEqual({ rules: { startsWith: "Mr " } });
    expect(readRulesPatch(posted({ startsWith: "Mr " }, { "rule:startsWith": "Mr " }))).toEqual({});
  });

  it("stores today as the word today", () => {
    expect(readRulesPatch(posted({}, { "date-mode:max": "today" }))).toEqual({ rules: { maxDate: "today" } });
  });

  it("gathers the file types and keeps the ones not offered", () => {
    // Only PNG is ticked; the video type is not offered here, so it is kept as a hidden input.
    const data = posted({ allowedMimeTypes: ["application/pdf", "video/mp4"] }, { "rule-type:image/png": "on", "kept-type": "video/mp4" }, ["allowedMimeTypes"]);
    expect(readRulesPatch(data)).toEqual({ rules: { allowedMimeTypes: ["image/png", "video/mp4"] } });
  });

  it("reads a switch that is off as false", () => {
    expect(readRulesPatch(posted({ allowMultipleFiles: true }, {}, ["allowMultipleFiles"]))).toEqual({ rules: { allowMultipleFiles: false } });
  });

  it("reads a changed answer type and treats plain text as no type", () => {
    const data = posted({}, { inputType: "email" });
    expect(readRulesPatch(data)).toEqual({ inputType: "email" });
    const plain = posted({}, { inputType: "text" });
    expect(readRulesPatch(plain)).toEqual({});
  });
});
