import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { inputAttributes } from "./input-attributes";

const today = "2026-12-20";

describe("inputAttributes", () => {
  it("gives only the type when there are no rules", () => {
    expect(inputAttributes({ type: "SHORT_TEXT", inputType: null, rules: undefined, answers: {}, today })).toEqual({ type: "text" });
  });

  it("gives the length limits for text", () => {
    const rules = readFieldValidation({ minLength: 2, maxLength: 9 });
    expect(inputAttributes({ type: "LONG_TEXT", inputType: null, rules, answers: {}, today })).toEqual({
      type: "text",
      minLength: 2,
      maxLength: 9,
    });
  });

  it("gives an email box its type and autocomplete", () => {
    expect(inputAttributes({ type: "SHORT_TEXT", inputType: "email", rules: undefined, answers: {}, today })).toEqual({
      type: "email",
      inputMode: "email",
      autoComplete: "email",
    });
  });

  it("gives a phone box its type and autocomplete", () => {
    expect(inputAttributes({ type: "SHORT_TEXT", inputType: "phone", rules: undefined, answers: {}, today })).toEqual({
      type: "tel",
      inputMode: "tel",
      autoComplete: "tel",
    });
  });

  it("gives a number box its range and decimal keyboard", () => {
    const rules = readFieldValidation({ min: 1, max: 10 });
    expect(inputAttributes({ type: "SHORT_TEXT", inputType: "number", rules, answers: {}, today })).toEqual({
      type: "number",
      step: "any",
      inputMode: "decimal",
      min: 1,
      max: 10,
    });
  });

  it("makes equal the minimum and the maximum", () => {
    const rules = readFieldValidation({ equal: 7, min: 1 });
    const attributes = inputAttributes({ type: "SHORT_TEXT", inputType: "number", rules, answers: {}, today });
    expect(attributes.min).toBe(7);
    expect(attributes.max).toBe(7);
  });

  it("gives a date box its type and bounds, including a relative one", () => {
    const rules = readFieldValidation({ minDateFieldKey: "start", minDateOffsetDays: 3 });
    expect(inputAttributes({ type: "SHORT_TEXT", inputType: "date", rules, answers: { start: "2027-01-10" }, today })).toEqual({
      type: "date",
      min: "2027-01-13",
    });
  });
});
