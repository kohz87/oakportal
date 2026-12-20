import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { AnswerField } from "./answer-types";
import { answerLengthLimit } from "./answer-length-limit";

const base: AnswerField = { key: "q", type: "SHORT_TEXT", label: "Q", isRequired: false, choices: [], mapTo: null, isIdNumber: false, condition: null };

describe("answerLengthLimit", () => {
  it("keeps the standard limits when the question stores none", () => {
    expect(answerLengthLimit(base)).toBe(500);
    expect(answerLengthLimit({ ...base, type: "LONG_TEXT" })).toBe(20000);
    expect(answerLengthLimit({ ...base, type: "SIGNATURE" })).toBe(200);
    expect(answerLengthLimit({ ...base, inputType: "position_list" })).toBe(20000);
  });
  it("takes the question's own longest length, up to 5,000", () => {
    expect(answerLengthLimit({ ...base, validation: readFieldValidation({ maxLength: 1000 }) })).toBe(1000);
    expect(answerLengthLimit({ ...base, validation: readFieldValidation({ maxLength: 9000 }) })).toBe(500);
  });
  it("ignores a longest length on a number or date question", () => {
    expect(answerLengthLimit({ ...base, inputType: "number", validation: readFieldValidation({ maxLength: 20 }) })).toBe(500);
  });
});
