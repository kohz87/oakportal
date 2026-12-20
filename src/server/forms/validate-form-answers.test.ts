import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import type { AnswerField } from "./answer-types";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { validateFormAnswers } from "./validate-form-answers";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";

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

  it("a required question that waits for an always-ticked choice that is not on offer is hidden, as the page hides it", () => {
    const options = readFieldOptions([
      { value: "must", label: "Must", requiredSelected: true, condition: { fieldKey: "gate", operator: "equals", value: "on" } },
      { value: "z", label: "Z" },
    ]);
    const fields = [
      field({ key: "gate", type: "SHORT_TEXT" }),
      field({ key: "tick", type: "MULTIPLE_CHOICE", choiceRules: { options, minSelected: null, allowCustom: false } }),
      field({ key: "after", type: "SHORT_TEXT", isRequired: true, condition: { fieldKey: "tick", equals: "must" } }),
    ];
    // The gate is off, so "must" is not on offer: the follow-up that waits for it is not asked for.
    expect(validateFormAnswers(fields, { gate: "off", tick: ["must", "z"] })).toEqual({ gate: "off", tick: ["z"] });
    // With the gate on it is on offer, and the follow-up is asked for.
    expect(() => validateFormAnswers(fields, { gate: "on", tick: ["must", "z"] })).toThrow();
  });
});


describe("validateFormAnswers for a repeating section", () => {
  const start = field({ key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start", validation: readFieldValidation({ repeatMinItems: 1, repeatMaxItems: 2 }) });
  const end = field({ key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" });
  const members = [field({ key: "name", type: "SHORT_TEXT", isRequired: true }), field({ key: "role", type: "DROPDOWN", choices: ["Director", "Secretary"] })];
  const fields = [start, ...members, end];

  it("reads an Oakcloud-shaped answer (one list per question, a null hole, a short list) and keeps its shape", () => {
    const values = validateFormAnswers(fields, { name: ["Ann", "Bo"], role: ["Director", null] });
    expect(values).toEqual({ name: ["Ann", "Bo"], role: ["Director", ""] });
  });

  it("marks only the entry whose required question is blank, under that entry's own key", () => {
    try {
      validateFormAnswers(fields, { name: ["Ann", ""], role: ["Director", "Secretary"] });
      throw new Error("expected a ValidationError");
    } catch (err) {
      expect((err as ValidationError).fieldErrors).toEqual({ "name#1": ["This question is required."] });
    }
  });

  it("refuses fewer entries than the fewest and more than the most", () => {
    const refused = (answers: Record<string, unknown>) => {
      try {
        validateFormAnswers([field({ ...start, validation: readFieldValidation({ repeatMinItems: 2, repeatMaxItems: 2 }) }), ...members, end], answers);
      } catch (err) {
        return (err as ValidationError).fieldErrors.dirs;
      }
      return undefined;
    };
    expect(refused({ name: ["Ann"], role: ["Director"] })).toEqual(["Add at least 2 entries."]);
    expect(refused({ name: ["A", "B", "C"], role: ["Director", "Director", "Director"] })).toEqual(["You can add up to 2 entries."]);
    expect(refused({ name: ["A", "B"], role: ["Director", "Director"] })).toBeUndefined();
  });

  it("accepts the id of an entry for a dropdown whose choices come from the section, and refuses one that is not there", () => {
    const signer = field({ key: "signer", type: "DROPDOWN", validation: readFieldValidation({ optionsFromRepeatFieldKey: "name" }) });
    const all = [...fields, signer];
    expect(validateFormAnswers(all, { name: ["Ann"], role: ["Director"], signer: "new-person:0" }).signer).toBe("new-person:0");
    expect(() => validateFormAnswers(all, { name: ["Ann"], role: ["Director"], signer: "new-person:5" })).toThrow(ValidationError);
  });
});
