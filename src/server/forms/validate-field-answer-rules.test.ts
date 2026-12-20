import { describe, expect, it } from "vitest";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { AnswerField } from "./answer-types";
import { validateFieldAnswer } from "./validate-field-answer";

function field(extra: Partial<AnswerField>, rules: Record<string, unknown> = {}): AnswerField {
  return { key: "q", type: "SHORT_TEXT", label: "Question", isRequired: false, choices: [], mapTo: null, isIdNumber: false, condition: null, validation: readFieldValidation(rules), ...extra };
}
const context = { answers: {}, today: "2026-12-20" };

describe("validateFieldAnswer with the stored rules", () => {
  it("refuses a text that breaks a length or text rule, naming the limit", () => {
    expect(validateFieldAnswer(field({}, { minLength: 5 }), "abc", context).error).toBe("Use at least 5 characters.");
    expect(validateFieldAnswer(field({}, { startsWith: "AB" }), "xyz", context).error).toBe('Start with "AB".');
    expect(validateFieldAnswer(field({}, { notContainsText: "no" }), "a no b", context).error).toBe('Leave out "no".');
  });

  it("checks the answer type: email, phone, number, date and time", () => {
    expect(validateFieldAnswer(field({ inputType: "email" }), "x", context).error).toBe("Enter a valid email address.");
    expect(validateFieldAnswer(field({ inputType: "phone" }), "12", context).error).toBe("Enter a phone number with 6 to 15 digits.");
    expect(validateFieldAnswer(field({ inputType: "number" }, { max: 10 }), "11", context).error).toBe("Enter a number of at most 10.");
    expect(validateFieldAnswer(field({ inputType: "date" }, { minDate: "2026-12-25" }), "2026-12-20", context).error).toBe("Choose 25 Dec 2026 or later.");
    expect(validateFieldAnswer(field({ inputType: "time_timezone" }), "24:00 UTC", context).error).toBe("Enter a time, for example 2:30 pm.");
  });

  it("resolves a relative date from the other answers in the context", () => {
    const rules = { minDateFieldKey: "start", minDateOffsetDays: 5 };
    expect(validateFieldAnswer(field({ inputType: "date" }, rules), "2026-12-24", { ...context, answers: { start: "2026-12-20" } }).error).toBe("Choose 25 Dec 2026 or later.");
    expect(validateFieldAnswer(field({ inputType: "date" }, rules), "2026-12-25", { ...context, answers: { start: "2026-12-20" } }).error).toBeNull();
  });

  it("reads a stored time object as its text, never as blank", () => {
    const result = validateFieldAnswer(field({ inputType: "time_timezone", isRequired: true }), { time: "14:30", timezone: "Asia/Tokyo" }, context);
    expect(result).toEqual({ value: "14:30 Asia/Tokyo", error: null });
  });

  it("keeps the rules a half-finished save fails on a required question too (draft mode skips only the unfinished-answer rules)", () => {
    const required = field({ isRequired: true }, { minLength: 5, maxLength: 8 });
    // Regression: a required question used to be re-checked in full mode on a draft save, so "AB" was refused for being too short.
    expect(validateFieldAnswer(required, "AB", { ...context, partial: true }).error).toBeNull();
    expect(validateFieldAnswer(required, "ABCDEFGHIJ", { ...context, partial: true }).error).toBe("Use at most 8 characters.");
    expect(validateFieldAnswer(required, "", { ...context, partial: true }).error).toBeNull();
    expect(validateFieldAnswer(required, "AB", context).error).toBe("Use at least 5 characters.");
  });

  it("takes the longest length the question stores, above the old 500 cap", () => {
    const long = field({}, { maxLength: 1000 });
    expect(validateFieldAnswer(long, "x".repeat(800), context).error).toBeNull();
    expect(validateFieldAnswer(long, "x".repeat(1001), context).error).toBe("Use at most 1000 characters.");
    expect(validateFieldAnswer(field({}), "x".repeat(501), context).error).toBe("Keep this answer under 500 characters.");
  });

  it("guesses an email from the label only for a question with no stored type", () => {
    expect(validateFieldAnswer(field({ label: "Contact email" }), "x", context).error).toBe("Enter a valid email address.");
    expect(validateFieldAnswer(field({ label: "Contact email", inputType: "text" }), "x", context).error).toBeNull();
  });

  it("takes a long plain answer for an imported list question and never marks it", () => {
    const list = field({ inputType: "shareholding_list" });
    expect(validateFieldAnswer(list, "x".repeat(2000), context).error).toBeNull();
  });
});
