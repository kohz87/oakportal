import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import type { AnswerField } from "./answer-types";
import { validateFormAnswers } from "./validate-form-answers";

function field(overrides: Partial<AnswerField> & Pick<AnswerField, "key" | "type">): AnswerField {
  return { label: null, isRequired: false, choices: [], mapTo: null, isIdNumber: false, condition: null, ...overrides };
}

describe("validateFormAnswers", () => {
  it("keeps trimmed text and drops blank optional answers", () => {
    const values = validateFormAnswers([field({ key: "name", type: "SHORT_TEXT" }), field({ key: "note", type: "LONG_TEXT" })], {
      name: "  Mei Ling Tan  ",
      note: "   ",
    });
    expect(values).toEqual({ name: "Mei Ling Tan" });
  });

  it("requires required answers and names the field in the error", () => {
    try {
      validateFormAnswers([field({ key: "name", type: "SHORT_TEXT", isRequired: true })], {});
      throw new Error("expected a ValidationError");
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as ValidationError).fieldErrors.name).toEqual(["This question is required."]);
    }
  });

  it("accepts only listed choices for a dropdown", () => {
    const fields = [field({ key: "nat", type: "DROPDOWN", choices: ["Korean", "Singaporean"] })];
    expect(validateFormAnswers(fields, { nat: "Korean" })).toEqual({ nat: "Korean" });
    expect(() => validateFormAnswers(fields, { nat: "Martian" })).toThrow(ValidationError);
  });

  it("normalises an ID number and refuses one that is too short", () => {
    const fields = [field({ key: "id", type: "SHORT_TEXT", isIdNumber: true })];
    expect(validateFormAnswers(fields, { id: " s 1234567-d " })).toEqual({ id: "S1234567D" });
    expect(() => validateFormAnswers(fields, { id: "12" })).toThrow(ValidationError);
  });

  it("skips a question whose condition is not met", () => {
    const fields = [
      field({ key: "pep", type: "SINGLE_CHOICE", choices: ["Yes", "No"], isRequired: true }),
      field({ key: "pep_details", type: "LONG_TEXT", isRequired: true, condition: { fieldKey: "pep", equals: "Yes" } }),
    ];
    expect(validateFormAnswers(fields, { pep: "No" })).toEqual({ pep: "No" });
    expect(() => validateFormAnswers(fields, { pep: "Yes" })).toThrow(ValidationError);
  });

  it("checks the email shape for a question that asks for an email", () => {
    const fields = [field({ key: "mail", type: "SHORT_TEXT", label: "Email address" })];
    expect(() => validateFormAnswers(fields, { mail: "not-an-email" })).toThrow(ValidationError);
    expect(validateFormAnswers(fields, { mail: "mei.ling@example.com" })).toEqual({ mail: "mei.ling@example.com" });
  });
});
