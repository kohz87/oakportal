import { describe, expect, it } from "vitest";
import type { AnswerField } from "./answer-types";
import { validateFieldAnswer } from "./validate-field-answer";

const field: AnswerField = { key: "id", type: "SHORT_TEXT", label: "NRIC or FIN", isRequired: true, choices: [], mapTo: null, isIdNumber: true, condition: null };

describe("validateFieldAnswer for ID-number fields", () => {
  it("refuses an NRIC-shaped answer with a wrong check letter", () => {
    const result = validateFieldAnswer(field, "S1234567A");
    expect(result.value).toBeNull();
    expect(result.error).toMatch(/check letter/i);
  });
  it("enforces the check letter when the label also mentions a passport, but not for passport-only or generic ID labels", () => {
    const make = (label: string, key = "id"): AnswerField => ({ ...field, label, key });
    for (const label of ["NRIC, FIN or passport number", "NRIC or passport number", "UIN", "I/C no.", "I.C. number", "Identity card"]) {
      expect(validateFieldAnswer(make(label), "S1234567A").error, label).toMatch(/check letter/i);
    }
    expect(validateFieldAnswer(make("Your number", "nric_or_passport"), "S1234567A").error).toMatch(/check letter/i);
    for (const label of ["Passport number", "ID number", "Identification number"]) {
      expect(validateFieldAnswer(make(label), "S1234567A").error, label).toBeNull();
    }
  });
  it("accepts a valid NRIC, an M-series FIN by shape, and a passport", () => {
    expect(validateFieldAnswer(field, "s1234567d").value).toBe("S1234567D");
    expect(validateFieldAnswer(field, "M1234567A").error).toBeNull();
    expect(validateFieldAnswer(field, "E1234567X1").error).toBeNull();
    expect(validateFieldAnswer(field, "KJ123456").error).toBeNull();
  });
});
