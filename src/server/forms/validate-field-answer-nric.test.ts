import { describe, expect, it } from "vitest";
import type { AnswerField } from "./answer-types";
import { validateFieldAnswer } from "./validate-field-answer";

function idField(label: string): AnswerField {
  return { key: "id", type: "SHORT_TEXT", label, isRequired: true, choices: [], mapTo: null, isIdNumber: true, condition: null };
}

describe("check letter only for NRIC/FIN fields", () => {
  it("refuses a bad check letter on an NRIC or FIN field", () => {
    expect(validateFieldAnswer(idField("NRIC number"), "S1234567A").error).toMatch(/check letter/i);
    expect(validateFieldAnswer(idField("FIN"), "S1234567A").error).toMatch(/check letter/i);
    expect(validateFieldAnswer(idField("IC no."), "S1234567A").error).toMatch(/check letter/i);
    expect(validateFieldAnswer(idField("Identity card number"), "S1234567A").error).toMatch(/check letter/i);
  });
  it("accepts an NRIC-shaped answer on passport and generic ID fields", () => {
    expect(validateFieldAnswer(idField("Passport number"), "S1234567A").value).toBe("S1234567A");
    expect(validateFieldAnswer(idField("ID number"), "S1234567A").value).toBe("S1234567A");
    expect(validateFieldAnswer(idField("Identification number"), "S1234567A").value).toBe("S1234567A");
  });
  it("refuses a bad check letter when an NRIC/FIN label also offers a passport", () => {
    expect(validateFieldAnswer(idField("NRIC, FIN or passport number"), "S1234567A").error).toMatch(/check letter/i);
    expect(validateFieldAnswer(idField("NRIC or passport number"), "S1234567A").error).toMatch(/check letter/i);
    expect(validateFieldAnswer(idField("NRIC or passport number"), "KJ123456").error).toBeNull();
  });
});
